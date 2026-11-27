<!--
title: Phase 2 網頁功能獨立審查（檢索除錯、評估儀表板、聊天串流）
status: draft
updated: 2026-11-25
owner: AI 審查（Claude Code）；結論待使用者決定
tags: [review, validation]
related: [../progress.md, ../decisions/ADR-001-fastapi-and-vite-react.md, ../../../architecture.md, ../../../evaluation.md]
-->

# Phase 2 網頁功能獨立審查（2026-11-25）

> **這是 AI 審查，不等於獨立真人批准。** 審查者是 Claude Code（Opus 5.5），被審程式由另一個 AI 工具（Codex）開發。本報告只提出發現與建議修法；這一輪沒有修改任何程式、測試或設定。

## 1．審查範圍與環境

| 項目 | 內容 |
|---|---|
| 被審 branch | `feat/web-retrieval-eval`（`866b926`），以及同屬聊天頁的 `feat/web-chat`（`5ae8480`） |
| 實際比較範圍 | 兩個 branch 都已合併進 `main`，所以 `git diff main...feat/web-retrieval-eval` 為空。改審 `b8a1ec0..2413b2e`：PR #43 聊天頁、PR #44 檢索除錯與儀表板、PR #45 工作台。後端的 `/api/kb/.../search` 與 `/api/chat` 在 PR #41 加入（範圍外），檢查 A、C 時一併回頭讀了 |
| 被測版本 | `main` = `2413b2eb3ea24fee762cde7e1bcd092f07f36208`，工作樹乾淨 |
| 環境 | Windows 11、Python 3.14.7（uv `.venv`）、Node v25.8.2、Chrome（無介面）＋DevTools Protocol 腳本；Claude in Chrome 擴充沒有連上，所以改用無介面 Chrome |
| 不碰的服務 | 使用者正在執行的 serve `127.0.0.1:8100`、Vite `127.0.0.1:5173` 與 vLLM 容器都保持原狀。審查另外在 8110／8111（合成資料 serve）、8019／8029（腳本化替身模型）、5183／5184（Vite）啟動，結束時已全部關閉 |
| 審查用腳本 | 放在 session scratchpad（不進版控，重開機可能被清掉）。重算評估的腳本全文附在附錄 A，其他腳本的做法寫在各節的重現步驟 |

### 實際執行的指令與結果

| 指令 | 結果 |
|---|---|
| `uv run --no-sync ruff check .` | All checks passed |
| `uv run --no-sync ruff format --check .` | 33 files already formatted |
| `uv run --no-sync python -m ipas_hub.cli openapi --check` | 與程式一致（exit 0） |
| `uv run --no-sync pytest -q` | **178 passed、8 skipped、54 errors**。全部錯誤都是 `PermissionError: ...\Temp\pytest-of-jenny`，原因是審查沙箱不能寫系統暫存資料夾，與專案無關 |
| `uv run --no-sync pytest -q -p no:cacheprovider --basetemp <scratchpad>/pt` | **232 passed、8 skipped**（8 項是需要 `PG_TEST_DSN` 的 pg 測試） |
| `uv run --no-sync python -m ipas_hub.demo` | exit 0，六種情境的輸出都和 README 一致 |
| `npm run typecheck`（web） | exit 0 |
| `npx vitest run`（web） | 4 個檔案、28 tests passed |
| `npx openapi-typescript openapi.json -o <tmp>` 後與 `src/api/schema.d.ts` 比較 | 完全相同 |
| `npm run build`（web） | 建置成功，有 >500 kB chunk 的既有提示 |
| 前端 lint | **不存在**：`web/package.json` 沒有 lint 腳本 |
| Playwright | **不存在**：repo 沒有 Playwright 設定或測試，CI 也沒有 |

## 2．發現清單（依嚴重度）

### 嚴重

#### S1．檢索除錯頁的「僅 BM25／僅 向量」只看前 k 名；兩個分支都有貢獻的 RRF 結果被標成「僅 向量」

- **位置**：[align.ts:28-40](../../../../web/src/lib/align.ts#L28-L40)（`onlyIn` 只看兩欄前 k 名），[SearchPage.tsx:69](../../../../web/src/pages/SearchPage.tsx#L69)（標籤文字是「僅 BM25」「僅 向量」，沒有寫出「前 k 名」）。
- **證據**：用合成索引（68 個片段、正式 `chunk_pages` 切塊、有向量）在檢索除錯頁查「差分隱私 雜訊 模型」，k=5。
  - RRF 欄第 1 名 `syn:19-1:2` 的標籤是「BM25 >5、向量 #5、**僅 向量**」，向量欄第 5 名也標「僅 向量」。
  - 同一個 query 用 k=20 查 API：這個片段在 **BM25 排第 8、向量排第 5**。RRF 分數 0.0301 是兩個分支的加總，只靠向量第 5 名的話是 1/65=0.0154。
  - 畫面把它的融合來源說成單一分支，正好會誤導這一頁要回答的問題：「RRF 為什麼把它排第一」。
  - RRF 第 2～5 名只顯示「BM25 >5、向量 >5」，使用者無從得知它們在前 20 名中的實際名次。
  - 截圖：`scratchpad/shots/search-page.png`（臨時檔）。
- **影響範圍**：progress 的第 4 階段實測寫了「BM25 第 3 名 `subject2:3-47:1` 只在 BM25 出現」。那段描述用的是同一套前 k 名語意，沒有真實索引無法重查是否只在 BM25（標為未驗證）。
- **重現**：
  1. 啟動含向量的合成索引 serve 與 Vite。
  2. 開 `#/kb/<kb>/search?q=<問題>&k=5`，找 RRF 欄標「僅 X」的列。
  3. 用同一個問題、`k=20` 呼叫 `POST /api/kb/<kb>/search`，查該片段在另一個分支的名次。
- **建議修法（只寫建議）**：
  - 由後端在 `search_branches` 用 `_fuse` 同一份前 20 名清單，回傳每個片段在兩個分支的名次（例如 `bm25_rank`、`vector_rank`，不在前 20 名就是 null）。
  - 前端「僅 X」改用前 20 名判定，標籤寫成例如「BM25 #8（計入 RRF）」。
  - 如果保留前 k 名的語意，標籤改成「僅在 BM25 前 k 名」。
  - 加一個 >20 個片段的 pytest，以及前端案例「兩邊都在前 20、只有一邊在前 k」。

### 重要

#### I1．串流途中後端程序終止，前端會無限停在「生成中（草稿）」

- **位置**：[api/chat.ts:39-57](../../../../web/src/api/chat.ts#L39-L57)（讀串流沒有逾時）。後端每 15 秒送一次 `: keepalive`（ADR-001），但前端沒有用它來偵測斷線。
- **證據**：
  - 經 Vite proxy（目前唯一的使用方式）送出慢速替身模型的問題，出現草稿「這是」後，用 `taskkill /F` 結束 serve 程序。
  - Vite log 記錄了 `http proxy error: /api/chat  Error: read ECONNRESET`，但瀏覽器端的回應沒有被結束。
  - 之後 60 秒內每秒取樣一次，狀態一直是「生成中（草稿）」，按鈕一直是「停止顯示」，沒有出現「重送此問題」。半截草稿留在畫面上。草稿仍有「未經引用檢查的草稿」標示，所以不會被誤認成有依據的回答，但畫面卡在載入中。
  - 對照：之前的 [真實驗收](2026-11-25-rag-phase-2-live.md) 是由轉送器乾淨地關閉瀏覽器連線，前端在那種情況下能正確轉成失敗，我用 `drop` 情境（上游模型中途斷線）也確認轉成「失敗」。所以缺口只在「proxy 不關閉瀏覽器連線」這種斷法。
- **重現**：
  1. 啟動 serve＋Vite（proxy）。
  2. 送出一個生成很慢的問題。
  3. 出現草稿後結束 serve 程序。
  4. 觀察聊天頁 60 秒。
- **建議修法**：
  - 前端加閒置計時：超過兩個心跳週期（例如 35 秒）沒有收到任何位元組，就 abort 並呼叫 `failTurn`，訊息為「連線中斷，可重送」。
  - 另外在 Vite proxy 的 `configure` 監聽 proxy error，主動結束 client response。
  - 補一個 `streamChat` 的單元測試：串流不關閉、也不再送資料。

#### I2．檢索除錯頁沒有顯示 embedding revision；index_id 不是取自搜尋回應

- **位置**：[SearchPage.tsx:105-108](../../../../web/src/pages/SearchPage.tsx#L105-L108)；`SearchBranches` schema（[server.py:163-173](../../../../src/ipas_hub/server.py#L163-L173)）不含 embedding。
- **證據**：
  - 合成索引的 embedding revision 是 `rev-abc123`，頁面文字不含這個字串（`showsRevision: false`）。
  - 畫面上的 index_id 只顯示前 12 碼，而且取自 `/api/kb` 清單。`/api/kb` 還沒載入或失敗時，頁面就完全沒有版本資訊。搜尋回應本身已經有 `index_id`，卻沒有用。
- **建議修法**：在 `SearchBranches` 加 `embedding: {name, revision}`，或改顯示 `/api/kb` 已提供的 `embedding.revision`。index_id 改用 `result.data.index_id`，並提供完整值（例如 title）。

#### I3．測試缺口：破壞測試有 4 項全綠；沒有元件測試、前端 lint 或 Playwright

在臨時 git worktree 逐一植入缺陷，跑完整 pytest（植入後端缺陷時）或 Vitest（植入前端缺陷時），結束後還原並移除 worktree。主工作樹 `git status` 乾淨。

| 植入的缺陷 | 結果 |
|---|---|
| RRF 常數 60→61（`knowledge.py`） | ✅ 抓到：`test_search_returns_three_branches_matching_search` |
| RRF rank 從 0 起算 | ✅ 抓到：同上 |
| **RRF 各取前 10（不是前 20）** | ❌ **232 passed**：測試的合成索引只有個位數片段，碰不到截斷 |
| BM25 保留 0 分候選（額外加測） | ✅ 抓到：`test_demo.py::test_each_scenario_reaches_its_documented_outcome` |
| 引用 ID 檢查放行不存在的 ID（`rag._check_output`） | ✅ 抓到：`test_cli_chat_stream_drafts_then_checks_and_final_text_matches_v1` |
| 除錯 API 的 fused 順序反轉（`search_branches`） | ✅ 抓到：`test_search_returns_three_branches_matching_search` |
| 前端狀態機：`draft` 事件直接標 final | ✅ 抓到：`chat.test.ts` 2 項 |
| **聊天頁：草稿改用「有依據」樣式呈現**（`ChatPage.tsx`） | ❌ **28 passed** |
| **聊天頁：final 不取代草稿（兩者並存）** | ❌ **28 passed** |
| **前端檢索欄：fused 顯示順序反轉**（`align.ts`） | ❌ **28 passed** |
| 前端「僅 BM25」判斷改壞 | ✅ 抓到：`eval.test.ts` align |
| 儀表板百分點改成一位小數 | ✅ 抓到：`eval.test.ts` heldout |

最關鍵的「未核對內容不能顯示成有依據」這項保證，目前在元件層沒有任何自動測試。前端沒有 lint、沒有 Playwright，瀏覽器驗證都是一次性的手動或 CDP 腳本，沒有進 CI。

**建議修法**：
- 加 >20 個片段的 RRF 截斷測試。
- 用 React Testing Library（或同類工具）測 `TurnView`：草稿期間沒有 `.status`、`final` 之後沒有 `.draft`、error 時不顯示草稿、fused 欄順序等於 API。
- 選擇性加入 Playwright，以合成 serve＋替身模型跑六種情境。

#### I4．文件說誤引句「標 ⚠」，聊天頁實際只顯示「引用核對有疑慮」，沒有 ⚠

- **位置**：[ChatPage.tsx:67-82](../../../../web/src/pages/ChatPage.tsx#L67-L82)。README 的情境表寫 `mis-cited-sentence`「保留回答，句子標 ⚠」；demo 的 CLI 輸出也有 ⚠。
- **證據**：
  - `mis-cited-sentence` 情境的最終畫面是「RAG 透過 fine-tuning…[教材1] 引用核對有疑慮」：有左邊框與警示色，但沒有 ⚠，也沒有在句旁寫出原因（缺漏的術語 fine-tuning）。原因要點開引用面板才看得到。
  - 同一頁「此句沒有引用」的警告有 ⚠，標法不一致。
  - 依程式碼，模型核對結果 `unverified`（未完成核對）也會落在「引用核對有疑慮」，和「核對後發現有問題」無法區分（這點只讀了程式，沒有實際觸發）。
- **建議修法**：flagged 句加上 ⚠，並在句旁顯示簡短原因。`unverified` 另外標「未完成核對」。

### 次要

1. **evaluation.md 與 README／儀表板的小數位數不同**：[evaluation.md:196,198,201](../../../evaluation.md) 仍寫 +5.3（+1.7～+9.0）、+5.6（+2.4～+9.7）。README 與儀表板是 +5.35（+1.65～+9.05）、+5.65（+2.42～+9.68）。數值同源，只是捨入不同，但讀者可能以為兩邊不一致。建議 evaluation.md 的摘要表也改成兩位小數，或註明捨入方式。
2. **儀表板有些內容寫死在程式裡**：
   - 寫死的內容：「225 題沿用、18 題修正切題、5 題新增切出」與「54cb88d（23 題補跑）」（[evalData.ts:105-110](../../../../web/src/lib/evalData.ts#L105-L110)）、「k=5 · temperature 0 · 外搜關閉」（[EvaluationWorkspace.tsx:17](../../../../web/src/pages/EvaluationWorkspace.tsx#L17)），以及圖表刻度（檢索 320／450 ms、生成 12 s、答對率 80–90%）。
   - 現值都對：225／18／5 已用 `combined.json` 的 `before_after` 重算，`54cb88d` 與補跑的 `meta.json` 一致，其他設定與 evaluation.md 一致。
   - 但資料一更新，這些值不會跟著變，可能和資料脫鉤，圖點也可能被裁掉。建議把這些值寫進 summary JSON，刻度改由資料計算。
3. **「>k」無法區分兩種情況**：「名次在 k 之後」和「BM25 分數為 0、根本不在 BM25」都顯示「BM25 >k」。
4. **上游串流中途斷線的錯誤原因不準**：`drop` 情境顯示「模型回覆不是有效 JSON」，實際原因是連線中斷（`llm.chat_json_stream`，範圍外的既有程式）。
5. **聊天頁直接顯示內部列舉值**：「有依據（textbook_only）」「依據不足（none）」。修正次數只在「執行」分頁看得到，回答區沒有標示。
6. **視覺一致性**：
   - 方法顏色（BM25／向量／混合）只限定在 `.evaluation-workspace`（[evaluation.css:7-9](../../../../web/src/pages/evaluation.css#L7-L9)）。檢索除錯頁三欄沒有方法色，「僅 X」標籤一律用 `--accent`。
   - 「依據不足」在聊天頁用 `--warn #9a3412`，在儀表板用 `--insufficient #a66814`。
   - 「有依據」沒有狀態色。
   - ⚠ 的用法見 I4。
   - PDF／解析文字的標亮和檢索除錯頁的選取列都用 `--sel`，這部分一致。
7. **只是在重複實作細節的測試**（D3）：
   - `eval.test.ts` 的 align 測試用手寫的前 k 名輸入，把目前的前 k 名語意（S1）當成正確答案寫死，修 S1 時必須一起改。
   - 「loads the other committed evaluation files」只檢查筆數與陣列長度（20 cells、`[2,1,1]`），驗證不到內容是否正確。
   - heldout 測試自己寫了一份捨入函式（`pct`），沒有測畫面真正使用的 `formatPct`。
   - `test_devllm.py` 測的是替身模型本身，屬於工具測試，不能算產品行為的證據。

## 3．確認沒問題的項目

| 項目 | 怎麼確認 |
|---|---|
| A1 除錯 API 與正式檢索走同一條路徑，沒有另外重算 RRF | 讀碼：`search_branches` 與 `search` 共用 `_keyword_ranking`／`_vector_ranking`／`_fuse`，前端只對齊 API 回傳的名次（`align.ts`），沒有自己算 RRF。實測：合成 240 片段＋隨機向量，6 個 query × k∈{1,5,8,20} × 三個分支，API 與 `KnowledgeBase.search` 的 chunk_id 順序 **0 項不符** |
| A2 RRF 前 20、常數 60、rank 從 1 起算；BM25 只留分數 >0；向量總是有回傳 | 用獨立寫的 RRF（不呼叫 `_fuse`）重算，順序與分數（差 <1e-12）**0 項不符**。BM25 沒有 ≤0 分的列。查「完全不相干的字」時 BM25 0 筆、向量 5 筆、fused 5 筆 |
| A1 前端三欄等於 API | 瀏覽器：三欄 chunk_id 順序與同一請求的 API 回應完全相同（`same: [true,true,true]`） |
| A4 邊界情況 | 空字串、全空白、k=0、k=21 都回 422；不存在的 kb 回 404，格式為 `{"error":{"message":"找不到知識庫 nope",...}}`；無向量索引回 200、`vector_available=false`、`vector/fused=null`，前端顯示「此索引或服務沒有載入向量，只能比較 BM25」（讀碼）。空 query 在前端無法送出 |
| B1 數字可追溯 | 附錄 A 腳本：來源檔 SHA-256 與彙總記錄相同；從 `rows.jsonl`（243 題）與「225 題＋23 題補跑」（248 題）用 `exam_eval.summarize` 重算全部欄位（含 by_paper、p50／p95、成對 bootstrap），**0 項不符**。凍結測試集 20 個結果檔的 SHA-256 全部相符，用 `complete_cases` 重算各 cell 的較好／較差也一致，基準 21／26。回答層試跑由逐題 rows 重算 26／4／4 組也一致 |
| B1 畫面數字 | 無介面 Chrome 開 `#/overview`（243／248）、`#/eval`、`#/eval/research`。+5.35（+1.65 ～ +9.05）、+5.65（+2.42 ～ +9.68）、81.9／84.0／87.2%、82.3／83.5／87.9%、199/243、212/243、218/248、依據不足 37→22（243）與 37→18（248）、向量 +2.06／+1.21「含 0」、21／26、24／26、67.0%、54.3% 都出現，沒有錯誤區塊 |
| B2 版本不混用 | 預設 248 題，下拉選單寫「修正後補充 248 題／原始 243 題」，並附版本說明。研究頁兩張表各有標題。凍結測試集獨立一區，標「（凍結）」 |
| B3 有樣本數與信賴區間 | 總覽與比較頁都有答對數／題數、成對 95% CI 與「含 0」提示；研究頁有題數、各試卷題數、CI。沒有找到捏造的數字 |
| C1 草稿不會顯示成有依據 | 六個情境、每 100 ms 取樣：草稿和「有依據／依據不足」狀態同時出現的樣本數 **0**。草稿都標「未經引用檢查的草稿」。final 之後草稿消失（`draftLeft: false`） |
| C2 各情境的呈現 | 經正式 `cli.chat_stream`→`rag.answer`→`llm.chat_json_stream`→FastAPI→Vite→瀏覽器，只把模型換成照 demo 腳本回覆的替身：<br>• grounded：有依據，(D) 句標「⚠ 此句沒有引用，未經核對」<br>• repaired：事件 `retry`，最終有依據<br>• fabricated：「⚠ 無法產生有依據的解答」＋原因＋「以上不是解答」，並有重送按鈕<br>• mis-cited：有依據＋句子標示（但沒有 ⚠，見 I4）<br>• out-of-scope：沒有呼叫模型，「依據不足」<br>• tampered-index：索引在載入時就被拒絕，到不了 `/api/chat`（demo 與 pytest 已涵蓋），聊天頁無法呈現，屬於設計上不適用 |
| C3 引用跳轉與標亮範圍 | 合成索引（size 12／stride 8，有重疊）：回答第一句引用第 2 個檢索片段，畫面標 [教材1]＝`syn:16-1:1`，實體頁 16 與 API 相同；[教材2]＝`syn:19-1:2`，頁 19。兩者解析文字標亮的串接文字都等於 API 的 `chunk.text`。檢索除錯頁選取 `syn:1-1:0` 時，範圍 [0,12) 與 API 相同，重疊段 [8,12) 同時標兩個片段 |
| C4 部分情況 | 上游模型中途斷線（`drop`）會轉「失敗」且草稿消失；按「停止顯示」會轉「已停止顯示」並出現重送按鈕；串流沒收到 final 就結束時，`ChatPage` 轉成失敗（讀碼）。卡住的情況見 I1 |
| C5 `/v1` 行為與 main 一致 | 這個範圍內 `src/` 與 `tests/` 只多了 `test_devllm.py`。main 上的 `tests/test_server.py`（與 `b8a1ec0` 版逐位元組相同）加上 FastAPI 改寫前 `37d28b9` 版的 `test_server.py`，在現行程式上 **40 passed** |
| E1 沒有引入被排除的服務 | `compose.yaml` 的映像只有 ipas-hub、vllm、anythingllm、pgvector；`git grep` 只在研究文件的參考連結與 interview.md 的「本專案沒有 Elasticsearch」出現這些名稱。這個範圍沒有改 `package.json`、`pyproject.toml`、`uv.lock` 或 compose |
| E2 資料不進版控 | `git ls-files data` 為 0 筆；repo 內沒有 `.pdf`／`index.json`／`vectors.npy`。新增的彙總只有數字，唯一 ≥12 字的中文連續字串是作者寫的說明「逐題結果與題目留在不進版控的」 |
| E3 只綁本機、log 不寫內容 | `HOST = "127.0.0.1"`（openai_compat、devllm）、Vite `host: 127.0.0.1`、compose 埠都綁 `127.0.0.1:`。uvicorn 關閉 access log；`/api/chat` 例外只記錄型別名稱；前端沒有 `console.log`。Vite proxy 錯誤只記錄路徑。另外，`cli.save_run` 會把問題與回答寫進 `data/runs/`：這是既有的執行紀錄，不是 log，且 `data/` 在 .gitignore |
| E4 授權 | 這個範圍沒有新增依賴；既有前端與 serve 依賴都列在 THIRD_PARTY_NOTICES，授權為 MIT／BSD／Apache；CMap 為 Adobe 的 BSD-3 類條款，已另外註明 |
| E5 型別由 OpenAPI 產生且一致 | `cli openapi --check` 通過；重新產生 `schema.d.ts` 後與版控檔完全相同 |
| E6 文件與 AI 協助聲明 | README（中英）的 SSE 限制描述（`/v1` 只送心跳、草稿未核對、以 final 為準、停止後後端可能仍在生成）與實測一致；「由 AI 協助開發」的聲明涵蓋前端、聊天頁、檢索除錯與評估儀表板 |

## 4．未驗證的項目與原因

| 項目 | 原因 |
|---|---|
| pg store 的除錯 API 與正式檢索一致 | 本機沒有執行中的 pgvector，啟動需要使用者的密碼設定，所以沒有啟動；`PG_TEST_DSN` 未設定，8 項 pg 測試略過。只讀了程式：`nearest()` 與 `scored()` 的 SQL 用相同的 `ORDER BY embedding <=> q, ord`，`test_pgstore.py:313` 有比對三分支的測試（CI 才會執行） |
| PDF 上的標亮位置 | 合成索引沒有 PDF；只驗證了解析文字的標亮範圍。PDF 對位只有 `pdfMatch` 的單元測試與先前的真實驗收紀錄 |
| 真實索引與真實 vLLM | 使用者的 serve／vLLM 正在執行，沒有接觸；本輪全部使用合成資料與腳本化替身 |
| B4「點進失敗題看當時的檢索片段」 | 儀表板沒有這個功能：逐題結果因含試題內容，依設計不進版控，畫面也沒有逐題下鑽。文件沒有宣稱有此功能 |
| progress 中「`subject2:3-47:1` 只在 BM25 出現」 | 需要真實索引；依 S1，這句的語意可能只代表「不在向量前 k 名」 |
| 前端 lint、Playwright | repo 中不存在（見 I3） |
| 深色模式、手機寬度、鍵盤操作、螢幕閱讀器 | 本輪沒有測試 |
| `unverified` 核對結果的畫面 | 只讀了程式（I4），沒有實際觸發 |

## 5．結論與建議的下一步

- 結論：數字與 `/v1` 相容性都可信，草稿也不會被當成有依據的回答。但檢索除錯頁「僅 X」的語意會誤導 RRF 解讀（S1），斷線時可能卡在載入中（I1），版本資訊不完整（I2），關鍵的 UI 保證也沒有元件測試（I3）。
- 建議優先順序：S1 → I1 → I3（與 S1、I1 一起補測試）→ I2 → I4 → 次要項。哪些要修、用哪個工具修，由使用者決定。

## 6．修正紀錄（2026-11-25，使用者指示先修 S1、I1）

上方原始發現保留不改。修正在分支 `fix/web-rrf-pool-and-stream-idle`，基於 `2413b2e`，尚未提交。修正者與審查者是同一個 AI 工具（Claude Code），所以這裡的自查不能取代獨立審查。

**S1 的修法**
- `KnowledgeBase.search_branches` 多回傳 `pool`：各分支前 `RRF_POOL`（20）名的名次。這份名次與 `_fuse` 使用的是同一份排名。另把 20 與 60 抽成 `RRF_POOL`、`RRF_K` 常數，演算法不變，既有的一致性測試仍通過。
- 搜尋 API 的每一列改用 `SearchHit`，多了 `bm25_rank`、`vector_rank`；回應多了 `rrf_pool`、`rrf_k`。聊天的 `RankedChunk` schema 不變。`web/openapi.json` 與 `schema.d.ts` 已重新產生。
- 前端 `align.ts` 改用候選池名次判定「僅 X」。每列標示另一分支的實際名次，或「前 20 名外」。頁面說明同步更新。

**I1 的修法**
- `streamChat` 加入閒置計時 `IDLE_TIMEOUT_MS = 40_000`：從送出到收到第一個位元組、以及讀取串流的期間，只要超過 40 秒沒有任何資料（含 15 秒一次的心跳），就中止請求並以失敗結束，訊息提示可以重送。
- `vite.config.ts` 的 `/api` proxy：發生錯誤且回應標頭已送出時，直接中斷瀏覽器端的回應。

**新增的測試**
- pytest 2 項：
  - `test_rrf_uses_top_20_of_each_branch_with_constant_60`：在超過 20 個片段的索引上，以字面的 20 與 60 手算 RRF。
  - `test_search_rows_report_each_branch_rank_within_the_rrf_pool`：驗證每一列的候選池名次與分數，並要求測資涵蓋 S1 的情況。
  - 另在無向量的測試補上新欄位的斷言。
- Vitest 5 項：
  - align 測試加入「兩分支前 20 都有，但只有一邊在前 k」的案例。
  - 閒置逾時 4 項：停住會失敗、心跳會重設計時、連回應標頭都等不到時會逾時、使用者停止時不報錯。

**驗證結果**
- 回歸破壞測試：以下 8 種把修正改回錯誤寫法的變體，都至少讓 1 項測試失敗。
  - 後端：RRF 各取前 10、`_fuse` 截斷前 10、候選池只取前 k、RRF 常數 61。
  - 前端：回到前 k 名判定、心跳不重設計時、讀取不設逾時、連線階段不設逾時。
  - 這也補上了 I3 中「RRF 前 20 截斷」的缺口。
- 完整檢查：ruff check／format、OpenAPI 檢查、pytest **234 passed、8 skipped**、demo、typecheck、Vitest **33 passed**、`schema.d.ts` 與重新產生的版本一致、build，全部通過。
- 瀏覽器（無介面 Chrome，合成索引）：
  - RRF 第 1 名 `syn:19-1:2` 改顯示「BM25 #8、向量 #5」，不再標「僅 向量」，1/68＋1/65＝0.0301，與畫面分數相同。
  - 殺掉 serve 後，聊天頁不到 1 秒就轉成「失敗：串流中斷」並出現重送按鈕。
  - 六種聊天情境的回歸：草稿與狀態同時出現的樣本數仍是 0。
- 未驗證：40 秒閒置計時在真實瀏覽器裡實際到期的情況。proxy 的修正會先讓連線立刻中斷，所以瀏覽器實驗走不到計時器；這部分只由 fake timers 單元測試涵蓋。pg store 仍未實測。

## 7．修正紀錄（2026-11-25，I2～I4）

使用者合併 PR #46（S1、I1）後，指示接續處理 I2～I4。修正在分支 `fix/web-review-i2-i4`，基於 `76f97f9`。修正者與審查者是同一個 AI 工具，所以這裡的自查不能取代獨立審查。

**I2 的修法**
- 搜尋 API 回應多了 `embedding`：索引記錄的嵌入模型名稱、revision 與維度，沒有向量時為 null。這個資料原本 `/api/kb` 已經在用，現在抽成共用函式 `embedding_info`。
- 檢索除錯頁新增「資料版本」列，顯示完整的索引 ID、嵌入模型 revision、維度與 serve 的檢索方法。有檢索結果時，以搜尋回應本身的版本為準；尚未檢索時，先顯示知識庫清單記錄的版本。

**I3 的修法（元件測試）**
- 把聊天的一輪（`ChatTurn.tsx`）和檢索欄位（`SearchColumns.tsx`）拆成不依賴 PDF 的元件。新增 `components.test.tsx`，用 React 內建的 `react-dom/server` 渲染後檢查畫面，沒有新增依賴。Vitest 的 include 也改成收 `.test.tsx` 檔。
- 檢查的項目：
  - 草稿期間沒有「有依據」狀態。
  - final 之後草稿消失。
  - retry、error、串流中斷都會丟棄草稿；停止顯示時，草稿仍標為未核對。
  - 三欄的顯示順序等於 API 回傳的順序。
  - 候選池名次的標籤正確。
  - 畫面上顯示完整的版本資訊。
- 原審查中測試全綠的 3 種缺陷（草稿以有依據樣式呈現、final 不取代草稿、前端 fused 順序反轉）現在都會讓測試失敗。

**I4 的修法**
- 新增 `segmentWarnings`：與 `rag.SUPPORT_WARNINGS`／`render_text` 用相同的措辭與順序。依序是：
  - 模型核對：部分支持、未直接寫出、未完成核對，三者分開寫。
  - 「引用可能不支持此句：<字詞核對原因>」。
  - 來源警告（例如「此句沒有引用，未經核對」）。
- 每項各自一行，前面加 ⚠，取代原本籠統的「引用核對有疑慮」。
- 新增 pytest `test_web_chat_warnings_use_the_same_wording_as_v1`：前端或後端任一邊改字，這個測試都會失敗。

**驗證結果**
- 回歸破壞測試：以下 9 種變體都至少讓 1 項測試失敗。
  - 草稿以有依據樣式呈現、final 不取代草稿、fused 順序反轉。
  - ⚠ 退回「引用核對有疑慮」、未完成核對與部分支持混為一談、前端與後端措辭不同步。
  - API 不回傳 embedding、畫面只顯示索引前 12 碼、畫面不顯示 revision。
  - 「只顯示前 12 碼」第一次沒被抓到，原因是 `title` 屬性仍含完整 ID。之後把測試改成檢查畫面上實際顯示的文字，才抓到。
- 完整檢查：ruff check／format、OpenAPI 檢查、pytest **235 passed、8 skipped**、demo、typecheck、Vitest **40 passed**、`schema.d.ts` 與重新產生的版本一致、build，全部通過。
- 瀏覽器（無介面 Chrome，合成索引）：
  - 檢索頁在檢索前後都顯示完整的 64 碼索引 ID 與 `rev-abc123`，1440 px 寬時沒有橫向溢出。
  - mis-cited 句顯示「⚠ 引用可能不支持此句：引用片段中找不到：fine-tuning」。
  - 六種聊天情境的回歸：草稿與狀態同時出現的樣本數仍是 0。
- 環境備註：在這個審查環境中，從小寫磁碟代號 `c:\` 的工作目錄執行 Vitest，所有測試檔都會出現「failed to find the current suite」；改從 `C:\` 執行則正常。這是工具環境的問題，與專案無關。期間曾用 `vitest --clearCache` 清掉可重建的 Vitest 快取，對結果沒有影響。
- 仍未處理：
  - 前端 lint 與 Playwright e2e：兩者都需要新增依賴並下載套件（Playwright 還要下載瀏覽器），所以留待使用者決定。
  - 次要項 1～7。
  - 手機寬度、深色模式，以及 pg store 都未實測。

## 8．修正紀錄（2026-11-26，lint／Playwright 與次要項 1～7）

PR #47（I2～I4）由使用者指示提交並合併後，使用者指示處理「前端 lint 與 Playwright」以及次要項 1～7。修正在分支 `chore/web-lint-e2e-minor`，基於 `f678f62`。修正者與審查者仍是同一個 AI 工具，這裡的自查不能取代獨立審查。

**前端 lint**
- 新增 ESLint（JS 建議規則、typescript-eslint 建議規則、react-hooks 規則），`npm run lint` 進 CI 的 `web` job。
- 直接修正：未使用的 catch 變數；`PdfPane` 的 `spans` 每次 render 都是新陣列，造成 `useCallback` 失效，改用 `useMemo`。
- 標為例外（逐行註解並寫明理由）：7 處在 effect 中「來源改變時重設本地狀態」、1 處在 render 中讀取捲動位置的 ref、1 處 `useLoad` 由呼叫端列依賴。改寫成 key 重掛載會改變行為，另案評估。

**Playwright 端對端測試**
- `web/e2e/fixture_server.py`：走正式的 `cli.chat_stream` → `rag.answer` → `llm.chat_json_stream` → FastAPI，只把模型換成照 `ipas_hub.demo` 情境腳本回覆的替身；另載入有隨機向量的合成索引給檢索頁。只綁 127.0.0.1，不讀 `data/`，執行紀錄寫到暫存資料夾。
- `playwright.config.ts` 在 8120／5190 啟動合成 serve 與 Vite，不重用日常開發的 8100／5173。CI 新增 `e2e` job。
- 聊天 7 項：有依據、修正一次、捏造引用、誤引句、超出範圍、上游中途斷線、停止顯示。整個串流期間以 MutationObserver 監看，草稿與狀態同時出現的次數必須是 0。
- 檢索頁 2 項：三欄順序等於同一請求的 API 回應、資料版本可見、候選池標籤與 API 名次一致；沒有向量的知識庫只比較 BM25。

**次要項**
1. `docs/evaluation.md` 與 `docs/interview.md` 的成對差與信賴區間改成兩位小數，與 README、儀表板一致（例如 +5.35，+1.65 ~ +9.05）。
2. 版本說明與設定改由資料提供：
   - 彙總 JSON 新增 `reparsed.composition`（225／18／5 與補跑程式版本），由 `combined.json` 的 `before_after` 與 `run/meta.json` 計算，並先比對來源檔的 SHA-256；另新增 `setup.k`、`temperature`、`web`。`copied.added` 記錄新增的欄位與來源。
   - 儀表板讀取這些欄位；三數加總不等於題數時明確報錯。
   - 成對差、延遲、取捨圖的刻度改由資料計算（`lib/scale.ts`）。
3. 搜尋 API 每列新增 `bm25_matched`。BM25 不在候選池時，畫面分開寫「BM25 未命中（0 分）」與「BM25 前 20 名外」。pytest 確認測資同時含兩種情況。
4. 上游串流在送出結束訊號（`finish_reason` 或 `[DONE]`）前就斷線時，`llm.chat_json_stream` 回報「LLM 串流在完成前中斷」，不再誤報成「不是有效 JSON」。
5. 聊天頁的依據改用與 `/v1` 相同的中文說法（`rag.BASIS_LABELS`，例如「有依據（只用教材）」），並在回答區顯示「引用檢查後重新生成 N 次才通過」。pytest 鎖住前後端措辭一致。
6. 方法色（BM25／向量／混合）與狀態色（有依據、依據不足）移到全站共用的 token。檢索除錯頁三欄上緣與「僅 X」標籤使用方法色；「依據不足」在聊天頁與儀表板改成同一色；「有依據」加上狀態色。淺色與深色都截圖確認。
7. heldout 測試改用畫面實際使用的 `formatPct`；「其他評估檔」的測試改成核對文件記載的內容（26 題測試集的 21／18／18、回答層 2／26、3／4、2／4、5／5）；`test_devllm.py` 註明是工具測試。align 的候選池語意已在第 6 節（S1）修正。

**驗證結果**
- 破壞測試：以下 11 種變體都至少讓一套測試失敗。
  - 草稿在 final 後仍顯示、聊天頁顯示內部依據值、不顯示修正次數、未命中與池外不分：Vitest 與 Playwright 都抓到。
  - 串流中斷又被當成無效 JSON：pytest 與 Playwright 都抓到。
  - `bm25_matched` 一律為真：pytest 抓到；Playwright 只比對畫面與 API 是否一致，所以沒抓到，這是預期的分工。
  - 後端改了依據措辭、版本說明寫死：pytest 或 Vitest 抓到。
  - 取捨圖 Y 軸與成對差的軸改回固定範圍：第一次**沒抓到**，因為目前的資料剛好落在舊的固定範圍內。補上超出範圍的資料後，兩者都抓到。
- 完整檢查：ruff check／format（含 `web/e2e`）、OpenAPI 檢查、pytest **235 passed、8 skipped**、demo、typecheck（含 e2e）、lint、Vitest **43 passed**、build、Playwright **9 passed**。
- 依賴與授權：新增 134 個開發用套件（不進入網頁）。BlueOak-1.0.0（minimatch 等 4 個）與 CC-BY-4.0（caniuse-lite）不在專案原本接受的授權類別內，使用者 2026-11-26 同意接受，記於 THIRD_PARTY_NOTICES。`npm audit` 有 1 項中度風險，只影響 lint 工具。
- 仍未處理：手機寬度、pg store 的實測；深色模式只截圖確認顏色，沒有系統性檢查對比度。

## 9．實測紀錄（2026-11-26，手機寬度與 pg store）

使用者指示實測第 4 節列為未驗證的手機寬度與 pg store。分支 `test/mobile-width-and-pg-store`，基於 `90ff1f8`。實測者與先前的修正者是同一個 AI 工具。

**pg store**
- 環境：本機另開臨時 pgvector 容器（CI 用的同一映像 `pgvector/pgvector:0.8.6-pg17`，只綁 127.0.0.1:55432，測試專用密碼），沒有使用或修改使用者的資料庫 volume。結束後刪除容器，以及這次建立的匿名 volume（以建立時間與 PG17 資料目錄確認）。
- 合成測試：`PG_TEST_DSN` 指向臨時資料庫，`tests/test_pgstore.py` 17 項全部執行並通過（含 `test_observability_api_serves_pg_store_like_the_file_index`）。另查 CI：主機上的 pytest 也是 17 項全跑，只有容器內那份略過。
- 真實資料：把正式索引 `ce5090f4…`（1,389 個片段、bge-m3 向量）載入臨時資料庫，與檔案索引共用同一個查詢編碼器比對：
  - 查詢：本機執行紀錄中的 203 個真實問題（去重）加 6 個邊界查詢（純英文、單一字元、完全不相干的字等）。報告只記數量，不記題目內容。
  - `search_branches` 在 k=1、5、20 共 627 組：BM25、向量、RRF 三分支順序、候選池名次、`bm25_matched` **0 項不符**；分數最大差 2.7e-7。
  - `search()` 三種方法前 5 名：**0 項不符**。
  - 觀測 API `/api/kb/{kb}/search`（k=8）40 組：每列的 chunk_id、兩分支名次、`bm25_matched`、索引 ID 與 embedding 資訊 **0 項不符**。
  - 速度（含查詢編碼，CPU）：檔案約 169 ms、pg 約 176 ms／查詢。
- 限制：沒有經過 `serve --store pg --routes` 的整套服務與聊天頁；那條路徑由 `test_pg_cli_routes_explicit_knowledge_base_and_rejects_ambiguity` 涵蓋。腳本在審查暫存區，不進版控。

**手機寬度**
- 方法：合成 serve＋Vite，Playwright Chromium 以 375 px（iPhone 13 Mini）與 768 px 開啟文件管理→文件頁、檢索除錯（含選取片段）、無向量的檢索頁、評估總覽、實驗比較、評估研究、聊天（送出後開啟證據檢查器）。檢查整頁是否能橫向捲動，並列出超出視窗、且沒有被可捲動容器包住的元素；另逐頁看截圖。
- 發現：375 px 的評估研究頁可橫向捲動到 426 px。原因是「程式」欄位的版本字串（`c82fcb1a…+dirty`）沒有斷行點，`.facts` 的格線用 `1fr`，被最長內容撐寬。
- 修正：`.facts` 改用 `minmax(0, 1fr)`，`dd` 加 `overflow-wrap: anywhere`。修正後 16 個頁面／寬度組合都沒有橫向溢出。截圖看過：檢索三欄在窄螢幕改為上下排列，聊天的 ⚠ 說明與證據檢查器、文件頁的完整索引 ID 都可正常換行閱讀。
- 測試：新增 `web/e2e/mobile.spec.ts`，在 375 px 檢查 6 個頁面沒有整頁橫向捲動。把 CSS 修正改回去時，評估研究頁的測試會失敗。
- 完整檢查：typecheck、lint、Vitest **43 passed**、build、Playwright **15 passed**。
- 限制：只測 Chromium 的模擬裝置，沒有在實機或 Safari 上測；鍵盤操作、螢幕閱讀器與深色模式對比度仍未系統性檢查。

## 10．實測紀錄（2026-11-26，鍵盤操作與深色模式對比度）

使用者指示檢查鍵盤操作與深色模式對比度。分支 `test/keyboard-and-contrast`，基於 `4d63d24`。實測者與先前的修正者是同一個 AI 工具。

**方法**
- 環境：合成 serve＋Vite，Playwright Chromium，1440 px。主題用畫面上的切換鈕設定，與使用者操作相同。
- 對比度：逐一計算畫面上每段可見文字與實際背景（沿祖先疊加半透明底色）的 WCAG 對比，一般文字 4.5:1、大字 3:1。停用的控制項、隱藏內容與 PDF 透明文字層不計。各頁先開到有代表性的狀態：檢索頁選取片段並 hover 另一列；聊天送出有依據、誤引、捏造引用、超出範圍四種結果並開啟證據檢查器。
- 鍵盤：從頁首一路按 Tab，確認每個可見的可操作元素都到得了，且取得焦點時有焦點框；另外只用鍵盤走主要流程。先用靜態搜尋找出有滑鼠事件、但本身不是按鈕或連結的元素。

**結果**
- 對比度：淺色 7 頁 0 項不足；深色 6 頁 0 項。唯一的問題在深色模式的檢索頁：選取中的那一列，次要文字（頁碼、「前 20 名外」標籤）與深黃選取底色只有 3.66:1。已改成在選取列內用主文字色（`.ranked li.sel :is(.muted, .tag.absent)`），淺色與深色都符合。
- 鍵盤：7 頁的 Tab 都能到達所有可見的可操作元素，焦點框都看得到。實驗比較頁一度少了 1 個，查證後是收合 `details` 內的表格區域：收合時本來就不該被 Tab 到，是計數方式誤報。正式測試改用 `checkVisibility()` 排除。
- 靜態搜尋找到兩處：
  - 檢索欄的 `li` 有 `onMouseEnter`：按鈕已用 `onFocus` 做同樣的事。
  - 解析文字的標亮 `span` 可以點擊：只在逐頁檢視提供，下方片段清單的按鈕可以用鍵盤完成同一件事。檢索頁的片段面板沒有點擊功能。
- 流程：略過連結能把焦點移到主要內容；聊天可選模型、按 Ctrl+Enter 送出，Tab 到引用標記後按 Enter，焦點會移到證據檢查器；串流中按 Enter 可停止；檢索頁的片段聚焦時其他欄會同步標示，按 Enter 可選取；主題切換、評估篩選、展開完整結果都能用 Space／Enter 操作。

**測試**
- 新增 `web/e2e/a11y.ts`（對比度計算與主題切換，不需新套件）、`contrast.spec.ts`（7 頁 × 2 種主題）、`keyboard.spec.ts`（6 頁 Tab 走訪＋6 個鍵盤流程）。
- 破壞測試以下 5 種變體都讓測試失敗：選取列恢復低對比、拿掉焦點框、引用標記 `tabIndex=-1`、略過連結不移焦點、深色次要文字調暗。
- 完整檢查：typecheck、lint、Vitest **43 passed**、build、Playwright **41 passed**。

**限制**
- 只檢查文字對比；焦點框、邊框、圖表標記等非文字元素的 3:1 對比沒有計算。
- 原生 `select` 的方向鍵選擇由 Playwright 的 `selectOption` 代替。
- 沒有用螢幕閱讀器實測，也沒有在 Firefox、Safari 或實機上測。

## 11．實測紀錄（2026-11-27，非文字對比與 Firefox）

使用者指示處理非文字元素對比度與 Firefox 測試。分支 `test/non-text-contrast-and-firefox`，基於 `08da419`。實測者與先前的修正者是同一個 AI 工具。

**方法**
- 環境：合成 serve＋Vite，Playwright Chromium 與 Firefox 159（Playwright 官方建置），1440 px，淺色與深色主題。
- 非文字對比（WCAG 1.4.11，3:1），沿祖先疊加半透明底色後計算：
  - 輸入框、多行文字框、下拉選單：邊框或自身底色與外側背景，至少一項達 3:1。
  - 選取、按下、目前頁面的狀態：底色、任一側邊框或外框與外側背景，至少一項達 3:1；只靠字重或文字色不算。狀態由外層元素表示時（選取列裡的按鈕）只量外層。
  - 圖表資料標記與圖例色塊：與所在背景達 3:1；堆疊長條相鄰兩段若直接相接，也要彼此達 3:1。淡化的未選段不計。
  - 焦點框：Tab 走訪時，焦點框與框所在位置的背景（外推時為父層，內縮時為元素自身）達 3:1。
  - 不在範圍內：卡片外框、格線等裝飾，以及另有文字標示的輔助色（欄位頂邊色條、標籤圓點）。
- 頁面狀態：第 10 節的 7 頁，另加檢索頁選取多欄共有的片段（沒有方法色左邊框）、逐頁檢視選取片段、實驗比較頁開啟「依據不足」篩選。

**結果（修正前）**

| 項目 | 主題 | 對比 | 修正 |
| --- | --- | --- | --- |
| 導覽列目前頁面（淡底色＋`--line` 邊框） | 淺／深 | 1.13／1.78 | 目前頁面改用 `--accent` 邊框 |
| 聊天引用標記按下（淡底色） | 淺／深 | 1.09／1.28 | 按下時改為 `--accent` 實心底、面板色文字 |
| 檢索選取列（黃底與面板約 1.3） | 淺 | 2.56（BM25 左邊框）；多欄共有時只有底色 | 加 2px `--line-strong` 內側外框 |
| BM25 色 `--ref` #94a3b8、向量色 `--vector` #60a5fa | 淺 | 2.15～2.56（長條、延遲點、圖例） | 改為 #64748b、#7c3aed（與深色主題的紫色系一致，和混合法的藍色分開）；移除區間圖另設的向量色 |
| 篩選後堆疊長條，選取段緊貼淡化段 | 淺 | 2.87 | 長條各段間留 2px 間隙 |

- 修正後：Chromium 兩種主題共 18 個頁面狀態，0 項不足；焦點框 6 頁 × 2 種主題都達 3:1，不需修改。輸入框使用瀏覽器預設邊框，兩個瀏覽器都達標。
- Firefox：第一次跑有 6 項 Tab 走訪失敗，是測試起點的問題，不是網頁的問題。同一文件內換 hash 路由後，Firefox 會在 `blur()` 之後從上一個焦點位置接著 Tab，不會從頁首開始；Chromium 則會。改成先讓文件開頭的暫時元素取得焦點，再開始走訪。之後 Chromium 與 Firefox 各 69 項全部通過，Firefox 重複兩輪 138 項全部通過。

**測試**
- `web/e2e/a11y.ts`：新增 `nonTextIssues`、`focusRingIssue`，與文字對比共用同一套計算。
- `contrast.spec.ts`：9 個頁面狀態 × 2 種主題 × 文字／非文字。
- `keyboard.spec.ts`：Tab 走訪改為兩種主題，並量焦點框對比。
- `playwright.config.ts`：新增 `firefox` project；CI 的 `e2e` job 安裝 Chromium 與 Firefox。
- 破壞測試以下 7 種變體都讓測試失敗：目前頁面拿掉強調邊框、引用標記改回淡底色、選取列拿掉外框、BM25 色改回淺灰、堆疊長條拿掉間隙、輸入框邊框變淡且透明底、淺色焦點框變淡。
- 完整檢查：typecheck、lint、Vitest **43 passed**、build、Playwright **138 passed**（兩個瀏覽器各 69 項）。

**限制**
- 原生核取方塊、單選鈕與捲軸由瀏覽器繪製，沒有計算。
- 只看靜止狀態，沒有量 hover 的狀態。
- Firefox 只在 Windows 上以 headless 執行；Safari 或 WebKit、實機與螢幕閱讀器仍未測試。

## 附錄 A：評估數字重算腳本

從 repo 根目錄執行 `uv run --no-sync python recompute_eval.py`，需要本機的 `data/evaluation/`。實際輸出：`FAILS: 0`。

```python
"""從 data/evaluation 原始逐題資料重算，與 examples 彙總與 README/docs 文字逐項比對（審查用，不進版控）。"""
import hashlib, json, re, sys
from pathlib import Path
sys.path.insert(0, "src")
from ipas_hub.exam_eval import summarize

R = Path(".")
ex = json.loads((R / "examples/ipas/eval/heldout-summary-2026-11-18.json").read_text(encoding="utf-8"))
fails = 0
def check(label, got, want):
    global fails
    ok = got == want
    fails += not ok
    print(("OK  " if ok else "FAIL"), label, got, "" if ok else f"!= {want}")

for p, h in ex["copied"]["sources"].items():
    check(f"sha {p}", hashlib.sha256((R / p).read_bytes()).hexdigest(), h)

formal = [json.loads(l) for l in (R / "data/evaluation/heldout-2026-11-18/rows.jsonl").open(encoding="utf-8")]
rerun = [json.loads(l) for l in (R / "data/evaluation/reparse-2026-11-18/run/rows.jsonl").open(encoding="utf-8")]
redo = {r["case"] for r in rerun}
combined = [r for r in formal if r["case"] not in redo] + rerun
for label, rows, key in (("243", formal, "original"), ("248", combined, "reparsed")):
    s, e = summarize(rows), ex[key]
    check(f"{label} cases", s["cases"], e["cases"])
    for m in ("bm25", "vector", "hybrid"):
        for f in ("n", "correct", "wrong", "insufficient", "no_choice", "error", "accuracy", "same_subject_top5",
                  "retrieval_ms_p50", "retrieval_ms_p95", "llm_ms_p50", "llm_ms_p95", "by_paper"):
            check(f"{label} {m}.{f}", s["methods"][m][f], e["methods"][m][f])
    for m in ("vector", "hybrid"):
        check(f"{label} paired.{m}", s["paired"][m], e["paired"][m])

pct = lambda x: f"{x*100:.1f}%"
def pp(x):  # 與 web/src/lib/evalData.ts 的 formatPp 同規則
    v = f"{round(x*10000)/100:.2f}"
    return "+" + v if x > 0 else v
o, r2 = ex["original"], ex["reparsed"]
readme = (R / "README.zh-TW.md").read_text(encoding="utf-8")
for m, want_pct, want_ins in (("bm25", "81.9%", 37), ("vector", "84.0%", 24), ("hybrid", "87.2%", 22)):
    check(f"243 {m} pct", pct(o["methods"][m]["accuracy"]), want_pct)
    check(f"243 {m} insufficient", o["methods"][m]["insufficient"], want_ins)
for m, want in (("bm25", "82.3%"), ("vector", "83.5%"), ("hybrid", "87.9%")):
    check(f"248 {m} pct", pct(r2["methods"][m]["accuracy"]), want)
check("README 243 CI", "+1.65 ~ +9.05" in readme and "5.35" in readme, True)
check("README 248 CI", "+2.42 ~ +9.68" in readme and "5.65" in readme, True)

t = json.loads((R / "examples/ipas/eval/retrieval-testset-v1-2026-11-19.json").read_text(encoding="utf-8"))
for p, h in t["result_sha256"].items():
    check(f"sha {p}", hashlib.sha256((R / p).read_bytes()).hexdigest(), h)
base = next(c for c in t["cells"] if (c["chunk"], c["model"], c["method"]) == ("c400-s300", "bge-m3", "hybrid"))
check("testset baseline", (base["k5"]["evidence_complete"], base["k5"]["of"]), (21, 26))
bset = set(base["k5"]["complete_cases"])
for c in t["cells"]:
    s = set(c["k5"]["complete_cases"])
    check(f"testset {c['chunk']}/{c['model']}/{c['method']}", (len(s - bset), len(bset - s)),
          (c["k5"]["vs_current"]["better"], c["k5"]["vs_current"]["worse"]))
print("FAILS:", fails)
```
