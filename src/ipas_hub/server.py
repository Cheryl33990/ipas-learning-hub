"""HTTP 服務（FastAPI）：OpenAI 相容的 /v1、唯讀的 RAG 觀測 API（/api）與教材檔案（/files/）。

- /v1/chat/completions、/v1/models：供現成聊天介面當作模型使用。回答文字由呼叫端提供的 answer_fn 產生；
  串流時輸出內容與非串流相同，生成期間只送 SSE 註解當心跳（設計見 ADR-001）。
- /api：知識庫、文件、頁面片段、單一片段與三分支檢索的唯讀查詢，以及邊生成邊送草稿的 /api/chat。
- /files/<名稱>：只提供呼叫端明列的檔案，讓引用連結能在瀏覽器開啟原始文件。

只綁本機迴路位址；不記錄存取紀錄，不把請求內容寫進 log。
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import socket
import threading
from dataclasses import dataclass, field
from functools import cached_property
from typing import Any, Literal

from fastapi import FastAPI, Path, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import HTMLResponse, JSONResponse, StreamingResponse
from pydantic import BaseModel, ConfigDict, Field, field_validator
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.responses import FileResponse

from .knowledge import RRF_K, RRF_POOL
from .openai_compat import (  # noqa: F401 — 沿用原本從 server 匯入的名稱
    ABOUT_PAGE,
    FAILURES,
    HOST,
    KEEPALIVE,
    MAX_BODY,
    answer_or_failure,
    chat_response,
    failure_text,
    last_user_message,
    sse_chunks,
)

HEARTBEAT_SECONDS = 15.0
API_VERSION = "0.1.0"
log = logging.getLogger(__name__)


# ---- /api 的資料模型（OpenAPI 與前端型別由這裡產生） ----


class ErrorBody(BaseModel):
    message: str
    type: str


class ErrorResponse(BaseModel):
    error: ErrorBody


class EmbeddingInfo(BaseModel):
    name: str
    revision: str
    dimensions: int


def embedding_info(view: "KnowledgeView") -> EmbeddingInfo | None:
    """索引記錄的嵌入模型；索引沒有向量時為 None。"""
    embedding = view.kb.payload.get("embedding")
    return EmbeddingInfo(**{k: embedding[k] for k in ("name", "revision", "dimensions")}) if embedding else None


class KnowledgeBaseSummary(BaseModel):
    kb: str = Field(description="知識庫 ID，用於 /api/kb/{kb}")
    index_id: str
    models: list[str] = Field(description="對應的聊天模型（路由）名稱")
    method: Literal["bm25", "vector", "hybrid"] = Field(description="serve 回答時使用的檢索方法")
    documents: int
    chunks: int
    chunk_size: int | None
    chunk_stride: int | None
    embedding: EmbeddingInfo | None


class KnowledgeBaseList(BaseModel):
    knowledge_bases: list[KnowledgeBaseSummary]


class DocumentInfo(BaseModel):
    id: str
    name: str
    version: str
    sha256: str
    parser: str = Field(description="ipas（學習指引，頁尾頁碼）或 pdf（一般文件，以 PDF 頁序為頁碼）")
    pages: int | None = Field(description="有擷取到文字、納入索引的頁數")
    chunks: int
    first_pdf_page: int | None
    last_pdf_page: int | None
    errata: str | None = Field(description="applied、not_applied；舊索引沒有記錄時為 null")
    errata_count: int = Field(description="勘誤筆數")
    errata_applied: int = Field(description="實際套用到至少一頁的勘誤筆數")
    pdf_url: str | None = Field(description="本機檔案與索引雜湊相同時才提供")
    source_url: str | None
    retrieved_at: str | None
    embedding_model: str | None
    embedding_revision: str | None
    index_id: str


class DocumentList(BaseModel):
    kb: str
    index_id: str
    documents: list[DocumentInfo]


class CharRange(BaseModel):
    start: int = Field(description="頁內字元位置（Unicode code point），含")
    end: int = Field(description="頁內字元位置，不含")


class ChunkView(BaseModel):
    id: str
    doc: str
    index: int = Field(description="同一頁內的第幾段（從 0 起算）")
    page_label: str
    pdf_page: int | None
    range: CharRange | None = Field(description="由切塊設定算出；索引沒有記錄切塊設定時為 null")
    overlap_prev: CharRange | None = Field(description="與前一段重疊的範圍（頁內座標）；第一段為 null")
    text: str


class PageView(BaseModel):
    kb: str
    index_id: str
    doc: str
    pdf_page: int
    page_label: str | None = Field(description="這一頁沒有納入索引時為 null")
    pdf_url: str | None
    chunks: list[ChunkView]


class ChunkDetail(BaseModel):
    kb: str
    index_id: str
    chunk: ChunkView
    page: PageView | None = Field(description="片段所在頁；舊索引沒有記錄 PDF 頁時為 null")


class SearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=2000)
    k: int = Field(default=5, ge=1, le=20)

    @field_validator("query")
    @classmethod
    def not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("問題不可空白")
        return value


class RankedChunk(BaseModel):
    rank: int
    score: float | None = Field(description="bm25：BM25 分數；vector：餘弦相似度；fused：RRF 分數")
    chunk_id: str
    doc: str
    page_label: str
    pdf_page: int | None
    text: str = Field(description="片段全文（與 /api/kb/{kb}/chunks/{chunk_id} 的 chunk.text 相同），供畫面預覽")


class SearchHit(RankedChunk):
    bm25_rank: int | None = Field(
        description="在 BM25 分支的名次；只計 RRF 納入融合的前 rrf_pool 名，不在其中為 null（對 RRF 沒有貢獻）"
    )
    vector_rank: int | None = Field(
        description="在向量分支的名次；只計 RRF 納入融合的前 rrf_pool 名，不在其中或沒有向量時為 null"
    )
    bm25_matched: bool = Field(
        description="BM25 分數是否大於 0；bm25_rank 為 null 時用來區分「名次在候選池之後」與「BM25 沒有命中」"
    )


class SearchBranches(BaseModel):
    kb: str
    index_id: str
    query: str
    k: int
    method: Literal["bm25", "vector", "hybrid"] = Field(description="serve 回答時使用的檢索方法")
    vector_available: bool
    embedding: EmbeddingInfo | None = Field(
        description="索引記錄的嵌入模型與 revision（檢索資料的版本）；索引沒有向量時為 null"
    )
    rrf_pool: int = Field(description="RRF 每個分支納入融合的候選數")
    rrf_k: int = Field(description="RRF 常數")
    bm25: list[SearchHit]
    vector: list[SearchHit] | None
    fused: list[SearchHit] | None = Field(description="RRF（常數 rrf_k，兩分支各取前 rrf_pool）")


class ChatRequest(BaseModel):
    model: str
    question: str = Field(min_length=1, max_length=20000)

    @field_validator("question")
    @classmethod
    def not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("問題不可空白")
        return value.strip()


# /api/chat 的 SSE 事件 data（事件名稱見 CHAT_EVENTS；收到 final 或 error 後串流結束）


class RetrievalEvent(BaseModel):
    hits: list[RankedChunk]


class DraftEvent(BaseModel):
    delta: str = Field(description="新增的草稿文字；未經引用檢查，句與句以換行分隔")


class RetryEvent(BaseModel):
    reason: str = Field(description="第一次回覆沒通過檢查的原因；收到後應丟棄目前的草稿")


class CheckingEvent(BaseModel):
    pass


class FinalEvent(BaseModel):
    model_config = ConfigDict(extra="forbid")

    text: str = Field(description="與 /v1 相同的最終文字（Markdown）")
    status: Literal["supported", "insufficient"]
    basis: str
    generation: dict[str, Any] = Field(description="結構化的回答與引用檢查結果（segments、sources、verification…）")
    web_error: str | None


class ErrorEvent(BaseModel):
    message: str
    text: str = Field(description="與 /v1 相同的失敗警示文字")


CHAT_EVENTS = {
    "retrieval": RetrievalEvent,
    "draft": DraftEvent,
    "retry": RetryEvent,
    "checking": CheckingEvent,
    "final": FinalEvent,
    "error": ErrorEvent,
}


# ---- 知識庫資料 ----


@dataclass
class KnowledgeView:
    """觀測 API 看到的一個知識庫：已載入的 KnowledgeBase、對應的路由與 /files/ 檔名（來源 ID → 檔名）。"""

    kb: Any
    models: list[str]
    method: str
    pdf_names: dict = field(default_factory=dict)

    @cached_property
    def ord(self) -> dict[str, int]:
        """片段 ID → 序號；第一次查詢時才建立。"""
        return {c["id"]: i for i, c in enumerate(self.kb.chunks)}

    @cached_property
    def pages(self) -> dict[tuple[str, int], list[int]]:
        """（來源, PDF 頁）→ 該頁片段的序號，依索引順序。"""
        pages: dict[tuple[str, int], list[int]] = {}
        for i, c in enumerate(self.kb.chunks):
            if c.get("pdf_page"):
                pages.setdefault((c["source"], c["pdf_page"]), []).append(i)
        return pages

    def pdf_url(self, doc: str, page: int | None = None) -> str | None:
        name = self.pdf_names.get(doc)
        if not name:
            return None
        return f"/files/{name}" + (f"#page={page}" if page else "")


class ApiError(Exception):
    def __init__(self, status: int, message: str, kind: str = "invalid_request_error"):
        self.status, self.message, self.kind = status, message, kind


def error_json(status: int, message: str, kind: str = "invalid_request_error") -> JSONResponse:
    return JSONResponse({"error": {"message": message, "type": kind}}, status_code=status)


def _chunk_index(chunk: dict) -> int:
    tail = chunk["id"].rsplit(":", 1)[-1]
    return int(tail) if tail.isdigit() else 0


def chunk_view(view: KnowledgeView, i: int) -> ChunkView:
    """字元範圍由切塊設定推得：第 n 段起點 n × stride，終點為起點加片段長度（guide.chunk_pages）。"""
    chunk = view.kb.chunks[i]
    index = _chunk_index(chunk)
    stride = view.kb.payload.get("chunk_stride")
    span = overlap = None
    if isinstance(stride, int):
        start = index * stride
        span = CharRange(start=start, end=start + len(chunk["text"]))
        if index > 0 and i > 0 and view.kb.chunks[i - 1]["source"] == chunk["source"]:
            previous = view.kb.chunks[i - 1]
            if previous["page"] == chunk["page"] and _chunk_index(previous) == index - 1:
                previous_end = (index - 1) * stride + len(previous["text"])
                if previous_end > start:
                    overlap = CharRange(start=start, end=previous_end)
    return ChunkView(
        id=chunk["id"],
        doc=chunk["source"],
        index=index,
        page_label=chunk["page"],
        pdf_page=chunk.get("pdf_page"),
        range=span,
        overlap_prev=overlap,
        text=chunk["text"],
    )


def page_view(view: KnowledgeView, doc: str, page: int) -> PageView:
    if doc not in view.kb.sources:
        raise ApiError(404, f"知識庫 {view.kb.knowledge_base} 沒有文件 {doc}")
    known = [p for (source, p) in view.pages if source == doc]
    if not known:
        raise ApiError(404, "此索引沒有記錄這份文件的 PDF 頁，請以新版程式重建索引")
    if page > max(known):
        raise ApiError(404, f"頁碼超出範圍：{doc} 已索引的最後一頁是 PDF 第 {max(known)} 頁")
    ords = view.pages.get((doc, page), [])
    return PageView(
        kb=view.kb.knowledge_base,
        index_id=view.kb.index_id,
        doc=doc,
        pdf_page=page,
        page_label=view.kb.chunks[ords[0]]["page"] if ords else None,
        pdf_url=view.pdf_url(doc, page),
        chunks=[chunk_view(view, i) for i in ords],
    )


def document_info(view: KnowledgeView, source: dict) -> DocumentInfo:
    ords = [i for i, c in enumerate(view.kb.chunks) if c["source"] == source["id"]]
    pdf_pages = [view.kb.chunks[i]["pdf_page"] for i in ords if view.kb.chunks[i].get("pdf_page")]
    report = source.get("patch_report") or []
    embedding = view.kb.payload.get("embedding") or {}
    return DocumentInfo(
        id=source["id"],
        name=source["name"],
        version=source["version"],
        sha256=source.get("sha256", ""),
        parser=source.get("parser", "ipas"),
        pages=source.get("pages"),
        chunks=len(ords),
        first_pdf_page=min(pdf_pages) if pdf_pages else None,
        last_pdf_page=max(pdf_pages) if pdf_pages else None,
        errata=source.get("errata"),
        errata_count=len(report),
        errata_applied=sum(1 for r in report if r.get("applied_on")),
        pdf_url=view.pdf_url(source["id"]),
        source_url=source.get("url"),
        retrieved_at=source.get("retrieved_at"),
        embedding_model=embedding.get("name"),
        embedding_revision=embedding.get("revision"),
        index_id=view.kb.index_id,
    )


def ranked(view: KnowledgeView, pairs) -> list[RankedChunk]:
    out = []
    for rank, (i, score) in enumerate(pairs, 1):
        c = view.kb.chunks[i]
        out.append(
            RankedChunk(
                rank=rank,
                score=score,
                chunk_id=c["id"],
                doc=c["source"],
                page_label=c["page"],
                pdf_page=c.get("pdf_page"),
                text=c["text"],
            )
        )
    return out


def _sse(event: str, data: dict) -> str:
    payload = CHAT_EVENTS[event].model_validate(data).model_dump(mode="json")
    return f"event: {event}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"


# ---- 應用程式 ----

NOT_FOUND = {404: {"model": ErrorResponse, "description": "找不到知識庫、文件、頁面或片段"}}


def create_app(
    answer_fn,
    model: str,
    files: dict | None = None,
    models: dict | None = None,
    knowledge: dict | None = None,
    chat: dict | None = None,
    heartbeat: float = HEARTBEAT_SECONDS,
) -> FastAPI:
    """files 是「名稱 → 檔案路徑」的允許清單；只比對完整名稱，不把請求路徑接到檔案系統上。

    models 是「模型名稱 → answer_fn」的路由（未提供時只有 model 一個）；knowledge 是「知識庫 ID → KnowledgeView」；
    chat 是「模型名稱 → (問題, emit) → final 資料」，供 /api/chat 串流使用。
    """
    files = dict(files or {})
    routes = dict(models) if models is not None else None
    knowledge = dict(knowledge or {})
    chat = dict(chat or {})
    app = FastAPI(
        title="iPAS Learning Hub API",
        version=API_VERSION,
        description="本機 RAG 的唯讀觀測 API 與串流聊天。OpenAI 相容端點（/v1）與教材檔案（/files/）不列在此 schema。",
        docs_url=None,  # Swagger UI／ReDoc 會從外部 CDN 載入 JS；本機工具不開
        redoc_url=None,
        openapi_url="/api/openapi.json",
    )

    @app.exception_handler(StarletteHTTPException)
    async def http_error(request: Request, exc: StarletteHTTPException):
        message = {404: "找不到此路徑", 405: "不支援此請求方法"}.get(exc.status_code, str(exc.detail))
        return error_json(exc.status_code, message)

    @app.exception_handler(ApiError)
    async def api_error(request: Request, exc: ApiError):
        return error_json(exc.status, exc.message, exc.kind)

    def view_for(kb: str) -> KnowledgeView:
        if kb not in knowledge:
            raise ApiError(404, f"找不到知識庫 {kb}")
        return knowledge[kb]

    # ---- OpenAI 相容端點 ----

    @app.get("/", include_in_schema=False)
    @app.get("/v1", include_in_schema=False)
    @app.get("/v1/", include_in_schema=False)
    async def about():  # 用瀏覽器直接開時給說明，避免誤以為服務壞了
        return HTMLResponse(ABOUT_PAGE)

    @app.get("/v1/models", include_in_schema=False)
    @app.get("/v1/models/", include_in_schema=False)
    async def list_models():
        names = routes if routes is not None else [model]
        return {"object": "list", "data": [{"id": name, "object": "model", "owned_by": "local"} for name in names]}

    @app.post("/v1/chat/completions", include_in_schema=False)
    @app.post("/v1/chat/completions/", include_in_schema=False)
    async def chat_completions(request: Request):
        try:
            length = int(request.headers.get("Content-Length", 0))
            if not 0 < length <= MAX_BODY:
                raise ValueError("請求內容為空或過大")
            payload = json.loads(await request.body())
            question = last_user_message(payload)
        except (ValueError, UnicodeDecodeError) as exc:
            return error_json(400, f"請求格式錯誤：{exc}")
        selected_model, selected_answer = model, answer_fn
        if routes is not None:
            selected_model = payload.get("model")
            if not isinstance(selected_model, str) or selected_model not in routes:
                return error_json(400, "請指定已設定的模型／知識庫名稱")
            selected_answer = routes[selected_model]
        if not payload.get("stream"):
            status, body = await run_in_threadpool(chat_response, payload, selected_answer, selected_model)
            return JSONResponse(body, status_code=status)

        async def events():
            work = asyncio.get_running_loop().run_in_executor(None, answer_or_failure, question, selected_answer)
            yield KEEPALIVE
            while not (await asyncio.wait({work}, timeout=heartbeat))[0]:
                yield KEEPALIVE
            for line in sse_chunks(work.result(), selected_model):
                yield line

        return StreamingResponse(
            events(),
            media_type="text/event-stream; charset=utf-8",
            headers={"Cache-Control": "no-cache", "Connection": "close"},
        )

    # ---- 教材檔案 ----

    @app.get("/files/{name}", include_in_schema=False)
    async def serve_file(name: str):
        if name not in files:
            return error_json(404, "找不到此路徑")
        path = files[name]
        try:
            stat = path.stat()
        except OSError:
            return error_json(404, "檔案無法讀取")
        return FileResponse(  # 支援 Range 請求，之後的 PDF 檢視器可分段讀取
            path,
            media_type="application/pdf" if path.suffix.lower() == ".pdf" else "application/octet-stream",
            headers={"Content-Disposition": "inline", "X-Content-Type-Options": "nosniff"},
            stat_result=stat,
        )

    # ---- 觀測 API ----

    @app.get("/api/kb", response_model=KnowledgeBaseList, tags=["knowledge"])
    def list_knowledge_bases() -> KnowledgeBaseList:
        items = []
        for name, view in knowledge.items():
            items.append(
                KnowledgeBaseSummary(
                    kb=name,
                    index_id=view.kb.index_id,
                    models=list(view.models),
                    method=view.method,
                    documents=len(view.kb.sources),
                    chunks=len(view.kb.chunks),
                    chunk_size=view.kb.payload.get("chunk_size"),
                    chunk_stride=view.kb.payload.get("chunk_stride"),
                    embedding=embedding_info(view),
                )
            )
        return KnowledgeBaseList(knowledge_bases=items)

    @app.get("/api/kb/{kb}/docs", response_model=DocumentList, responses=NOT_FOUND, tags=["knowledge"])
    def list_documents(kb: str) -> DocumentList:
        view = view_for(kb)
        return DocumentList(
            kb=kb,
            index_id=view.kb.index_id,
            documents=[document_info(view, s) for s in view.kb.payload["sources"]],
        )

    @app.get("/api/kb/{kb}/docs/{doc}/pages/{page}", response_model=PageView, responses=NOT_FOUND, tags=["knowledge"])
    def get_page(kb: str, doc: str, page: int = Path(ge=1, description="PDF 頁序，從 1 起算")) -> PageView:
        return page_view(view_for(kb), doc, page)

    @app.get("/api/kb/{kb}/chunks/{chunk_id}", response_model=ChunkDetail, responses=NOT_FOUND, tags=["knowledge"])
    def get_chunk(kb: str, chunk_id: str) -> ChunkDetail:
        view = view_for(kb)
        if chunk_id not in view.ord:
            raise ApiError(404, f"找不到片段 {chunk_id}")
        chunk = chunk_view(view, view.ord[chunk_id])
        page = page_view(view, chunk.doc, chunk.pdf_page) if chunk.pdf_page else None
        return ChunkDetail(kb=kb, index_id=view.kb.index_id, chunk=chunk, page=page)

    @app.post(
        "/api/kb/{kb}/search",
        response_model=SearchBranches,
        responses={**NOT_FOUND, 400: {"model": ErrorResponse, "description": "檢索失敗（例如查詢向量無效）"}},
        tags=["retrieval"],
    )
    def search(kb: str, body: SearchRequest) -> SearchBranches:
        view = view_for(kb)
        try:
            branches = view.kb.search_branches(body.query, body.k)
        except ValueError as exc:
            raise ApiError(400, str(exc)) from exc
        pool = branches["pool"]

        def hits(pairs):
            return [
                SearchHit(
                    **r.model_dump(),
                    bm25_rank=pool["bm25"].get(i),
                    vector_rank=pool["vector"].get(i) if pool["vector"] is not None else None,
                    bm25_matched=i in branches["bm25_matched"],
                )
                for (i, _), r in zip(pairs, ranked(view, pairs))
            ]

        return SearchBranches(
            kb=kb,
            index_id=view.kb.index_id,
            query=body.query,
            k=body.k,
            method=view.method,
            vector_available=branches["vector"] is not None,
            embedding=embedding_info(view),
            rrf_pool=RRF_POOL,
            rrf_k=RRF_K,
            bm25=hits(branches["bm25"]),
            vector=hits(branches["vector"]) if branches["vector"] is not None else None,
            fused=hits(branches["fused"]) if branches["fused"] is not None else None,
        )

    @app.post(
        "/api/chat",
        tags=["chat"],
        responses={
            200: {
                "description": "SSE 串流；事件依序為 retrieval、draft…、checking、（retry、draft…、checking）、"
                "最後一定是 final 或 error。各事件的 data 見 components 的 *Event schema。",
                "content": {"text/event-stream": {"schema": {"type": "string"}}},
            },
            400: {"model": ErrorResponse, "description": "未知的模型名稱"},
        },
        response_class=StreamingResponse,
    )
    async def chat_stream(body: ChatRequest):
        if body.model not in chat:
            raise ApiError(400, "請指定已設定的模型／知識庫名稱")
        run = chat[body.model]
        loop = asyncio.get_running_loop()
        queue: asyncio.Queue = asyncio.Queue()

        def emit(event: str, data: dict) -> None:
            loop.call_soon_threadsafe(queue.put_nowait, (event, data))

        def work() -> None:
            try:
                emit("final", run(body.question, emit))
            except FAILURES as exc:
                emit("error", {"message": str(exc), "text": failure_text(exc)})
            except Exception as exc:  # noqa: BLE001 — 串流必須以 final／error 結束；只記錯誤類型，不記請求內容
                log.error("/api/chat 失敗：%s", type(exc).__name__)
                emit("error", {"message": "伺服器內部錯誤", "text": failure_text(RuntimeError("伺服器內部錯誤"))})

        async def events():
            loop.run_in_executor(None, work)
            yield KEEPALIVE
            while True:
                try:
                    event, data = await asyncio.wait_for(queue.get(), timeout=heartbeat)
                except TimeoutError:
                    yield KEEPALIVE
                    continue
                try:
                    yield _sse(event, data)
                except ValueError:  # 事件資料不符 schema：改送 error 並結束，不送出不合格式的資料
                    log.error("/api/chat 事件 %s 不符 schema", event)
                    yield _sse(
                        "error", {"message": "伺服器內部錯誤", "text": failure_text(RuntimeError("事件格式錯誤"))}
                    )
                    return
                if event in ("final", "error"):
                    return

        return StreamingResponse(
            events(), media_type="text/event-stream; charset=utf-8", headers={"Cache-Control": "no-cache"}
        )

    original_openapi = app.openapi

    def openapi_with_events():
        if app.openapi_schema:
            return app.openapi_schema
        schema = original_openapi()
        components = schema.setdefault("components", {}).setdefault("schemas", {})
        for model_cls in CHAT_EVENTS.values():
            extra = model_cls.model_json_schema(ref_template="#/components/schemas/{model}")
            for name, definition in extra.pop("$defs", {}).items():
                components.setdefault(name, definition)
            components[model_cls.__name__] = extra
        app.openapi_schema = schema
        return schema

    app.openapi = openapi_with_events
    return app


def openapi_text() -> str:
    """匯出 /api 的 OpenAPI schema（不需要索引資料）；結尾換行，供 web/openapi.json 與 CI 比對。"""
    schema = create_app(lambda q: "", "rag").openapi()
    return json.dumps(schema, ensure_ascii=False, indent=2) + "\n"


# ---- 伺服器 ----


class Server:
    """以 uvicorn 執行 app，介面與原本的 ThreadingHTTPServer 相同（serve_forever／shutdown／server_close）。

    建立時就綁定並 listen，所以 port 0 也能先從 server_address 取得實際埠號，且在 serve_forever 前送來的連線會排隊。
    """

    def __init__(self, app: FastAPI, host: str, port: int):
        import uvicorn

        family = socket.AF_INET6 if ":" in host else socket.AF_INET
        self.socket = socket.socket(family, socket.SOCK_STREAM)
        if os.name != "nt":  # Windows 的 SO_REUSEADDR 允許別的程式搶同一埠，不開
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            self.socket.bind((host, port))
            self.socket.listen(128)
        except OSError:
            self.socket.close()
            raise
        self.server_address = self.socket.getsockname()[:2]
        config = uvicorn.Config(
            app,
            log_level="warning",
            access_log=False,  # 不記錄請求路徑與內容
            server_header=False,
            lifespan="off",
            timeout_graceful_shutdown=5,
        )
        self.uvicorn = uvicorn.Server(config)
        self._stopped = threading.Event()
        self._stopped.set()

    def serve_forever(self) -> None:
        self._stopped.clear()
        try:
            self.uvicorn.run(sockets=[self.socket])
        finally:
            self._stopped.set()

    def shutdown(self) -> None:
        self.uvicorn.should_exit = True
        self._stopped.wait(timeout=10)

    def server_close(self) -> None:
        self.socket.close()


def make_server(
    answer_fn,
    port: int,
    model: str,
    files: dict | None = None,
    models: dict | None = None,
    host: str = HOST,
    knowledge: dict | None = None,
    chat: dict | None = None,
    heartbeat: float = HEARTBEAT_SECONDS,
) -> Server:
    """參數見 create_app；host 預設只綁本機。"""
    return Server(create_app(answer_fn, model, files, models, knowledge, chat, heartbeat), host, port)
