"""FastAPI 版服務的新行為：/v1 串流心跳、觀測 API（/api）、串流聊天與 OpenAPI。只用合成資料與替身模型。"""

import json
import logging
import threading
import time
from pathlib import Path
from types import SimpleNamespace
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import numpy as np
import pytest

from ipas_hub import cli
from ipas_hub.guide import Page, chunk_pages
from ipas_hub.knowledge import KnowledgeBase, canonical, digest
from ipas_hub.llm import LLMConfig, chat_json_stream
from ipas_hub.rag import DraftTracker, draft_segments
from ipas_hub.server import (
    HOST,
    KnowledgeView,
    make_server,
    openapi_text,
    sse_chunks,
)

SIZE, STRIDE = 12, 8
PAGES = {
    "s1": [Page("3-1", "差分隱私在資料中加入雜訊，保護個人資料不被識別。", 9), Page("3-2", "同態加密運算。", 10)],
    "doc": [Page("1", "模型部署需要監控。", 1)],
}


def synthetic_payload(vectors=None) -> dict:
    """依正式切塊程式（chunk_pages）產生片段，ID 格式與 build_index 相同。"""
    chunks = [
        {
            "id": f"{source}:{c.label}:{c.index}",
            "source": source,
            "page": c.label,
            "text": c.text,
            **({"pdf_page": c.pdf_page} if c.pdf_page else {}),
        }
        for source, pages in PAGES.items()
        for c in chunk_pages(pages, SIZE, STRIDE)
    ]
    data = {
        "schema_version": 1,
        "knowledge_base": "ipas",
        "chunk_size": SIZE,
        "chunk_stride": STRIDE,
        "embedding": None
        if vectors is None
        else {"name": "fake", "revision": "r1", "dimensions": vectors.shape[1], "sha256": digest(vectors.tobytes())},
        "sources": [
            {
                "id": "s1",
                "name": "科目一",
                "version": "v1",
                "sha256": "a" * 64,
                "pages": 2,
                "errata": "applied",
                "patch_report": [{"id": "fix-1", "applied_on": ["3-1"]}, {"id": "fix-2", "applied_on": []}],
                "url": "https://example.org/s1.pdf",
            },
            {
                "id": "doc",
                "name": "手冊",
                "version": "2.0",
                "sha256": "b" * 64,
                "pages": 1,
                "parser": "pdf",
                "errata": "not_applied",
                "patch_report": [],
            },
        ],
        "chunks": chunks,
    }
    return {"index_id": digest(canonical(data)), **data}


class Encoder:
    def __init__(self, vector):
        self.vector = np.asarray(vector, dtype=np.float32)

    def encode(self, texts, **kwargs):
        return [self.vector]


def vector_kb() -> KnowledgeBase:
    n = len(synthetic_payload()["chunks"])
    rng = np.random.default_rng(0)
    vectors = rng.normal(size=(n, 4)).astype(np.float32)
    vectors /= np.linalg.norm(vectors, axis=1, keepdims=True)
    return KnowledgeBase(synthetic_payload(vectors), vectors, Encoder(vectors[-1]))


@pytest.fixture
def pdf(tmp_path):
    path = tmp_path / "s1.pdf"
    path.write_bytes(b"%PDF-synthetic")
    return path


def start(server):
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://{HOST}:{server.server_address[1]}"


@pytest.fixture
def api(pdf):
    """單庫模式：檔案索引含向量，s1 的 PDF 可開，doc 的 PDF 不在本機。"""
    kb = vector_kb()
    view = KnowledgeView(kb=kb, models=["rag"], method="hybrid", pdf_names={"s1": "s1.pdf"})
    server = make_server(lambda q: "", 0, "rag", files={"s1.pdf": pdf}, knowledge={"ipas": view})
    base = start(server)
    yield base, kb
    server.shutdown()
    server.server_close()


def get(url):
    try:
        with urlopen(url, timeout=10) as res:
            return res.status, json.loads(res.read())
    except HTTPError as err:
        return err.code, json.loads(err.read())


def post(url, payload, raw=False):
    req = Request(url, json.dumps(payload).encode(), {"Content-Type": "application/json"})
    try:
        with urlopen(req, timeout=10) as res:
            body = res.read().decode()
            return res.status, res.headers.get("Content-Type"), body if raw else json.loads(body)
    except HTTPError as err:
        return err.code, err.headers.get("Content-Type"), json.loads(err.read())


# ---- /v1 串流：資料事件與原本相同，生成期間只送 SSE 註解 ----


def data_events(text: str) -> list[dict]:
    return [json.loads(line[6:]) for line in text.split("\n\n") if line.startswith("data: {")]


def without_ids(chunk: dict) -> dict:
    return {k: v for k, v in chunk.items() if k not in ("id", "created")}


def test_v1_stream_sends_keepalive_comments_while_waiting_and_the_same_data_events():
    def slow(question):
        time.sleep(0.3)
        return f"狀態：有依據\n{question} [教材1]"

    server = make_server(slow, 0, "rag", heartbeat=0.05)
    base = start(server)
    try:
        status, ctype, text = post(
            base + "/v1/chat/completions",
            {"model": "rag", "messages": [{"role": "user", "content": "題目"}], "stream": True},
            raw=True,
        )
    finally:
        server.shutdown()
        server.server_close()
    assert status == 200 and ctype.startswith("text/event-stream")
    blocks = [b for b in text.split("\n\n") if b]
    comments = [b for b in blocks if b.startswith(":")]
    data = [b for b in blocks if not b.startswith(":")]
    assert len(comments) >= 2 and all(b == ": keepalive" for b in comments)
    assert blocks.index(data[0]) > blocks.index(comments[-1])  # 內容在心跳之後才送，不夾在中間
    expected = [b for b in "".join(sse_chunks("狀態：有依據\n題目 [教材1]", "rag")).split("\n\n") if b]
    assert data[-1] == expected[-1] == "data: [DONE]"
    assert [without_ids(c) for c in data_events(text)] == [without_ids(json.loads(line[6:])) for line in expected[:-1]]


def test_v1_routes_unknown_model_and_trailing_slash_like_before():
    server = make_server(None, 0, "rag", models={"rag": lambda q: "甲", "law": lambda q: "乙"})
    base = start(server)
    try:
        status, _, body = post(
            base + "/v1/chat/completions/", {"model": "law", "messages": [{"role": "user", "content": "q"}]}
        )
        assert status == 200 and body["choices"][0]["message"]["content"] == "乙"
        status, _, body = post(
            base + "/v1/chat/completions", {"model": "x", "messages": [{"role": "user", "content": "q"}]}
        )
        assert status == 400 and body["error"]["type"] == "invalid_request_error"
        assert get(base + "/v1/models/") == (
            200,
            {"object": "list", "data": [{"id": n, "object": "model", "owned_by": "local"} for n in ("rag", "law")]},
        )
    finally:
        server.shutdown()
        server.server_close()


def test_request_content_is_not_written_to_logs(capfd, caplog):
    secret = "機密題目-7f3a"
    caplog.set_level(logging.DEBUG)
    server = make_server(lambda q: "回覆", 0, "rag")
    base = start(server)
    try:
        post(base + "/v1/chat/completions", {"model": "rag", "messages": [{"role": "user", "content": secret}]})
        post(
            base + "/v1/chat/completions",
            {"model": "rag", "messages": [{"role": "user", "content": secret}], "stream": True},
            raw=True,
        )
        get(base + "/v1/models")
    finally:
        server.shutdown()
        server.server_close()
    out, err = capfd.readouterr()
    assert secret not in out and secret not in err
    assert secret not in caplog.text
    assert "/v1/chat/completions" not in out + err + caplog.text  # 不記錄存取紀錄


# ---- 觀測 API ----


def test_kb_list_and_document_list(api):
    base, kb = api
    status, body = get(base + "/api/kb")
    assert status == 200
    assert body == {
        "knowledge_bases": [
            {
                "kb": "ipas",
                "index_id": kb.index_id,
                "models": ["rag"],
                "method": "hybrid",
                "documents": 2,
                "chunks": len(kb.chunks),
                "chunk_size": SIZE,
                "chunk_stride": STRIDE,
                "embedding": {"name": "fake", "revision": "r1", "dimensions": 4},
            }
        ]
    }
    status, body = get(base + "/api/kb/ipas/docs")
    assert status == 200 and body["kb"] == "ipas" and body["index_id"] == kb.index_id
    s1, doc = body["documents"]
    assert s1 == {
        "id": "s1",
        "name": "科目一",
        "version": "v1",
        "sha256": "a" * 64,
        "parser": "ipas",
        "pages": 2,
        "chunks": sum(1 for c in kb.chunks if c["source"] == "s1"),
        "first_pdf_page": 9,
        "last_pdf_page": 10,
        "errata": "applied",
        "errata_count": 2,
        "errata_applied": 1,
        "pdf_url": "/files/s1.pdf",
        "source_url": "https://example.org/s1.pdf",
        "retrieved_at": None,
        "embedding_model": "fake",
        "embedding_revision": "r1",
        "index_id": kb.index_id,
    }
    assert (
        doc["parser"] == "pdf" and doc["pdf_url"] is None and doc["errata_count"] == 0
    )  # 本機沒有核對過的檔案就不給連結


def test_page_lists_chunks_with_character_ranges_and_overlap(api):
    base, kb = api
    status, page = get(base + "/api/kb/ipas/docs/s1/pages/9")
    assert status == 200
    text = PAGES["s1"][0].text
    assert page["page_label"] == "3-1" and page["pdf_url"] == "/files/s1.pdf#page=9"
    assert [c["id"] for c in page["chunks"]] == [f"s1:3-1:{n}" for n in range(len(page["chunks"]))]
    previous_end = None
    for n, chunk in enumerate(page["chunks"]):
        start, end = chunk["range"]["start"], chunk["range"]["end"]
        assert (start, chunk["index"]) == (n * STRIDE, n)
        assert text[start:end] == chunk["text"]  # 範圍能從頁面文字切回同一段
        if n == 0:
            assert chunk["overlap_prev"] is None
        else:
            assert chunk["overlap_prev"] == {"start": start, "end": previous_end}
            assert previous_end - start == SIZE - STRIDE
        previous_end = end
    assert page["chunks"][-1]["range"]["end"] == len(text)


def test_page_errors_and_pages_without_text(api):
    base, _ = api
    status, body = get(base + "/api/kb/ipas/docs/s1/pages/11")
    assert status == 404 and "超出範圍" in body["error"]["message"]
    status, body = get(base + "/api/kb/ipas/docs/s1/pages/1")  # 封面等沒有納入索引的頁：範圍內，但沒有片段
    assert status == 200 and body["chunks"] == [] and body["page_label"] is None
    assert get(base + "/api/kb/ipas/docs/missing/pages/1")[0] == 404
    assert get(base + "/api/kb/nope/docs/s1/pages/9")[0] == 404
    assert get(base + "/api/kb/ipas/docs/s1/pages/0")[0] == 422
    assert get(base + "/api/kb/ipas/docs/s1/pages/abc")[0] == 422


def test_chunk_detail_includes_its_page(api):
    base, kb = api
    status, body = get(base + "/api/kb/ipas/chunks/s1:3-1:1")
    assert status == 200 and body["index_id"] == kb.index_id
    assert body["chunk"]["id"] == "s1:3-1:1" and body["chunk"]["range"]["start"] == STRIDE
    assert body["page"]["pdf_page"] == 9 and "s1:3-1:1" in [c["id"] for c in body["page"]["chunks"]]
    status, body = get(base + "/api/kb/ipas/chunks/s1:9-9:0")
    assert status == 404 and body["error"]["message"] == "找不到片段 s1:9-9:0"
    assert get(base + "/api/kb/nope/chunks/s1:3-1:0")[0] == 404


def test_unknown_kb_is_a_uniform_404(api):
    base, _ = api
    for path in ("/api/kb/nope/docs", "/api/kb/nope/chunks/x", "/api/kb/nope/docs/s1/pages/1"):
        status, body = get(base + path)
        assert status == 404 and body == {"error": {"message": "找不到知識庫 nope", "type": "invalid_request_error"}}
    status, _, body = post(base + "/api/kb/nope/search", {"query": "差分隱私"})
    assert status == 404 and body["error"]["message"] == "找不到知識庫 nope"


def test_search_returns_three_branches_matching_search(api):
    base, kb = api
    status, _, body = post(base + "/api/kb/ipas/search", {"query": "差分隱私 雜訊", "k": 4})
    assert status == 200 and body["vector_available"] is True and body["method"] == "hybrid"
    # 審查 I2：回應本身帶出這次檢索所用資料的版本（索引與嵌入模型 revision）
    assert body["index_id"] == kb.index_id
    assert body["embedding"] == {"name": "fake", "revision": "r1", "dimensions": 4}
    for branch, method in (("bm25", "bm25"), ("vector", "vector"), ("fused", "hybrid")):
        assert [r["chunk_id"] for r in body[branch]] == [h["id"] for h in kb.search("差分隱私 雜訊", 4, method)]
        assert [r["rank"] for r in body[branch]] == list(range(1, len(body[branch]) + 1))
        scores = [r["score"] for r in body[branch]]
        assert scores == sorted(scores, reverse=True)
        # 畫面以片段全文做預覽（UI 審查 S06／D1）：與片段 API 的全文相同
        assert [r["text"] for r in body[branch]] == [h["text"] for h in kb.search("差分隱私 雜訊", 4, method)]
    full = [[h["id"] for h in kb.search("差分隱私 雜訊", 20, method)] for method in ("bm25", "vector")]
    for r in body["fused"]:  # RRF 分數可由兩個分支（各取前 20）的名次手算
        expected = sum(1 / (60 + ranks.index(r["chunk_id"]) + 1) for ranks in full if r["chunk_id"] in ranks)
        assert r["score"] == pytest.approx(expected)


def test_search_validation_errors(api):
    base, _ = api
    for payload in ({"query": "   "}, {"query": ""}, {"query": "差分", "k": 0}, {"query": "差分", "k": 21}, {"k": 3}):
        assert post(base + "/api/kb/ipas/search", payload)[0] == 422


def test_search_without_vectors_reports_only_bm25():
    kb = KnowledgeBase(synthetic_payload())
    server = make_server(
        lambda q: "", 0, "rag", knowledge={"ipas": KnowledgeView(kb=kb, models=["rag"], method="bm25")}
    )
    base = start(server)
    try:
        status, _, body = post(base + "/api/kb/ipas/search", {"query": "差分隱私"})
    finally:
        server.shutdown()
        server.server_close()
    assert status == 200 and body["vector_available"] is False
    assert body["vector"] is None and body["fused"] is None
    assert [r["chunk_id"] for r in body["bm25"]] == [h["id"] for h in kb.search("差分隱私", 5, "bm25")]
    assert all(r["bm25_rank"] == r["rank"] and r["vector_rank"] is None for r in body["bm25"])
    assert body["embedding"] is None and body["index_id"] == kb.index_id


def test_index_without_chunk_settings_or_pdf_pages_degrades_explicitly():
    data = synthetic_payload()
    data.pop("index_id")
    data.pop("chunk_stride")
    for c in data["chunks"]:
        c.pop("pdf_page", None)
    kb = KnowledgeBase({"index_id": digest(canonical(data)), **data})
    server = make_server(
        lambda q: "", 0, "rag", knowledge={"ipas": KnowledgeView(kb=kb, models=["rag"], method="bm25")}
    )
    base = start(server)
    try:
        status, body = get(base + "/api/kb/ipas/chunks/s1:3-1:0")
        assert status == 200 and body["chunk"]["range"] is None and body["page"] is None
        status, body = get(base + "/api/kb/ipas/docs/s1/pages/9")
        assert status == 404 and "沒有記錄" in body["error"]["message"]
    finally:
        server.shutdown()
        server.server_close()


# ---- 三分支檢索（KnowledgeBase） ----


def test_search_branches_agree_with_search_and_fuse_by_rrf():
    kb = vector_kb()
    branches = kb.search_branches("差分隱私 雜訊", 5)
    for branch, method in (("bm25", "bm25"), ("vector", "vector"), ("fused", "hybrid")):
        assert [kb.chunks[i]["id"] for i, _ in branches[branch]] == [
            h["id"] for h in kb.search("差分隱私 雜訊", 5, method)
        ]
    sims = kb.vectors @ kb.encoder.vector
    assert [s for _, s in branches["vector"]] == pytest.approx([float(sims[i]) for i, _ in branches["vector"]])
    with pytest.raises(ValueError, match="k 須介於"):
        kb.search_branches("差分", 0)


# 超過 RRF 候選數（20）的合成索引：每段由固定詞彙隨機組成，向量隨機；查詢向量固定。
LARGE_TERMS = ["差分隱私", "同態加密", "雜訊", "模型", "部署", "監控", "資料", "梯度", "過擬合", "正規化"]
LARGE_QUERY = "差分隱私 雜訊 模型 部署 監控 梯度"


def large_vector_kb() -> KnowledgeBase:
    rng = np.random.default_rng(11)
    pages = [Page(f"{n}-1", "，".join(rng.choice(LARGE_TERMS, size=4)) + "。", n) for n in range(1, 61)]
    chunks = [
        {"id": f"s1:{c.label}:{c.index}", "source": "s1", "page": c.label, "text": c.text, "pdf_page": c.pdf_page}
        for c in chunk_pages(pages, SIZE, STRIDE)
    ]
    vectors = rng.normal(size=(len(chunks), 4)).astype(np.float32)
    vectors /= np.linalg.norm(vectors, axis=1, keepdims=True)
    data = synthetic_payload(vectors)
    data.pop("index_id")
    data["chunks"] = chunks
    query_vector = rng.normal(size=4)
    return KnowledgeBase(
        {"index_id": digest(canonical(data)), **data}, vectors, Encoder(query_vector / np.linalg.norm(query_vector))
    )


def test_rrf_uses_top_20_of_each_branch_with_constant_60():
    """以字面的 20 與 60 手算 RRF（不經 _fuse），並確認測資真的有落在第 20 名之後的候選。"""
    kb = large_vector_kb()
    full = {m: [h["id"] for h in kb.search(LARGE_QUERY, 20, m)] for m in ("bm25", "vector")}
    assert len(full["bm25"]) == 20 and len(kb.chunks) > 40  # BM25 有超過 20 個正分候選，才能測到截斷
    expected: dict[str, float] = {}
    for ranking in full.values():
        for rank, cid in enumerate(ranking[:20], 1):
            expected[cid] = expected.get(cid, 0) + 1 / (60 + rank)
    order = sorted(expected, key=lambda c: (-expected[c], [x["id"] for x in kb.chunks].index(c)))
    branches = kb.search_branches(LARGE_QUERY, 20)
    assert [kb.chunks[i]["id"] for i, _ in branches["fused"]] == order[:20]
    assert [s for _, s in branches["fused"]] == pytest.approx([expected[c] for c in order[:20]])
    for branch in ("bm25", "vector"):  # 候選池就是各分支前 20，名次從 1 起算
        pool = branches["pool"][branch]
        assert {kb.chunks[i]["id"]: rank for i, rank in pool.items()} == {c: r for r, c in enumerate(full[branch], 1)}


def test_search_rows_report_each_branch_rank_within_the_rrf_pool():
    """S1：只在一個分支前 k、但另一分支前 20 也有的片段，要回報另一分支的名次（不能被當成只有單一分支）。"""
    kb = large_vector_kb()
    view = KnowledgeView(kb=kb, models=["rag"], method="hybrid")
    server = make_server(lambda q: "", 0, "rag", knowledge={"ipas": view})
    base = start(server)
    try:
        status, _, body = post(base + "/api/kb/ipas/search", {"query": LARGE_QUERY, "k": 5})
    finally:
        server.shutdown()
        server.server_close()
    assert status == 200 and body["rrf_pool"] == 20 and body["rrf_k"] == 60
    full = {m: [h["id"] for h in kb.search(LARGE_QUERY, 20, m)] for m in ("bm25", "vector")}
    rows = [r for branch in ("bm25", "vector", "fused") for r in body[branch]]
    for r in rows:
        for branch in ("bm25", "vector"):
            ids = full[branch]
            assert r[f"{branch}_rank"] == (ids.index(r["chunk_id"]) + 1 if r["chunk_id"] in ids else None)
        fused_score = sum(1 / (60 + r[f"{b}_rank"]) for b in ("bm25", "vector") if r[f"{b}_rank"] is not None)
        if r in body["fused"]:
            assert r["score"] == pytest.approx(fused_score)
    # 測資須涵蓋 S1 的情況：兩分支前 20 都有，但只有一邊在前 5
    assert any(r["bm25_rank"] and r["vector_rank"] and (r["bm25_rank"] <= 5) != (r["vector_rank"] <= 5) for r in rows)
    # 次要項 3：bm25_rank 為 null 時，bm25_matched 區分「BM25 名次在前 20 之後」與「BM25 分數為 0」
    positive = {kb.chunks[i]["id"] for i in kb._keyword_ranking(LARGE_QUERY)[0]}
    assert all(r["bm25_matched"] == (r["chunk_id"] in positive) for r in rows)
    unranked = [r for r in body["vector"] + body["fused"] if r["bm25_rank"] is None]
    assert {r["bm25_matched"] for r in unranked} == {True, False}, "測資須同時有兩種情況"


# ---- 串流聊天 ----


def read_events(text: str) -> list[tuple[str, dict]]:
    events = []
    for block in text.split("\n\n"):
        lines = [line for line in block.split("\n") if line and not line.startswith(":")]
        if lines:
            assert lines[0].startswith("event: ") and lines[1].startswith("data: ")
            events.append((lines[0][7:], json.loads(lines[1][6:])))
    return events


def chat_server(run, heartbeat=15.0):
    return make_server(lambda q: "", 0, "rag", chat={"rag": run}, heartbeat=heartbeat)


def test_chat_stream_sends_events_in_order_and_ends_with_final():
    def run(question, emit):
        emit(
            "retrieval",
            {
                "hits": [
                    {
                        "rank": 1,
                        "score": None,
                        "chunk_id": "s1:3-1:0",
                        "doc": "s1",
                        "page_label": "3-1",
                        "pdf_page": 9,
                        "text": "片段全文",
                    }
                ]
            },
        )
        emit("draft", {"delta": "第一句"})
        emit("draft", {"delta": "\n第二句"})
        emit("checking", {})
        return {
            "text": f"狀態：有依據\n{question}",
            "status": "supported",
            "basis": "textbook_only",
            "generation": {"segments": []},
            "web_error": None,
        }

    server = chat_server(run)
    base = start(server)
    try:
        status, ctype, text = post(base + "/api/chat", {"model": "rag", "question": " 題目 "}, raw=True)
    finally:
        server.shutdown()
        server.server_close()
    assert status == 200 and ctype.startswith("text/event-stream")
    events = read_events(text)
    assert [e for e, _ in events] == ["retrieval", "draft", "draft", "checking", "final"]
    assert events[0][1]["hits"][0]["text"] == "片段全文"  # 檢查器「檢索」分頁的預覽來源
    assert "".join(d["delta"] for e, d in events if e == "draft") == "第一句\n第二句"
    assert events[-1][1]["text"] == "狀態：有依據\n題目"


def test_chat_stream_reports_failures_as_error_event_and_rejects_unknown_model():
    def run(question, emit):
        raise ValueError("無法連線 LLM 服務：連線被拒")

    server = chat_server(run, heartbeat=0.05)
    base = start(server)
    try:
        status, _, text = post(base + "/api/chat", {"model": "rag", "question": "題目"}, raw=True)
        events = read_events(text)
        assert status == 200 and [e for e, _ in events] == ["error"]
        assert events[0][1]["message"] == "無法連線 LLM 服務：連線被拒"
        assert events[0][1]["text"].startswith("⚠ 無法產生有依據的解答")
        status, _, body = post(base + "/api/chat", {"model": "other", "question": "題目"})
        assert status == 400 and "模型" in body["error"]["message"]
        assert post(base + "/api/chat", {"model": "rag", "question": "  "})[0] == 422
    finally:
        server.shutdown()
        server.server_close()


def test_chat_stream_never_sends_events_that_break_the_schema():
    def run(question, emit):
        emit("draft", {"wrong": 1})
        return {}

    server = chat_server(run)
    base = start(server)
    try:
        _, _, text = post(base + "/api/chat", {"model": "rag", "question": "題目"}, raw=True)
    finally:
        server.shutdown()
        server.server_close()
    assert [e for e, _ in read_events(text)] == ["error"]


def stream_lines(content: str, finish="stop"):
    """把模型的完整回覆切成多個 SSE chunk（每 5 個字元一段），模擬 vLLM 的串流。"""
    lines = [
        "data: "
        + json.dumps(
            {"model": "m", "choices": [{"index": 0, "delta": {"content": content[i : i + 5]}, "finish_reason": None}]}
        )
        for i in range(0, len(content), 5)
    ]
    lines.append("data: " + json.dumps({"model": "m", "choices": [{"index": 0, "delta": {}, "finish_reason": finish}]}))
    lines.append("data: " + json.dumps({"model": "m", "choices": [], "usage": {"total_tokens": 7}}))
    lines.append("data: [DONE]")
    return [(line + "\n").encode() for line in lines] + [b"\n"]


class FakeResponse:
    def __init__(self, lines):
        self.lines = lines

    def __enter__(self):
        return iter(self.lines)

    def __exit__(self, *exc):
        return False


def test_chat_json_stream_returns_the_same_shape_as_chat_json():
    seen, pieces = [], []
    content = json.dumps({"status": "supported", "segments": [{"text": "甲", "citations": ["s1:3-1:0"]}]})

    def opener(req, timeout):
        seen.append(json.loads(req.data))
        return FakeResponse(stream_lines(content))

    out = chat_json_stream(LLMConfig("http://127.0.0.1:8000/v1", "m"), "系統", "使用者", pieces.append, opener=opener)
    assert "".join(pieces) == content
    assert out["output"] == json.loads(content) and out["model"] == "m" and out["usage"] == {"total_tokens": 7}
    assert seen[0]["stream"] is True and seen[0]["response_format"] == {"type": "json_object"}
    with pytest.raises(ValueError, match="截斷"):
        chat_json_stream(
            LLMConfig("http://127.0.0.1:8000/v1", "m"),
            "s",
            "u",
            lambda t: None,
            opener=lambda r, timeout: FakeResponse(stream_lines(content, "length")),
        )
    with pytest.raises(ValueError, match="沒有回傳內容"):
        chat_json_stream(
            LLMConfig("http://127.0.0.1:8000/v1", "m"),
            "s",
            "u",
            lambda t: None,
            opener=lambda r, timeout: FakeResponse([b"data: [DONE]\n"]),
        )
    # 上游在送出結束訊號前斷線：回報串流中斷，而不是把半截內容當成無效 JSON（審查次要項 4）
    cut = stream_lines(content)[:2]
    with pytest.raises(ValueError, match="串流在完成前中斷"):
        chat_json_stream(
            LLMConfig("http://127.0.0.1:8000/v1", "m"),
            "s",
            "u",
            lambda t: None,
            opener=lambda r, timeout: FakeResponse(cut),
        )


def cli_args(**extra):
    return SimpleNamespace(
        k=3,
        method="bm25",
        llm_url="http://127.0.0.1:8000/v1",
        model="m",
        allow_remote=False,
        web="none",
        web_k=4,
        verify=False,
        answer_prompt=None,
        **extra,
    )


def test_cli_chat_stream_drafts_then_checks_and_final_text_matches_v1(tmp_path, monkeypatch):
    kb = KnowledgeBase(synthetic_payload())
    replies = [
        json.dumps({"status": "supported", "segments": [{"text": "捏造的引用", "citations": ["s9:1-1:0"]}]}),
        json.dumps({"status": "supported", "segments": [{"text": "差分隱私加入雜訊", "citations": ["s1:3-1:0"]}]}),
    ]
    calls = []

    def fake_stream(cfg, system, user, on_delta, opener=None):
        content = replies[len(calls)]
        calls.append(user)
        for i in range(0, len(content), 3):
            on_delta(content[i : i + 3])
        return {"output": json.loads(content), "model": "m", "usage": None, "elapsed_ms": 1.0}

    monkeypatch.setattr(cli, "chat_json_stream", fake_stream)
    events = []
    run = cli.chat_stream(kb, cli_args(), tmp_path, None)
    final = run("差分隱私", lambda event, data: events.append((event, data)))
    names = [e for e, _ in events]
    assert names[0] == "retrieval" and names.count("retry") == 1 and names.count("checking") == 2
    retry = names.index("retry")
    first, second = names[:retry], names[retry + 1 :]
    assert "draft" in first and "draft" in second and first[-1] == "checking" and second[-1] == "checking"
    drafts = [
        "".join(d["delta"] for e, d in events[a:b] if e == "draft") for a, b in ((0, retry), (retry + 1, len(events)))
    ]
    assert drafts == ["捏造的引用", "差分隱私加入雜訊"]
    assert "s9:1-1:0" in events[retry][1]["reason"]
    assert final["status"] == "supported" and final["generation"]["repair_attempts"] == 1

    replies[:] = replies[1:]  # 同一個回答走 /v1（非串流）時，文字必須相同
    calls.clear()
    monkeypatch.setattr(
        cli,
        "chat_json",
        lambda cfg, system, user: {"output": json.loads(replies[0]), "model": "m", "usage": None, "elapsed_ms": 1.0},
    )
    assert cli.answer_text(kb, "差分隱私", cli_args(), tmp_path) == final["text"]


def test_draft_text_is_prefix_stable_while_json_streams_in():
    for ensure_ascii in (True, False):
        content = json.dumps(
            {
                "status": "supported",
                "segments": [
                    {"text": '第一句"引號"\n換行\\😀', "citations": ["a:1:0"]},
                    {"text": '第二句 text: "x"', "citations": []},
                ],
            },
            ensure_ascii=ensure_ascii,
        )
        tracker, out, previous = DraftTracker(), "", ""
        for ch in content:
            out += tracker.feed(ch)
            current = "\n".join(draft_segments(tracker.raw))
            assert current.startswith(previous)
            previous = current
        assert out == '第一句"引號"\n換行\\😀\n第二句 text: "x"'
    assert draft_segments('{"status":"supported"') == []


# ---- OpenAPI ----


def test_openapi_lists_api_paths_and_event_models_only():
    schema = json.loads(openapi_text())
    assert set(schema["paths"]) == {
        "/api/kb",
        "/api/kb/{kb}/docs",
        "/api/kb/{kb}/docs/{doc}/pages/{page}",
        "/api/kb/{kb}/chunks/{chunk_id}",
        "/api/kb/{kb}/search",
        "/api/chat",
    }
    names = set(schema["components"]["schemas"])
    assert {
        "RetrievalEvent",
        "DraftEvent",
        "RetryEvent",
        "CheckingEvent",
        "FinalEvent",
        "ErrorEvent",
        "ErrorResponse",
    } <= names
    assert openapi_text() == openapi_text()  # 輸出穩定，CI 才能比對


def test_committed_openapi_schema_matches_the_code(capsys):
    root = Path(__file__).resolve().parents[1]
    assert cli.export_openapi(root / "web/openapi.json", check=True) == 0, capsys.readouterr().err


def test_web_chat_warnings_use_the_same_wording_as_v1():
    """審查 I4：聊天頁的 ⚠ 說明與 /v1（rag.render_text）用同一組文字；任一邊改字都要一起改。"""
    from ipas_hub.rag import BASIS_LABELS, SUPPORT_WARNINGS

    path = Path(__file__).resolve().parents[1] / "web/src/lib/chat.ts"
    if not path.exists():  # 測試映像的 build context 只含 web/openapi.json；主機 CI 的 pytest 仍會檢查
        pytest.skip("此環境沒有前端原始碼")
    source = path.read_text(encoding="utf-8")
    for verdict, text in SUPPORT_WARNINGS.items():
        assert f'{verdict}: "{text}"' in source, verdict
    for basis, text in BASIS_LABELS.items():
        assert f'{basis}: "{text}"' in source, basis
