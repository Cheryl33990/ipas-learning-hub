"""OpenAI 相容聊天端點的格式與失敗訊息；只用標準函式庫，核心離線示範（demo.py）也會用到。

HTTP 服務本身在 server.py（需要 serve extra：FastAPI／uvicorn）。
"""

from __future__ import annotations

import json
import time
import uuid

HOST = "127.0.0.1"  # 預設只綁本機；只有容器內（見 compose.yaml 的 serve）改綁 0.0.0.0，主機端仍只公開在 127.0.0.1
MAX_BODY = 1_000_000
FAILURES = (ValueError, OSError, KeyError, TypeError, ImportError)


def last_user_message(payload: dict) -> str:
    """取最後一則使用者訊息當題目；平台附帶的系統提示與歷史對話不使用。"""
    messages = payload.get("messages") if isinstance(payload, dict) else None
    for message in reversed(messages if isinstance(messages, list) else []):
        if isinstance(message, dict) and message.get("role") == "user":
            content = message.get("content")
            if isinstance(content, list):  # OpenAI 的分段格式，只取文字段
                content = "\n".join(
                    p.get("text", "") for p in content if isinstance(p, dict) and p.get("type") == "text"
                )
            if isinstance(content, str) and content.strip():
                return content.strip()
            break
    raise ValueError("請求中沒有使用者訊息")


def failure_text(exc: Exception) -> str:
    return (
        "⚠ 無法產生有依據的解答\n\n"
        f"原因：{exc}\n\n"
        "以上不是解答，請勿當作有依據的內容。若原因是無法連線 LLM 服務，請先啟動本機模型再重試。"
    )


ABOUT_PAGE = """<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><title>API 端點</title>
<body style="font-family:sans-serif;max-width:40em;margin:3em auto;line-height:1.6">
<h1>這是 OpenAI 相容的 API 端點，不是網頁</h1>
<p>請在聊天介面（例如 AnythingLLM）中把這個位址當成模型使用，從聊天介面提問。</p>
<p>可用路徑：<code>GET /v1/models</code>、<code>POST /v1/chat/completions</code>。</p>
<p>唯讀的 RAG 觀測 API 在 <code>/api</code>，schema 見 <code>/api/openapi.json</code>。</p>
</body></html>"""


def _base(kind: str, model: str) -> dict:
    return {"id": f"chatcmpl-{uuid.uuid4().hex}", "object": kind, "created": int(time.time()), "model": model}


def answer_or_failure(question: str, answer_fn) -> str:
    try:
        return answer_fn(question)
    except FAILURES as exc:  # 以清楚的警示文字回覆，讓聊天畫面顯示原因
        return failure_text(exc)


def chat_response(payload: dict, answer_fn, model: str) -> tuple[int, dict]:
    try:
        question = last_user_message(payload)
    except ValueError as exc:
        return 400, {"error": {"message": str(exc), "type": "invalid_request_error"}}
    text = answer_or_failure(question, answer_fn)
    return 200, {
        **_base("chat.completion", model),
        "choices": [{"index": 0, "message": {"role": "assistant", "content": text}, "finish_reason": "stop"}],
        "usage": {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0},
    }


def sse_chunks(text: str, model: str):
    """/v1 串流的資料事件：整段（已檢查的）文字放在一個 chunk，再送結束 chunk 與 [DONE]。"""
    base = _base("chat.completion.chunk", model)
    for delta, finish in (({"role": "assistant", "content": text}, None), ({}, "stop")):
        chunk = {**base, "choices": [{"index": 0, "delta": delta, "finish_reason": finish}]}
        yield f"data: {json.dumps(chunk, ensure_ascii=False)}\n\n"
    yield "data: [DONE]\n\n"


KEEPALIVE = ": keepalive\n\n"  # SSE 註解行：規格要求接收端忽略，只用來讓連線在生成期間保持有資料
