"""開發與驗收用的本機替身 LLM：OpenAI 相容的 /v1/chat/completions，照腳本回覆，不需要 GPU。

只綁 127.0.0.1；只用標準函式庫。回覆是固定的合成句子，引用 evidence 中前兩個 id，不摘要教材內容。
依使用者訊息的結構判斷呼叫種類：
- 回答（JSON 含 question 與 evidence）：兩句回答，串流時逐字送出；
- 引用核對（JSON 含 segments）：全部判為 supported；
- 外部搜尋規劃（純文字題目）：回傳空清單。

模式：normal；retry（第一次回答引用不存在的 id，觸發修正）；fail（一律回 HTTP 500）。

    python -m ipas_hub.devllm --port 8009 --mode retry --delay 0.03
    LLM_BASE_URL=http://127.0.0.1:8009/v1 LLM_MODEL=dev python -m ipas_hub.cli serve ...
"""

from __future__ import annotations

import argparse
import json
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOST = "127.0.0.1"
MODES = ("normal", "retry", "fail")
REPAIR_MARK = "\n\n你上一次的回覆不合格"  # rag._generate_checked 附加修正說明的開頭


def reply_for(user: str, attempt: int, mode: str) -> dict:
    """依使用者訊息產生回覆的 JSON 物件；attempt 是第幾次回答（從 1 起算）。"""
    try:
        payload = json.loads(user)
    except json.JSONDecodeError:
        return {"queries": []}  # 外部搜尋規劃：題目是純文字
    if isinstance(payload, dict) and "segments" in payload:
        return {
            "results": [
                {"n": s["n"], "verdict": "supported", "note": ""}
                for s in payload["segments"]
                if isinstance(s, dict) and "n" in s
            ]
        }
    ids = [e["id"] for e in payload.get("evidence", []) if isinstance(e, dict) and "id" in e]
    if not ids:
        return {"status": "insufficient", "segments": [{"text": "替身模型：沒有可用的依據。", "citations": []}]}
    if mode == "retry" and attempt == 1:
        return {
            "status": "supported",
            "segments": [{"text": "替身模型的第一次回答引用了不存在的片段。", "citations": ["dev:0-0:9"]}],
        }
    first, second = ids[0], ids[1] if len(ids) > 1 else ids[0]
    return {
        "status": "supported",
        "segments": [
            {"text": "這是替身模型產生的第一句合成回答，用來測試串流與引用。", "citations": [first]},
            {"text": "這是第二句合成回答，引用另一個檢索到的片段。", "citations": [second]},
        ],
    }


def make_server(port: int, mode: str = "normal", delay: float = 0.0, host: str = HOST) -> ThreadingHTTPServer:
    if mode not in MODES:
        raise ValueError(f"mode 須為 {'、'.join(MODES)}")

    class Handler(BaseHTTPRequestHandler):
        def _json(self, status: int, body: dict) -> None:
            data = json.dumps(body, ensure_ascii=False).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            if self.path.rstrip("/") == "/v1/models":
                return self._json(200, {"object": "list", "data": [{"id": "dev", "object": "model"}]})
            self._json(404, {"error": {"message": "not found"}})

        def do_POST(self):
            if self.path.rstrip("/") != "/v1/chat/completions":
                return self._json(404, {"error": {"message": "not found"}})
            if mode == "fail":
                return self._json(500, {"error": {"message": "替身模型模擬的服務錯誤"}})
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
            user = next((m["content"] for m in reversed(body["messages"]) if m["role"] == "user"), "")
            # 修正請求會在原本的訊息後附上「不合格」說明（rag._generate_checked），所以算第二次回答
            question, _, feedback = user.partition(REPAIR_MARK)
            content = json.dumps(reply_for(question, 2 if feedback else 1, mode), ensure_ascii=False)
            model = body.get("model", "dev")
            if not body.get("stream"):
                return self._json(
                    200,
                    {
                        "model": model,
                        "choices": [
                            {"index": 0, "message": {"role": "assistant", "content": content}, "finish_reason": "stop"}
                        ],
                        "usage": {"total_tokens": len(content)},
                    },
                )
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.end_headers()

            def send(chunk: dict) -> None:
                self.wfile.write(f"data: {json.dumps(chunk, ensure_ascii=False)}\n\n".encode())
                self.wfile.flush()

            for ch in content:
                send({"model": model, "choices": [{"index": 0, "delta": {"content": ch}, "finish_reason": None}]})
                if delay:
                    time.sleep(delay)
            send({"model": model, "choices": [{"index": 0, "delta": {}, "finish_reason": "stop"}]})
            send({"model": model, "choices": [], "usage": {"total_tokens": len(content)}})
            self.wfile.write(b"data: [DONE]\n\n")
            self.close_connection = True

        def log_message(self, fmt, *args):  # 不印請求內容
            pass

    return ThreadingHTTPServer((host, port), Handler)


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--port", type=int, default=8009)
    parser.add_argument("--mode", choices=MODES, default="normal")
    parser.add_argument("--delay", type=float, default=0.02, help="串流時每個字之間的秒數")
    args = parser.parse_args(argv)
    server = make_server(args.port, args.mode, args.delay)
    print(f"替身 LLM：http://{HOST}:{server.server_address[1]}/v1（模式 {args.mode}）；Ctrl+C 結束", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
