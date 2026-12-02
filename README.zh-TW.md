# iPAS Learning Hub — 引用可回查 PDF 原頁的本機 RAG

[English](README.md) | 繁體中文

一套在本機執行的 RAG 管線，從 PDF 檢索證據，核對模型引用的片段 ID，並讓 PDF 引用連回原頁。repo 附帶 **iPAS AI 應用規劃師**教材範例。要使用自己的文字型 PDF，可調整來源設定與領域 profile。

**重點**

- **引用由程式核對**：引用 ID 不在本次檢索結果內就退回修正，仍錯就拒答；逐句支持度另由本機模型核對並標 ⚠。
- **用數據選檢索方法**：631 題開發期間未用過的官方試題上，BM25＋向量的 RRF 混合檢索答對率 86.2%，比 BM25 高 5.07 個百分點（95% CI +2.54～+7.61）。
- **資料可追溯**：PDF SHA-256、勘誤、embedding revision 都記入索引；索引 ID 是內容雜湊，被改過就拒絕載入。
- **全端可觀測**：FastAPI＋React 工作台可並排比較三種檢索、逐句查看引用證據並跳到 PDF 原頁；CI 含 Playwright（Chromium／Firefox）。

> [docs/EVIDENCE.md](docs/EVIDENCE.md) 將專案主張對應到程式和測試。

## 實際畫面

![在 AnythingLLM 提問，回答逐句標示教材引用，點引用開啟 PDF 對應頁](docs/assets/demo.gif)

本機 vLLM（Qwen3-VL-8B）＋五科 iPAS 索引＋iPAS profile，在 AnythingLLM 提問「請問差分隱私跟同態加密的差異」：回答逐句標示 [教材N]，點引用直接開到官方學習指引的 PDF 第 172 頁。等待生成的片段已快轉 4 倍，實際生成約需 16 秒。畫面中的教材頁面只用來示範引用跳頁，教材本身不在 repo 內。

自製的 React 工作台（[網頁介面](#網頁介面rag-可觀測性)）：

![評估總覽頁：混合檢索相對 BM25 高 5.07 個百分點（95% 成對信賴區間 +2.54 ~ +7.61）；森林圖比較向量與混合相對 BM25 的差異，表格列出改善與退步題數，長條圖顯示 631 題的選項答對率：BM25 81.1%、向量 84.2%、混合 86.2%](docs/assets/web-evaluation-631.png)

評估總覽讀取 `examples/ipas/eval/` 中真實的 631 題結果（見[評估與限制](#評估與限制)）。

| 檢索除錯：BM25／向量／RRF 三欄比較，標出另一分支的候選池名次 | 聊天：引用錯置的句子標 ⚠，證據檢查器並列字詞核對與模型核對 |
|---|---|
| ![檢索除錯頁的對照表：每列一個片段（文件、頁碼、內容預覽），並排 BM25、向量與 RRF 融合的名次，分數各自標示量尺](docs/assets/web-retrieval-debug.png) | ![聊天頁：執行、依據與引用核對分開顯示，字詞核對與模型核對結論相反的句子以琥珀色標示，右側證據檢查器顯示來源與兩種核對](docs/assets/web-chat.png) |

下方兩張截圖使用 e2e 測試的合成索引與照腳本回覆的替身模型（`web/e2e/fixture_server.py`），只展示介面行為，不代表回答品質。

## 為什麼做這個

拿 LLM 查教材時，以下問題會反覆出現：

| 常見問題 | 這個專案的做法 |
|---|---|
| 模型引用了不存在的來源 | 引用 ID 必須屬於本次實際檢索到的片段；退回修正一次，仍錯就拒絕顯示為有依據的回答 |
| 有附引用，內容卻對不上 | 回答後再請本機模型逐句核對引用片段是否直接寫出該句，沒有就標 ⚠（合成的錯誤引用抓出 67%，字詞核對 54%）；另保留數字與術語的字詞核對。兩者都明寫是核對，不是事實查核 |
| 證據很弱時，模型仍可能作答 | 證據清單為空時直接回報依據不足。向量分支仍可能取回相關性弱的候選。有依據的回答若包含未引用句，會保留該句並提示警告。見[拒答試跑](docs/evaluation.md#凍結測試集的回答層試跑2026-11-19)。 |
| 教材改版或勘誤後，不知道答案依據哪一版 | 記錄 PDF 的 SHA-256、勘誤、embedding revision；索引 ID 是內容雜湊，被改過就拒絕載入 |
| 換一個領域就要改 prompt 和程式 | 共用的證據規則固定，助理角色與領域規則放在 profile 設定檔 |
| 「用了向量資料庫應該比較準」 | 保留 BM25 基線，以 RRF 融合向量結果。631 題中混合比 BM25 高 5.07 個百分點，信賴區間不含 0；純向量相對 BM25 的區間含 0。見[評估與限制](#評估與限制)。 |

## 快速開始

使用 Python 3.11+ 和 [uv](https://docs.astral.sh/uv/) 安裝鎖定版本的依賴，首次安裝可能需要下載。安裝後，示範可在 CPU 上離線執行，使用內附筆記與腳本化模型。

```sh
uv sync --locked
uv run --no-sync python -m ipas_hub.demo
```

示範只需要 numpy 與 pypdf。要啟動 HTTP 服務（`cli serve`），需要再裝 `serve` extra：`uv sync --locked --extra serve`。

示範使用作者自寫的 iPAS 主題筆記（不是官方教材）、iPAS 的 profile，以及「照腳本回覆的替身模型」；其餘都是正式程式：索引完整性檢查、BM25 檢索、引用檢查與修正、字詞核對、輸出格式。以下是選擇題情境的實際輸出：

```text
━━ grounded-answer ━━ 選擇題逐項說明並引用檢索到的頁面，最後給出答案
問題：下列何者屬於監督式學習的常見任務？(A) 分群 (B) 降維 (C) 分類 (D) 關聯規則探勘
檢索（BM25，前 3）：
  #1 notes:1-1:0　監督式學習：訓練資料附有標籤（正確答案），模型學習從…
  #2 notes:3-1:0　過擬合：模型在訓練資料上表現很好，在新資料上表現變差…
模型呼叫：1 次（腳本化替身）

狀態：有依據（只用教材）

(A) 分群是非監督式學習的常見任務。 [教材1]
(B) 降維也是非監督式學習的常見任務。 [教材1]
(C) 分類使用附有標籤的資料，屬於監督式學習。 [教材1]
(D) 關聯規則探勘不需要標籤，片段未提及，此為推論。
  ⚠ 此句沒有引用，未經核對
答案：C

依據：
- [教材1] 教材 iPAS 主題自寫筆記（示範用） 1-1
```

| 情境 | 發生什麼事 | 結果 |
|---|---|---|
| `grounded-answer` | 選擇題引用實際檢索到的頁面，未引用的推論會標警告 | 有依據，最後給出「答案：C」 |
| `repaired-citation` | 第一次引用不存在的片段 | 退回修正一次後通過，並記錄修正次數 |
| `fabricated-citation` | 修正後仍捏造引用 | 拒絕顯示為有依據的回答 |
| `mis-cited-sentence` | 引用存在，但句中術語不在片段裡 | 保留回答，句子標 ⚠ |
| `out-of-scope` | 筆記裡沒有相關內容 | 不呼叫模型，回報依據不足 |
| `tampered-index` | 索引片段被改過 | 雜湊不符，拒絕載入 |

示範會列出六種情境，包括引用修正、拒答與索引竄改。要用自己的 PDF 試 BM25，直接看[換成自己的資料](docs/custom-data.md)。要用 iPAS 教材啟動混合檢索和本機聊天，從 [Windows 完整安裝](docs/setup.md) 開始。

## 架構

```mermaid
flowchart LR
    PDF[PDF + 來源設定] --> Index[解析 / 切塊 / 版本化索引]
    Index --> Search[BM25 + 向量 + RRF]
    CLI[CLI] --> Route[知識庫路由]
    AnythingLLM -->|/v1| Route
    UI[React 工作台] -->|/api/chat| Route
    UI -->|/api/kb 與 /files| Evidence[文件、檢索與 PDF 證據]
    Index --> Evidence
    Eval[版控評估彙總] --> UI
    Route --> Search
    Profile[領域 profile] --> LLM
    Search --> LLM[本機 vLLM]
    Web[可選維基百科] --> LLM
    LLM --> Answer[引用檢查 + 回答 + PDF 連結]
```

檔案索引可以單獨使用，也可以載入 PostgreSQL＋pgvector。資料庫負責向量距離查詢，BM25 與融合在 Python 執行。FastAPI 提供給 AnythingLLM 等客戶端的 OpenAI 相容 `/v1`、唯讀的 `/api/kb` 知識庫端點，以及正式聊天串流 `/api/chat`。React 前端從 [web/openapi.json](web/openapi.json) 產生 API 型別。Docker Compose 的 `--profile serve` 可一起啟動資料庫、vLLM 與 RAG 端點。[操作手冊](docs/setup.md) · [架構文件](docs/architecture.md)

### 網頁介面（RAG 可觀測性）

Vite＋React＋TypeScript 工作台提供下列入口。

| 畫面 | 可以完成的操作 |
| --- | --- |
| 評估總覽 `#/overview`、實驗比較 `#/eval` | 比較三種方法的選項答對率、相對 BM25 的成對信賴區間、結果分布與延遲。預設為 631 題，先前的 248 題與 243 題保留為歷史版本可切換。各版均來自 `examples/ipas/eval/` 的版控彙總。研究儀表板位於 `#/eval/research`。 |
| 文件管理 `#/` 與證據工作區 | 用文件名稱或 ID 搜尋，查看版本及索引設定，再依實體頁序或片段 ID 開啟。PDF 與解析文字並列，呈現片段重疊與完全、近似或無法對位。返回時恢復原選頁，或恢復搜尋、捲動與焦點。 |
| 檢索除錯 `#/kb/<kb>/search` | 對照 BM25、向量與 RRF 的排名，開啟來源頁和片段。 |
| RAG 聊天 `#/chat` | 查看串流草稿和核對後的最終回答。檢查器提供引用判定、檢索結果及瀏覽器量到的事件時間。可從引用進入證據工作區再回到原操作位置，也能重送中斷的問題。停止顯示會關閉瀏覽器連線，後端可能仍在生成。 |

先啟動 serve（預設 `127.0.0.1:8100`），再啟動 Vite 並開啟 [本機評估總覽](http://127.0.0.1:5173/#/overview)。

```sh
cd web
npm ci
npm run dev   # http://127.0.0.1:5173，/api 與 /files 轉給 serve
```

沒有 GPU 也能操作聊天頁：`python -m ipas_hub.devllm --port 8009` 會啟動一個只綁 127.0.0.1 的替身 LLM，照腳本串流合成回答，並可用 `--mode retry|fail` 觸發修正與失敗；serve 啟動時設 `LLM_BASE_URL=http://127.0.0.1:8009/v1`。替身的回答是固定的合成句子，不代表回答品質。

API 型別由 `npm run gen:api` 從 [web/openapi.json](web/openapi.json) 產生。由後端提供建置後的靜態檔、以 Docker 打包前端目前未做，是否列入範圍尚未決定。

**本專案開發的部分（由 AI 協助開發）**：文件解析與勘誤、版本化索引、檢索融合、引用檢查、領域 profile、OpenAI 相容端點與知識庫路由，以及 2026-11-25 起的全端化工作：FastAPI 後端、觀測 API、串流聊天端點，與網頁前端（Vite＋React：文件總覽、PDF／片段並排、聊天頁與引用面板、檢索除錯、評估儀表板）。聊天 UI（AnythingLLM）、模型服務（vLLM）、嵌入模型（BGE-M3）與生成模型（Qwen3）都是第三方成果。

從[技術文件導覽](docs/README.md)可找到實作細節、切塊與 embedding 實驗、回答評估，以及 AI 協作案例。

## 範例與自己的資料

| 想做什麼 | 需要 | 文件 |
|---|---|---|
| 看 iPAS 範例由哪些檔案組成、怎麼跑 | — | [examples/ipas](examples/ipas/README.md) |
| 架設五科 iPAS＋混合檢索＋聊天 UI | NVIDIA GPU、Docker | [Windows 完整安裝](docs/setup.md)；環境變數見 [.env.example](.env.example) |
| 換成自己的 PDF 與領域設定 | 檢索只需 CPU | [換成自己的資料](docs/custom-data.md) |

換資料要改的只有三樣：**來源設定**（路徑、版本、SHA-256、可選的下載網址）、**profile**（助理角色、文件名稱、領域規則），以及可選的**路由**（聊天介面的 model 名稱對應哪個庫）。

作者的實際配置：Ryzen 7 9800X3D、32 GiB RAM、RTX 5070 Ti 16 GB、Windows 11＋Docker Desktop；嵌入模型 BAAI/bge-m3 在 CPU 執行，生成模型 Qwen3-VL-8B-Instruct-FP8 在 vLLM／GPU 執行。這**不是**最低需求，詳見 [執行環境](docs/environment.md)。

## 教材、模型與外部內容

| 素材 | repo 內有什麼 | 如何取得 |
|---|---|---|
| iPAS 學習指引 | 只有官方網址與 SHA-256 | `cli fetch` 從官方下載並核對雜湊；PDF、切塊原文與索引都不進版控 |
| 範例筆記 | 作者自寫的全文 | 隨 repo 提供，與程式同採 MIT |
| 嵌入與生成模型 | 只有模型名稱與固定 revision | 使用者自行從 Hugging Face 下載，repo 不附權重 |
| 維基百科補充 | 無 | 執行時查詢；引用標示 CC BY-SA 4.0、條目版本連結，並註明經模型改寫 |

各項授權與查核來源見 [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md)。

## 評估與限制

以官方答案自動比對 13 份試卷共 631 題 iPAS 試題（本機 Qwen3-VL-8B，單次執行）。題庫共 14 份 700 題，開發期間用過的 69 題（含一整份試卷）已排除。

| 檢索方法 | 答對率 | 相對 BM25（成對 bootstrap 95% CI） |
|---|---|---|
| BM25 | 81.1% | — |
| 向量 | 84.2% | 區間含 0 |
| 混合（預設） | **86.2%** | +5.07 pp（+2.54 ~ +7.61） |

混合的提升主要來自減少拒答，而不是減少答錯：「依據不足」從 BM25 的 98 題降到 60 題，答錯則從 14 題增加到 22 題；答對率把拒答算作沒答對。只看這次新加入的 388 題，混合仍比 BM25 高 4.12 個百分點（+1.03 ~ +6.96）；中級 293 題的區間下限為 0，證據較弱。混合檢索 p50 約 210 ms（BM25 18 ms），整題生成 p50 約 7 秒。先前從混合答對題隨機抽 20 題人工判讀：理由全部正確，引用完全支持 18 題、部分支持 2 題。題目如何切分、先前的 248／243 題結果、拒答明細與重跑方式見 [評估](docs/evaluation.md#擴充保留題評估631-題2026-12-02現行主數字)。

**目前限制**

- 支援可擷取文字的 PDF；聊天為單輪，沒有多人權限控制。
- AnythingLLM 用的 `/v1` 在引用核對完成後才送出整段文字；逐段草稿只在 `/api/chat`，以最後的 `final` 事件為準。
- 網頁介面要另外用 `npm run dev` 啟動，尚未由後端提供；「停止顯示」不會中止後端的模型呼叫。
- 人工判讀樣本小且由作者本人進行；自有文件的回答品質與乾淨新機的完整安裝仍待驗證。

## 設計原則

- **引用可追溯**：每個 PDF 引用可回查文件版本與頁面。
- **證據清單為空**：生成前直接回報依據不足。
- **檢查要由程式執行**：引用合法性由程式驗證，不靠 prompt 裡的一句「請務必引用」。
- **領域是設定，不是程式**：證據規則所有領域共用，領域差異只放在 profile。
- **先有基線再談改進**：BM25 是對照組；混合檢索要用資料證明值得多花的延遲。
- **誠實標示檢查的範圍**：字詞核對就寫字詞核對，不包裝成事實查核。
- **不再散布別人的內容**：教材只記網址與雜湊，模型不附權重，外部內容標示授權。

## 專案結構

```text
src/ipas_hub/       通用管線：檢索、RAG、profile、fetch、CLI、聊天與觀測 API 服務、離線示範
web/                網頁介面（Vite＋React＋TypeScript）與 OpenAPI schema（openapi.json）
examples/ipas/      iPAS 範例：來源設定、profile、自寫示範筆記、評估題組設定
config/             聊天端點的知識庫路由
tests/              合成資料單元測試、HTTP 路由測試、可選 pgvector 整合測試
docs/               架構、環境、安裝、換資料、評估、證據對照與目前狀態
docs/internal/      目前進度、範圍與 ADR（維護用；完整開發歷程在 git 歷史）
```

## 驗證與資料安全

- `uv run pytest` 執行全部測試；需要資料庫的測試在沒有 `PG_TEST_DSN` 時會略過。
- GitHub Actions 在每個 PR 執行：`ruff check` 與 `ruff format --check`、pgvector 整合測試、離線示範（含只裝 numpy／pypdf 的環境）、OpenAPI schema 與程式一致、前端（型別一致、型別檢查、ESLint、Vitest、建置）、Playwright 端對端測試（Chromium、Firefox；合成 serve＋照腳本回覆的替身模型，含鍵盤操作與 WCAG 文字／非文字對比）、確認 `data/` 未被追蹤、容器內測試、建立執行映像與啟動檢查。
- 測試只使用合成資料與替身模型，證明的是流程行為，不是回答品質。
- 哪些資料不得進版控、執行時資料會流向哪裡，見 [SECURITY.md](SECURITY.md)。

## 授權

本 repo 的程式與作者自寫內容（包含範例筆記與文件）採 [MIT](LICENSE)。MIT 不涵蓋第三方內容：教材、模型、維基內容各依其權利條件，見上方「教材、模型與外部內容」與 [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md)。

這是獨立學習專案，不代表 iPAS 主辦單位或任何第三方工具的官方立場。
