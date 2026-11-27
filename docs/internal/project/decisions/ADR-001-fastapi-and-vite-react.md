<!--
title: ADR-001 FastAPI 後端與 Vite＋React 前端
status: approved
updated: 2026-11-25
owner: 使用者（決策）；AI 協助起草
tags: [decision]
related: [../brief.md, ../progress.md]
-->

# ADR-001：後端改用 FastAPI，前端選 Vite＋React，串流草稿走新端點

狀態說明：第 1、2 項決策與第 3 項的 SSE 方向由使用者 2026-11-25 確認（見 [brief](../brief.md)）。本文的細節（事件名稱、心跳間隔、錯誤格式）是 AI 依確認的方向起草，實作與測試結果見 [progress](../progress.md)。

## Context（脈絡）

到 2026-11-25 為止，`server.py` 用標準函式庫 `http.server` 實作 OpenAI 相容的 `/v1/chat/completions`、`/v1/models` 與 `/files/` 檔案服務，介面只有 AnythingLLM。專案要擴大成全端作品，加一個「RAG 可觀測性」網頁，用來看 PDF 被切成哪些片段、檢索各分支撈到什麼、為什麼某段被引用。

約束：

- 只綁 127.0.0.1，不做登入或多人權限；教材、切塊原文與索引不進版控。
- 核心離線示範只能依賴 numpy 與 pypdf。
- 檢索演算法與評估結果（BM25、RRF k=60 各取前 20、chunk 400／300）不能變。
- `/v1` 要讓 AnythingLLM 照樣能接。

不改的話：手寫 handler 要自己做路由、JSON 驗證、錯誤格式與 schema，前端型別只能手抄，前後端容易對不上。原本的 SSE 是生成完才一次送出，畫面在生成期間（實測約 7–16 秒）沒有任何回饋。

## Decision（決策）

### 1．後端：`http.server` → FastAPI（uvicorn）

`server.py` 改用 FastAPI，跑在 uvicorn 上。新的唯讀 API 放在 `/api` 前綴，回應都用 Pydantic model 定義。OpenAPI schema 匯出到 `web/openapi.json`，CI 檢查它跟程式一致。依賴放在 optional extra `serve`（fastapi、uvicorn），核心示範不需要。

- `make_server()` 保留原本的介面（`serve_forever`、`shutdown`、`server_close`、`server_address`），CLI 的 `serve` 參數與行為不變。
- 不開 Swagger UI／ReDoc（`/docs`、`/redoc`）：它們會從外部 CDN 載入 JS，本機工具不需要；schema 在 `/api/openapi.json`。
- 關閉 uvicorn 的 access log，維持「不把請求內容寫進 log」。
- `/v1` 的 400／404 錯誤維持 `{"error": {"message", "type"}}` 格式；`/v1/models/`、`/v1/chat/completions/` 這類結尾斜線照舊直接回應，不轉址。

被否決的方案：

- **繼續用 `http.server`、手寫 schema**：不增加依賴，但路由、驗證、OpenAPI 都要自己寫，前端型別無法自動產生。
- **Flask＋手寫 OpenAPI**：同步模型與現有程式相近，但 schema 與型別驗證要再加套件，SSE 也要另外處理。
- **Starlette 不加 FastAPI**：依賴更少，但沒有 Pydantic 驅動的 OpenAPI，等於回到手寫 schema。

### 2．前端：Vite＋React＋TypeScript SPA（第 2 階段才建立 `web/`）

前端放在 `web/`，是 Vite 建置的靜態 SPA，型別由 openapi-typescript 從 `web/openapi.json` 產生。這一輪只建立 `web/openapi.json`。

被否決的方案：**Next.js**。它的強項是 SSR、SEO 與 Node 端 API routes；這裡後端已經是 Python，介面只在本機給一個人用，不需要 SSR 或 SEO。用 Next.js 會多一個 Node 執行期與第二套伺服器路由，打包時還要多管一個服務。

### 3．串流：`/v1` 契約不變，草稿走 `POST /api/chat`

問題：回答流程要等完整 JSON 產生後才能檢查引用；不合格時會整份重生一次（`rag._generate_checked`）。OpenAI 串流協定無法撤回已送出的 delta，AnythingLLM 會把收到的 delta 全接起來；在 `/v1` 先串草稿再補檢查結果，畫面上會同時出現草稿與最終版，重生時還會留下被否決的草稿。所以：

**`/v1/chat/completions`（`stream: true`）**：輸出內容與 2026-11-25 前逐字相同：一個 chunk 放完整、已檢查的文字，接著 `finish_reason: "stop"` 的 chunk，最後 `data: [DONE]`。唯一的差別是送出時機：收到請求就先回應標頭，送一行 SSE 註解 `: keepalive`，生成期間每 15 秒再送一次，回答檢查完才送資料事件。SSE 規格規定以 `:` 開頭的行要忽略；openai-node 的 SSE 解析器也會略過。所以這不算改變輸出契約，但這也**不是**逐字串流。

**`POST /api/chat`（新端點）**：輸入 `{model, question}`，`model` 必須是已設定的路由，與 `/v1` 同樣檢查。回應是 `text/event-stream`，事件依序如下：

| 事件 | 何時送 | data |
|---|---|---|
| `retrieval` | 教材檢索完成 | 本次取回的片段（名次、chunk_id、來源、頁） |
| `draft` | 模型每產生一段文字 | `{"delta": "..."}`：從模型 JSON 的 `segments[].text` 逐步解出來的文字，句與句用換行分隔；**未經檢查** |
| `retry` | 第一次輸出沒通過引用檢查、要重生 | `{"reason": "..."}`；前端應丟棄目前的草稿 |
| `checking` | 回答 JSON 產生完畢，開始檢查與模型逐句核對 | `{}` |
| `final` | 檢查完成 | 最終文字（與 `/v1` 相同的 Markdown）＋結構化結果（segments、sources、各句檢查）＋外搜錯誤 |
| `error` | 流程失敗（LLM 無法連線、修正後仍捏造引用等） | `{"message", "text"}`；`text` 與 `/v1` 的失敗警示相同 |

每個串流的最後一個事件一定是 `final` 或 `error`，之後就關閉連線。引用檢查只在完整回答產生後做，這點與現在相同；草稿只是「生成中」的預覽，前端要明確標示，收到 `final` 就整段換掉。引用檢查、修正次數、拒答規則與最終文字的程式路徑都和 `/v1` 共用，`rag.answer` 只多一個可選參數，讓回答那次呼叫改用串流。

為此在 `llm.py` 加 `chat_json_stream()`：送出相同的請求，只多 `stream: true`。它邊收邊回呼文字片段，最後回傳與 `chat_json()` 相同格式的結果（同樣解析 JSON，`finish_reason: "length"` 同樣拒絕）。

被否決的方案：

- **`/v1` 也串草稿，最後附檢查後版本**：AnythingLLM 會顯示兩份文字，被否決的草稿也留在畫面上，改變了現有輸出契約。使用者 2026-11-25 不採用。
- **在 `/v1` 用自訂 SSE event 送檢查結果**：openai-node 會把帶 JSON 的自訂 event 當成 chunk 傳給呼叫端，缺 `choices` 可能讓 AnythingLLM 出錯。
- **本輪不做真串流**：做法最簡單，但第 3 階段的聊天頁需要這個端點，晚做只是延後同一個設計。

## Consequences（後果）

正面：

- `/api` 的回應都有 Pydantic model 與 OpenAPI schema，前端型別可自動產生，CI 會擋下 schema 漂移。
- 可觀測性 API 讓切塊範圍、三個檢索分支與引用來源都能從網頁查看，檔案索引與 pg 都支援。
- 聊天頁能在生成期間顯示草稿，AnythingLLM 的使用方式不變。

負面與成本：

- `serve` 需要額外安裝 fastapi、uvicorn 與其依賴（授權見 THIRD_PARTY_NOTICES）；Docker 映像變大。
- `/v1` 仍是生成完才送內容，AnythingLLM 使用者看不到逐字輸出，README 照實寫。
- 草稿沒有經過引用檢查，重生時會被整段丟棄；前端如果沒標好，使用者可能誤把草稿當成答案。
- 用戶端中途斷線時，背景的模型呼叫會跑完才結束（`urllib` 無法中途取消），不會提早釋放 GPU。
- 草稿解析依賴 prompt 的 JSON 格式（`segments[].text`）；如果模型不照格式輸出，就不會有草稿事件，但 `final` 仍照常檢查。

中性：

- `server.py` 改成依賴 fastapi；其他模組照舊延遲匯入，核心示範不受影響。
- CI 與 Dockerfile 的 `uv sync` 要加 `--extra serve`。
- `pgstore.nearest()` 回傳的查詢函式多一個 `scored()` 方法（回傳序號與餘弦相似度），供檢索除錯 API 顯示分數；原本的呼叫方式與排序不變。

## References（參考資料）

- [brief：全端化範圍（2026-11-25）](../brief.md)
- [可觀測性 API 設計與測法](https://github.com/Cheryl33990/ipas-learning-hub/blob/3ffbe99/docs/internal/project/design/observability-api.md)
- [server.py](../../../../src/ipas_hub/server.py)、[rag.py](../../../../src/ipas_hub/rag.py)、[llm.py](../../../../src/ipas_hub/llm.py)
- WHATWG HTML Living Standard「Server-sent events」：以冒號開頭的行是註解，接收端要忽略。
