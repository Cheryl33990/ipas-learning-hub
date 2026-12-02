# 系統架構

切塊與 embedding 選型、檢索細節及其驗證缺口，另見 [設計決策與取捨](design-decisions.md)。

這是一套以 iPAS 備考起步、可替換文字型 PDF 的本機 RAG。React 工作台支援評估、檢索除錯、文件管理、聊天與證據追溯。後端負責文件處理、版本化索引、混合檢索、引用檢查與知識庫路由，生成模型由本機 vLLM 提供。

## 資料與查詢流程

```mermaid
flowchart TD
    PDF[PDF + 來源設定與雜湊] --> Parse[iPAS / 一般 PDF 解析]
    Parse --> Chunk[頁內切塊 + PDF 頁碼]
    Chunk --> Index[版本化檔案索引 + 可選 embedding]
    Index --> PG[PostgreSQL + pgvector]
    CLI[CLI] --> Route[明確選庫與索引版本]
    AnythingLLM -->|/v1| Route
    Workspace[React 工作台] -->|/api/chat| Route
    Route --> Retrieval[BM25 / 向量 / RRF 混合]
    Index --> Retrieval
    PG --> Retrieval
    Route --> Web[可選維基百科證據]
    Retrieval --> LLM[本機 vLLM 生成]
    Web --> LLM
    LLM --> Validate[引用 ID 檢查 + 字詞警告]
    Validate --> Answer[回答 + 可回查 PDF 引用]
    Workspace -->|/api/kb| Obs[唯讀文件、頁面片段、三分支檢索]
    Workspace -->|/files| Source[通過雜湊核對的 PDF]
    PDF --> Source
    Summaries[版控評估彙總] --> Workspace
    Index --> Obs
    PG --> Obs
```

### HTTP 服務（FastAPI）

`cli serve` 啟動同一個 FastAPI app（uvicorn，只綁 127.0.0.1，不記錄存取紀錄），分成三組路徑。決策與取捨見 [ADR-001](internal/project/decisions/ADR-001-fastapi-and-vite-react.md)，介面細節見 [可觀測性 API 設計](https://github.com/Cheryl33990/ipas-learning-hub/blob/3ffbe99/docs/internal/project/design/observability-api.md)。

| 路徑 | 用途 | 契約 |
|---|---|---|
| `/v1/chat/completions`、`/v1/models` | AnythingLLM 等聊天介面 | OpenAI 相容；`stream: true` 時，生成期間只送 SSE 註解 `: keepalive`，回答檢查完才送整段文字，內容與非串流相同 |
| `/api/kb`、`/api/kb/{kb}/docs`、`…/docs/{doc}/pages/{page}`、`…/chunks/{chunk_id}`、`POST …/search` | 唯讀觀測：文件版本與雜湊、每頁片段的字元範圍與重疊、BM25／向量／RRF 三組排名與分數 | 回應都是 Pydantic model；schema 在 `/api/openapi.json`，匯出到 [web/openapi.json](../web/openapi.json)，CI 檢查與程式一致 |
| `POST /api/chat` | React 工作台的單輪聊天 | SSE 依序送出 `retrieval`、一或多個未核對的 `draft`、`checking`，最後是 `final` 或 `error`。需修正時，服務送出 `retry` 後重新生成。 `final` 提供可追溯的引用與核對結果。 |
| `/files/<名稱>` | 引用連結開 PDF | 只提供核對過雜湊的白名單檔案，支援 Range 請求 |

片段的字元範圍不另外存，而是由索引記錄的 `chunk_size`／`chunk_stride` 與片段序號推算（第 n 段起點為 n × stride），所以不改變索引內容或 index_id。檔案索引與 pg 用同一組 API；pg 的向量分數由資料庫以餘弦距離計算。

建置時先檢查 PDF 與勘誤雜湊，再保留來源、頁序與切塊設定；向量為可選，未建立向量也能使用 BM25。檔案索引是版本來源，資料庫由驗證過的索引載入；讀回時重新核對完整性。

查詢時 `--kb` 決定知識庫範圍，`index_id` 指定資料版本。多工作區由固定 model 路由到庫及外搜政策；未知 model 拒絕。serve 啟動時載入版本，更新資料後須重啟才會使用新索引。

### 網頁介面（`web/`）

Vite＋React＋TypeScript 工作台以 hash 路由保留文件、頁面、片段、搜尋、聊天及評估的既有入口。開發時由 Vite（127.0.0.1:5173）將 `/api` 和 `/files` 轉給 serve。型別由 openapi-typescript 從 `web/openapi.json` 產生，CI 會重新產生並比對。[工作台設計](https://github.com/Cheryl33990/ipas-learning-hub/blob/3ffbe99/docs/internal/project/design/rag_observability_blue_workspace.md)

| 畫面 | 內容 |
|---|---|
| 評估總覽 `#/overview`、實驗比較 `#/eval` | 建置時匯入 `examples/ipas/eval/` 的彙總。預設 631 題，可切換歷史的 248 題與 243 題。每版與該版 BM25 配對比較，保留答對率、信賴區間、結果分布與延遲。歷史研究入口為 `#/eval/research`。 |
| 文件管理 `#/`、文件詳細 `#/kb/<kb>/docs/<doc>` | 依名稱或 ID 搜尋。詳細頁顯示文件版本、SHA-256、索引、切塊與勘誤，並分開顯示已索引文字頁數、PDF 實體頁序與文件頁標。 |
| 證據 `#/kb/<kb>/docs/<doc>/pages/<n>?chunk=<id>`、片段直達 `#/kb/<kb>/chunks/<id>` | PDF 由 react-pdf 渲染，解析文字按範圍呈現片段與重疊。缺 PDF 時仍可讀片段。舊索引缺少頁序時，片段直達會顯示文字。從文件選頁或聊天引用進入時，返回可恢復原操作位置。 |
| 檢索除錯 `#/kb/<kb>/search?q=&k=` | 呼叫 `POST /api/kb/{kb}/search`。各欄顯示 BM25／向量／RRF 排名與分數。每列另標示該片段在 BM25／向量前 20 名（RRF 實際納入融合的候選）中的名次；「僅 BM25／僅 向量」以這份候選判定，不以畫面上的前 k 名判定。頁首顯示這次檢索所用資料的完整索引 ID 與嵌入模型 revision。可用鍵盤選取結果並開啟來源證據。 |
| 聊天 `#/chat` | 呼叫 `POST /api/chat`。回答句的 ⚠ 說明（模型核對、字詞核對原因、無引用等）與 `/v1` 文字同一套措辭。檢查器顯示引用核對、檢索片段與瀏覽器觀測的 SSE 到達時間。紀錄保存在分頁記憶體。可重送中斷的問題，停止顯示會關閉本輪前端連線。超過 40 秒沒有收到任何資料（後端每 15 秒送一次心跳）時視為連線中斷並標為失敗；開發 proxy 在 serve 中途結束時會立刻中斷瀏覽器端連線。 |

```mermaid
flowchart LR
    Documents[文件清單與詳細頁] --> Evidence[共用證據工作區]
    Retrieval[檢索除錯] --> Evidence
    Chat[聊天與引用檢查器] --> Evidence
    Evidence --> Page[PDF 原頁與解析片段]
    Evidence --> Origin[返回文件選頁或聊天原位置]
```

聊天引用進入證據時，引用判定繫於原引用片段。切換到其他片段會更新 PDF 和解析文字，並將目前片段標為「未核對」。串流中斷後重送會建立新的一輪。伺服器可依引用檢查送出 `retry` 事件，此時前端捨棄當輪舊草稿。

PDF 標亮只能盡量做到：字元範圍是相對於解析、正規化與套用勘誤後的頁面文字，和 PDF 文字層不是同一套座標。比對時兩邊都去掉空白並做 NFKC；勘誤替換過或項目符號字元不同的片段，常會退到用頭尾錨點的「近似對位」。

## 設計取捨

| 決定 | 理由與代價 |
|---|---|
| 保留 BM25 基線，再加向量與 RRF | 專有詞可由關鍵字命中，語意檢索補同義表達；混合增益需評估，不能只靠採用向量庫證明 |
| RRF 各取前 20，常數 60；預設回傳 5 | 不直接相加兩種量尺不同的分數；目前是固定策略，尚未完成跨領域調參驗證 |
| 檔案與 pg 兩種儲存 | 最小檢索不必先裝 DB；pg 提供結構化儲存與向量查詢，BM25／融合仍在 Python |
| 頁內固定視窗 | 簡單且能回查單一 PDF 頁；可能截斷條文／表格，不是版面或圖表理解 |
| HTTP 服務用 FastAPI，依賴放在 `serve` extra | 路由、輸入驗證與 OpenAPI 由 Pydantic model 產生，前端型別可自動產生；代價是多裝 fastapi／uvicorn，核心示範仍只需 numpy 與 pypdf |
| `/v1` 串流不送草稿，草稿只走 `/api/chat` | OpenAI 串流無法撤回已送出的文字；在 `/v1` 先串草稿，AnythingLLM 會同時顯示草稿與最終版。代價是 AnythingLLM 看不到逐字輸出 |
| 使用 AnythingLLM 作介面 | 重用現成聊天 UI，專注 RAG 管線；其內建 LanceDB 與本專案 pgvector 分離，工作區不需上傳文件 |
| 本機模型、可關外搜 | 可控制資料流與推論環境；需模型快取及足夠硬體，開啟外搜仍會送出搜尋詞 |
| 依據不足／引用錯誤時明確回報 | 降低無依據回答被當成可靠來源的機會；引用 ID、字詞核對與模型逐句核對都不等於事實查核；模型核對每題多一次呼叫 |

## 程式導覽

| 模組 | 職責 |
|---|---|
| [guide.py](../src/ipas_hub/guide.py)、[knowledge.py](../src/ipas_hub/knowledge.py) | 解析、勘誤、切塊、索引、BM25／向量／融合 |
| [pgstore.py](../src/ipas_hub/pgstore.py) | 資料庫載入、完整性驗證與向量查詢 |
| [rag.py](../src/ipas_hub/rag.py)、[prompts](../src/ipas_hub/prompts) | 證據、共用生成契約、引用檢查與輸出 |
| [profile.py](../src/ipas_hub/profile.py) | 把助理角色與領域規則（profile）填入共用契約；範例見 [examples/ipas/profile.json](../examples/ipas/profile.json) |
| [fetch.py](../src/ipas_hub/fetch.py) | 依來源設定的 https 網址下載文件並核對 SHA-256 |
| [demo.py](../src/ipas_hub/demo.py) | 以 iPAS 自寫筆記與替身模型離線重播六種情境 |
| [devllm.py](../src/ipas_hub/devllm.py) | 開發與驗收用的本機替身 LLM（OpenAI 相容、只綁 127.0.0.1、照腳本串流；可觸發修正與失敗） |
| [llm.py](../src/ipas_hub/llm.py)、[websearch.py](../src/ipas_hub/websearch.py) | 模型 API 與外部搜尋 |
| [cli.py](../src/ipas_hub/cli.py) | 命令列、分庫路由、匯出 OpenAPI schema（`cli openapi`） |
| [server.py](../src/ipas_hub/server.py)、[openai_compat.py](../src/ipas_hub/openai_compat.py) | FastAPI 服務：OpenAI 相容端點、觀測 API、串流聊天與 PDF 服務；OpenAI 格式與失敗訊息只用標準函式庫，示範也會用到 |
| [tests](../tests) | 合成單元測試、HTTP 路由及可選真實 pg 整合測試 |

## 延伸邊界

替換文字 PDF 只需來源 JSON（`parser: pdf`）與 profile，不需改程式或資料表，步驟見 [換成自己的資料](custom-data.md)。新格式需要 parser；新的外搜提供者需遵守 [WebSearch](../src/ipas_hub/websearch.py) 的回傳契約。改嵌入模型需重建索引，共用路由目前要求模型名稱、revision 與維度一致。

共用契約與 profile 分離後，非 iPAS 領域的回答品質仍需用該領域的題目驗證。端點只處理最後一則使用者問題。`/v1` 串流仍在生成與檢查完成後才送出完整回答；`/api/chat` 的草稿未經引用檢查，以 `final` 事件為準，用戶端中途斷線時背景的模型呼叫仍會跑完。網頁介面目前要另外用 Vite 啟動；由後端提供靜態檔與 Docker 打包見 [brief](internal/project/brief.md) 的路線。知識庫路由不是使用者授權；目前僅供本機使用，無多人權限或負載驗收。詳細歷史設計保存在 [內部紀錄](internal/README.md)。
