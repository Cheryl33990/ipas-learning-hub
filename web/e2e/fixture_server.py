"""Playwright e2e 用的合成 serve（只綁 127.0.0.1，不讀 data/、不需要 GPU）。

走正式的 cli.chat_stream → rag.answer → llm.chat_json_stream → FastAPI；只把模型換成照
ipas_hub.demo 情境腳本回覆的 OpenAI 相容替身。另載入一個有隨機向量的合成索引，供檢索除錯頁比較三個分支。

聊天模型名稱即 demo 情境名稱（tampered-index 在載入時就被拒絕，到不了聊天頁），另有：
- drop：串流送出約三分之二後上游直接斷線；
- slow：每字 0.2 秒，用來測「停止顯示」。

用法（repo 根目錄）：uv run --no-sync python web/e2e/fixture_server.py --port 8120 --llm-port 8121
"""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import socket
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from types import SimpleNamespace

import numpy as np

from ipas_hub import cli, demo
from ipas_hub.guide import Page, chunk_pages
from ipas_hub.knowledge import SCHEMA_VERSION, KnowledgeBase, canonical, digest
from ipas_hub.profile import answer_prompt, load_profile
from ipas_hub.server import KnowledgeView, make_server

ROOT = Path(__file__).resolve().parents[2]
REPAIR_MARK = "\n\n你上一次的回覆不合格"  # rag._generate_checked 附加修正說明的開頭
EXTRA_MODELS = ("drop", "slow")
DIMENSIONS = 8


def scenario_for(question: str) -> str | None:
    return next((name for name, s in demo.SCENARIOS.items() if s["question"] == question), None)


def reply_for(model: str, user: str) -> dict:
    question, _, feedback = user.partition(REPAIR_MARK)
    payload = json.loads(question) if question.strip().startswith("{") else {}
    if "segments" in payload:  # 逐句核對：全部 supported，與 demo 一樣只靠字詞核對標 ⚠
        return {"results": [{"n": s["n"], "verdict": "supported", "note": ""} for s in payload["segments"]]}
    if model in EXTRA_MODELS:
        ids = [e["id"] for e in payload.get("evidence", [])]
        return demo.said(("這是一段很長的草稿文字，用來測試中途斷線時前端是否會留下看似正常的半截回答。", ids[:1]))
    name = scenario_for(payload.get("question", ""))
    if name is None:
        return {"queries": []}
    replies = demo.SCENARIOS[name]["replies"]
    return copy.deepcopy(replies[1 if feedback else 0])


def llm_server(port: int, delay: float) -> ThreadingHTTPServer:
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_POST(self):
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
            user = next(m["content"] for m in reversed(body["messages"]) if m["role"] == "user")
            model = body.get("model", "")
            content = json.dumps(reply_for(model, user), ensure_ascii=False)
            if not body.get("stream"):
                message = {"role": "assistant", "content": content}
                data = json.dumps(
                    {"model": model, "choices": [{"index": 0, "message": message, "finish_reason": "stop"}]}
                )
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(data.encode())))
                self.end_headers()
                self.wfile.write(data.encode())
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.end_headers()
            per = 0.2 if model == "slow" else delay
            for i, ch in enumerate(content):
                if model == "drop" and i == len(content) * 2 // 3:
                    self.wfile.flush()
                    self.connection.shutdown(socket.SHUT_RDWR)  # 上游中途斷線
                    return
                chunk = {"model": model, "choices": [{"index": 0, "delta": {"content": ch}, "finish_reason": None}]}
                self.wfile.write(f"data: {json.dumps(chunk, ensure_ascii=False)}\n\n".encode())
                self.wfile.flush()
                time.sleep(per)
            done = {"model": model, "choices": [{"index": 0, "delta": {}, "finish_reason": "stop"}]}
            self.wfile.write(f"data: {json.dumps(done)}\n\ndata: [DONE]\n\n".encode())
            self.close_connection = True

    return ThreadingHTTPServer(("127.0.0.1", port), Handler)


class HashEncoder:
    """把查詢字串雜湊成固定的隨機單位向量；只用來讓向量分支有確定的結果。"""

    def encode(self, texts, **kwargs):
        seed = int(hashlib.sha256(texts[0].encode()).hexdigest()[:8], 16)
        v = np.random.default_rng(seed).normal(size=DIMENSIONS).astype(np.float32)
        return [v / np.linalg.norm(v)]


def vector_kb() -> KnowledgeBase:
    texts = [
        "差分隱私在資料中加入雜訊，保護個人資料不被識別，常用於統計發布。",
        "同態加密允許在密文上運算，解密後得到與明文運算相同的結果。",
        "模型部署需要監控資料漂移與延遲，必要時回滾到前一版模型。",
        "聯邦學習讓各方在本機訓練，只交換模型更新，保護資料隱私。",
        "過擬合時可以使用正規化、提前停止或增加訓練資料。",
    ] * 6
    pages = [Page(f"{i + 1}-1", t, i + 1) for i, t in enumerate(texts)]
    chunks = [
        {"id": f"syn:{c.label}:{c.index}", "source": "syn", "page": c.label, "text": c.text, "pdf_page": c.pdf_page}
        for c in chunk_pages(pages, 12, 8)
    ]
    vectors = np.random.default_rng(3).normal(size=(len(chunks), DIMENSIONS)).astype(np.float32)
    vectors /= np.linalg.norm(vectors, axis=1, keepdims=True)
    source = {
        "id": "syn",
        "name": "合成教材",
        "version": "v1",
        "pdf": "data/syn.pdf",
        "sha256": "0" * 64,
        "patch_sha256": None,
        "patch_report": [],
        "errata": "not_applied",
        "pages": len(pages),
    }
    embedding = {
        "name": "fake-encoder",
        "revision": "rev-e2e",
        "dimensions": DIMENSIONS,
        "sha256": digest(vectors.tobytes()),
    }
    body = {
        "schema_version": SCHEMA_VERSION,
        "knowledge_base": "syn",
        "chunk_size": 12,
        "chunk_stride": 8,
        "embedding": embedding,
        "sources": [source],
        "chunks": chunks,
        "code_version": "e2e",
        "code_sha256": {},
        "lock_sha256": "e2e",
    }
    return KnowledgeBase({"index_id": digest(canonical(body)), **body}, vectors, HashEncoder())


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--port", type=int, default=8120)
    p.add_argument("--llm-port", type=int, default=8121)
    p.add_argument("--delay", type=float, default=0.005, help="替身模型每字的延遲秒數")
    a = p.parse_args(argv)

    llm = llm_server(a.llm_port, a.delay)
    threading.Thread(target=llm.serve_forever, daemon=True).start()
    runs = Path(tempfile.mkdtemp(prefix="ipas-e2e-"))  # cli.save_run 的執行紀錄寫到暫存資料夾，不進 data/
    kb = KnowledgeBase(demo.payload(ROOT))
    prompt = answer_prompt(load_profile(ROOT, demo.PROFILE))
    names = [n for n in demo.SCENARIOS if n != "tampered-index"] + list(EXTRA_MODELS)
    chat = {}
    for name in names:
        args = SimpleNamespace(
            llm_url=f"http://127.0.0.1:{a.llm_port}/v1",
            model=name,
            allow_remote=False,
            web="none",
            web_k=4,
            k=demo.K,
            method="bm25",
            answer_prompt=prompt,
            verify=True,
        )
        chat[name] = cli.chat_stream(kb, args, runs, None)
    syn = vector_kb()
    knowledge = {
        kb.knowledge_base: KnowledgeView(kb=kb, models=names, method="bm25"),
        "syn": KnowledgeView(kb=syn, models=[], method="hybrid"),
    }
    server = make_server(lambda q: "unused", a.port, names[0], knowledge=knowledge, chat=chat, heartbeat=2)
    print(f"e2e fixture ready on 127.0.0.1:{a.port}", flush=True)
    server.serve_forever()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
