"""替身 LLM 的合成測試：格式、三種模式，以及接上真正的回答流程（rag.answer）時的行為。

這裡驗證的是開發工具本身（替身是否照腳本回覆），不能當成產品行為的證據；產品行為見 test_api／test_rag。
"""

import json
import threading
from types import SimpleNamespace

import pytest

from ipas_hub import cli, devllm
from ipas_hub.knowledge import KnowledgeBase, canonical, digest
from ipas_hub.llm import LLMConfig, chat_json, chat_json_stream


@pytest.fixture
def llm():
    servers = []

    def start(mode="normal"):
        server = devllm.make_server(0, mode)
        servers.append(server)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        return LLMConfig(f"http://127.0.0.1:{server.server_address[1]}/v1", "dev")

    yield start
    for server in servers:
        server.shutdown()
        server.server_close()


ANSWER_USER = json.dumps({"question": "q", "evidence": [{"id": "s1:1-1:0"}, {"id": "s1:1-2:0"}]}, ensure_ascii=False)


def test_binds_loopback_only():
    server = devllm.make_server(0)
    try:
        assert server.server_address[0] == "127.0.0.1"
    finally:
        server.server_close()


def test_answer_stream_is_valid_json_and_cites_evidence(llm):
    cfg = llm()
    pieces = []
    out = chat_json_stream(cfg, "system", ANSWER_USER, pieces.append)
    assert len(pieces) > 10 and json.loads("".join(pieces)) == out["output"]
    assert out["output"]["status"] == "supported"
    assert [s["citations"] for s in out["output"]["segments"]] == [["s1:1-1:0"], ["s1:1-2:0"]]


def test_verify_and_web_query_calls(llm):
    cfg = llm()
    verify = json.dumps({"segments": [{"n": 1, "text": "a", "citations": ["x"]}], "evidence": []})
    assert chat_json(cfg, "s", verify)["output"] == {"results": [{"n": 1, "verdict": "supported", "note": ""}]}
    assert chat_json(cfg, "s", "什麼是差分隱私？")["output"] == {"queries": []}


def test_retry_mode_fails_first_then_repairs(llm):
    cfg = llm("retry")
    first = chat_json(cfg, "s", ANSWER_USER)["output"]
    assert first["segments"][0]["citations"] == ["dev:0-0:9"]
    repaired = chat_json(cfg, "s", ANSWER_USER + devllm.REPAIR_MARK + "：引用了不存在的 id")["output"]
    assert repaired["segments"][0]["citations"] == ["s1:1-1:0"]


def test_fail_mode_returns_http_error(llm):
    with pytest.raises(ValueError, match="HTTP 500"):
        chat_json(llm("fail"), "s", ANSWER_USER)


def kb():
    data = {
        "schema_version": 1,
        "embedding": None,
        "sources": [{"id": "s1", "name": "科目一", "version": "v1"}],
        "chunks": [
            {"id": "s1:1-1:0", "source": "s1", "page": "1-1", "pdf_page": 5, "text": "合成：差分隱私加入雜訊"},
            {"id": "s1:1-2:0", "source": "s1", "page": "1-2", "pdf_page": 6, "text": "合成：差分隱私保護個人資料"},
        ],
    }
    return KnowledgeBase({"index_id": digest(canonical(data)), **data})


@pytest.mark.parametrize(("mode", "repairs"), [("normal", 0), ("retry", 1)])
def test_full_chat_stream_with_dev_llm(llm, tmp_path, monkeypatch, mode, repairs):
    """真正的 /api/chat 流程（cli.chat_stream → rag.answer）接替身 LLM：事件順序與修正次數。"""
    cfg = llm(mode)
    monkeypatch.setenv("LLM_BASE_URL", cfg.base_url)
    args = SimpleNamespace(
        k=2,
        method="bm25",
        llm_url=None,
        model="dev",
        allow_remote=False,
        web="none",
        web_k=4,
        verify=True,
        answer_prompt=None,
    )
    events = []
    final = cli.chat_stream(kb(), args, tmp_path, None)("差分隱私", lambda e, d: events.append(e))
    names = [e for i, e in enumerate(events) if i == 0 or e != events[i - 1]]
    expected = ["retrieval", "draft", "checking"] + (["retry", "draft", "checking"] if repairs else [])
    assert names == expected
    assert final["status"] == "supported" and final["generation"]["repair_attempts"] == repairs
    assert final["generation"]["verification"]["status"] == "done"
