<!--
title: RAG 可觀測性 API（第 1 階段）設計與測法
status: draft
updated: 2026-11-25
-->

# RAG 可觀測性 API（第 1 階段）設計與測法

範圍與驗收條件的主來源是 [brief](../brief.md) 的「全端化」一節，決策理由見 [ADR-001](../decisions/ADR-001-fastapi-and-vite-react.md)。本文記介面、失敗情境與測法；實際執行結果記在 [progress](../progress.md)。

## 介面

所有 `/api` 回應都定義成 Pydantic model，錯誤格式統一為 `{"error": {"message": str, "type": str}}`。`{kb}` 是知識庫 ID（例如 `ipas`），不是聊天介面的模型名稱；同一個庫被多個路由使用時只列一次，並在 `models` 列出所有路由名稱。

| 端點 | 說明 | 錯誤 |
|---|---|---|
| `GET /api/kb` | 依 routes（或單庫模式的 `--served-name`）列知識庫：kb、index_id、對應模型、serve 使用的檢索方法、文件數與片段數、embedding | — |
| `GET /api/kb/{kb}/docs` | 每份文件的名稱、版本、SHA-256、頁數、片段數、勘誤狀態與筆數、parser、PDF 是否可開、embedding 模型與 revision、index_id、切塊設定 | 未知 kb → 404 |
| `GET /api/kb/{kb}/docs/{doc}/pages/{page}` | `{page}` 是 PDF 頁序（從 1 起算）。回傳頁碼標籤、PDF 連結，以及該頁每個片段的 ID、序號、字元範圍 `[start, end)`、文字、與前一片段的重疊範圍 | 未知 kb／doc → 404；頁碼 < 1 → 422；大於該文件已索引的最大 PDF 頁 → 404；舊索引沒有 PDF 頁 → 404 |
| `GET /api/kb/{kb}/chunks/{chunk_id}` | 單一片段（同上欄位）＋它所在那一頁的所有片段 | 未知 kb、不存在的 chunk → 404 |
| `POST /api/kb/{kb}/search` | 輸入 `{query, k}`（k 為 1–20）。回傳 `bm25`、`vector`、`fused` 三組排名（名次、分數、chunk_id、來源、頁，以及 `bm25_rank`／`vector_rank`：該片段在 RRF 候選池即各分支前 `rrf_pool` 名中的名次，不在其中為 null；`bm25_matched`：BM25 分數是否大於 0，用來區分「名次在候選池之後」與「BM25 沒有命中」）、`rrf_pool`、`rrf_k`、`embedding`（索引記錄的嵌入模型名稱、revision 與維度，沒有向量時為 null；審查 I2）、serve 使用的方法，以及向量是否可用（2026-11-25 審查 S1 後新增候選池名次） | 未知 kb → 404；query 空白或 k 超出範圍 → 422；索引沒有向量時 `vector` 與 `fused` 為 `null`，不報錯 |
| `POST /api/chat` | `{model, question}` → SSE：`retrieval`、`draft`、`retry`、`checking`、`final`／`error`，見 ADR-001 | 未知 model → 400 |
| `GET /api/openapi.json` | OpenAPI schema；`cli openapi` 匯出同一份到 `web/openapi.json` | — |

字元範圍的來源：切塊是頁內固定視窗（`guide.chunk_pages`），第 i 段的起點是 `i × chunk_stride`、終點是起點加片段長度；重疊範圍是 `[起點, 前一段終點)`，用頁內座標表示。這些值由索引記錄的 `chunk_size`／`chunk_stride` 與片段序號算出，不另外存，也不改變索引內容或 index_id。

PDF 連結：只有 `source_files()` 核對過雜湊的檔案才給連結，否則為 `null`。連結是相對路徑（`/files/<名稱>#page=N`），讓之後的前端可以同源開啟；路由模式下沿用 `<路由名稱>--<來源>.pdf` 的檔名。

分數：`bm25` 是 BM25 分數（只列 > 0 的片段，與 `search()` 相同）；`vector` 是餘弦相似度（檔案索引用記憶體向量計算，pg 用 `1 - (embedding <=> 查詢向量)`）；`fused` 是 RRF 分數 `Σ 1/(60 + rank)`，BM25 與向量各取前 20。三組排名與 `search()` 的 `bm25`／`vector`／`hybrid` 結果必須一致。

## 測法

改程式前定下以下測法。所有測試只用合成資料與替身模型；pg 的部分沿用 `PG_TEST_DSN` 機制，沒設定就略過。

| 驗收項目 | 測試 | 判準 |
|---|---|---|
| 現有 `/v1` 行為不變 | `tests/test_server.py` 現有測試照舊對真的 HTTP 伺服器（`make_server`）發請求，斷言不放寬 | 全部通過 |
| `/v1` 串流的資料事件與原本逐字相同 | 新測試：同一個 `answer_fn`，串流回應去掉 `:` 註解行之後，要與 `sse_chunks()` 的輸出逐行相同（id／created 除外）；生成較慢時先收到 `: keepalive` | 通過 |
| 不把請求內容寫進 log | 新測試：送出含特殊字串的問題，擷取 stdout／stderr 與 logging，都不得出現該字串 | 通過 |
| `KnowledgeBase.search` 回傳值不變 | 先在**重構前**用合成索引（含同分、向量與 BM25 名次相反的情況）錄下 bm25／vector／hybrid 的完整輸出，寫成固定期望值；重構後比對 | 重構前後都通過 |
| 三分支與 `search()` 一致 | 新測試：`search_branches()` 的 bm25／vector／fused chunk_id 序列等於 `search()` 三種方法的結果；fused 分數等於手算 RRF | 通過 |
| 新 API 正常回應 | 新測試：檔案索引合成庫，逐一呼叫 `/api/kb`、docs、pages、chunks、search，檢查欄位與數值（頁數、片段數、勘誤筆數、字元範圍、重疊範圍、PDF 連結） | 通過 |
| 錯誤情況 | 未知 kb、不存在的 doc、不存在的 chunk、頁碼 0、頁碼超出範圍、空白 query、k=0／21、未知 model | 依上表的狀態碼回應，錯誤格式一致 |
| pg 也支援 | `tests/test_pgstore.py` 新增 `needs_db` 測試：合成索引載入 pg，同一組 API 回應與檔案索引相同（向量分數在容許誤差內） | 有 PG_TEST_DSN 時通過；本機以 pgvector 容器實跑一次 |
| 串流聊天 | 新測試：替身 LLM 串流 JSON，檢查事件順序（retrieval → draft… → checking → final）、草稿文字、final 文字等於 `/v1` 文字；第一次引用錯誤時有 `retry`；LLM 失敗時以 `error` 結束 | 通過 |
| `llm.chat_json_stream` | 新測試：假的 opener 回傳 SSE 位元組，回呼收到的片段串起來等於完整內容，回傳格式與 `chat_json` 相同；`finish_reason: length` 被拒 | 通過 |
| 草稿擷取 | 新測試：把 JSON 一個字一個字餵進去，每一步的草稿都是下一步的前綴；跳脫字元（`\n`、`\"`、`\uXXXX`）正確 | 通過 |
| OpenAPI 一致 | `cli openapi --check web/openapi.json` 在 CI 執行；測試確認 schema 含所有 `/api` 路徑與事件 model | schema 與程式不一致時 CI 失敗 |
| CLI `serve` 參數不變 | 現有 `test_serve_command_defaults_to_loopback_host`；另以 `--help` 對照參數清單 | 通過 |
| 離線示範 | `python -m ipas_hub.demo` | 六個情境都達到預期 |
| 實際端點 | 用 curl 對本機 serve（合成或真實索引）逐一打每個端點，記錄步驟與結果到 progress | 每個端點都有紀錄；沒打到的照實寫 |
| CI | ruff check、ruff format --check、pytest、demo、compose config、docker build test／runtime、openapi 檢查 | PR 上全綠 |

回復方式：所有變更都在 `feat/fastapi-api` branch；`/v1` 行為由既有測試鎖住，若 FastAPI 版出問題，可回到 `37d28b9` 的 `server.py`。
