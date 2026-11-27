<!--
title: 進度與接手
status: draft
updated: 2026-11-27
-->

# 進度與接手

目前階段與前進判斷（2026-11-27，全站 UI/UX 審查與 Design System 實作）：使用者指示以 UI/UX 設計與前端角色審查 RAG 工作台。步驟 1–7 完成後，使用者回覆「Use recommendations」，確認 D1～D6 全部採用建議，接著完成步驟 8–12。分支 `feat/web-ui-design-system`（基於 `main` = `b0eea75`），**尚未提交**。

- 文件：[UI/UX 審查與改善方案](design/ui-ux-audit-2026-11-27.md) 第 1～9 節是 Audit（共 44 項）、Design System、資訊架構、計畫與 AC；第 11 節是實作摘要、測試結果、逐項 AC 結果與剩餘問題。[Phase 1.6 藍色工作台](design/rag_observability_blue_workspace.md) 已加註：圓角與字級改依新文件（D2）。
- 程式：
  - API 加法變更：搜尋結果與聊天檢索事件多了片段全文 `text`（D1）。
  - 新增 `web/src/ui/`（token、16 個共用元件）。
  - 全部頁面改用共用元件；檢索除錯預設改為對照表（D3）；評估總覽與比較分工（D4）；回答模式仍只顯示結果（D5）。
  - 沒有新增依賴。
- P0 已修：分數一律帶量尺（S07）；聊天回答有疑慮的句子時不顯示綠色，並分開執行、依據、引用核對三項（C01）；字詞核對與模型核對結論相反時顯示「驗證結果不一致，需進一步確認」（C02）。
- 證據：
  - ruff、OpenAPI、typecheck、lint、build 通過。
  - pytest 235 passed、8 skipped；Vitest 53 passed（原 43）；Playwright Chromium＋Firefox 150 passed（原 138）。
  - before／after 各 39 張截圖放在 Git 忽略的 `data/review/ui-audit-2026-11-27/`，console error 皆 0。
- 未達條件：評估研究頁「每區塊一句結論」未做（結論文字需作者確認）；跟隨系統主題、剪貼簿、檢索與文件 API 錯誤狀態沒有自動測試；真實索引、PDF、Safari、實機、螢幕閱讀器未測。實作者與審查者是同一個 AI 工具。
- 後續（同日）：已提交並開 PR #54（`70b6402`）。使用者以真實 iPAS 索引實測（另開 8101 埠的新程式 serve，未動既有 8100），回報檢索頁知識庫選項「ipas · 初級科目 1 … 等 5 份」易誤讀，改為「ipas · 5 份文件」（`9dba691`）。README 中英文兩張網頁截圖改用新 UI 重拍（同樣是合成 fixture、Chromium 1440×900 淺色），圖片替代文字同步更新。
- 下一個動作：使用者審查 PR #54，決定是否合併。

目前階段與前進判斷（2026-11-27，面試用文件同步）：使用者請 AI 評估專案成熟度、README 是否放 RAG 可視化、貢獻與矛盾，並指示修正。分支 `docs/sync-status-and-readme-screens`，尚未提交。

- 現況：PR #41～#52 都已合併，`main` = `524b2ab`。下方 11-26、11-27 各段原寫「尚未提交」，已補註合併的 PR。
- 本輪修改（只改文件與截圖，沒有改程式）：
  - README 中英文：加兩張網頁截圖（檢索除錯、聊天＋證據檢查器），用 `web/e2e/fixture_server.py` 合成索引與替身模型，以 Playwright Chromium 1440×900 淺色截取；「為什麼」表格補 248 題補充結果（+5.65）並連到評估段；專案結構註明 `web/prototypes/` 是歷史原型。
  - [EVIDENCE](../../EVIDENCE.md)：新增「網頁介面」一節，把前端主張對應到 Vitest／Playwright 測試。
  - [interview](../../interview.md)：新增第 7 節網頁介面；CI 清單補前端；開頭的缺口說法與後文的試跑紀錄一致。
  - [brief](brief.md)：補第 4 階段合併紀錄與第 5 階段實際狀態（Docker 打包前端未做、範圍待確認）。
- 驗證：Markdown 相對連結與錨點檢查；沒有重跑 pytest／Vitest／Playwright（本輪沒有程式變更）。
- 未處理（待使用者決定）：`web/prototypes/` 是否移除；評估數字在 README、interview、evaluation 多處重複，尚未收斂成單一來源；本檔歷史段落未壓縮。
- 下一個動作：使用者審查 diff，決定是否提交、開 PR。

目前階段與前進判斷（2026-11-27，非文字對比與 Firefox）：使用者指示處理非文字元素對比度與 Firefox 測試。分支 `test/non-text-contrast-and-firefox`。後續：已以 PR #52 合併（`f2295e0`）。詳見 [審查報告第 11 節](validation/2026-11-25-independent-review-phase-2-web.md#11實測紀錄2026-11-27非文字對比與-firefox)。

- 非文字對比（3:1）：找到 5 類不足並已修正：
  - 導覽列目前頁面 1.13／1.78。
  - 引用標記按下 1.09／1.28。
  - 檢索選取列。
  - 淺色 BM25／向量色 2.15～2.56。
  - 篩選後堆疊長條相鄰段 2.87。

  焦點框與輸入框都達標。
- Firefox：新增 Playwright `firefox` project，進 CI。Firefox 只有 Tab 走訪的起點和 Chromium 不同，調整測試後兩個瀏覽器各 69 項通過，Firefox 重複兩輪也穩定。
- 證據：7 種破壞變體都被抓到；Playwright 138 passed、Vitest 43 passed，typecheck、lint、build 通過。
- 未達條件：原生核取方塊與捲軸、hover 狀態未量；Safari／WebKit、實機、螢幕閱讀器未測。實測者與修正者是同一個 AI 工具。
- 下一個動作：使用者決定是否提交、開 PR。

目前階段與前進判斷（2026-11-26，鍵盤操作與深色模式對比度）：使用者指示檢查鍵盤操作與深色模式對比度。分支 `test/keyboard-and-contrast`。後續：已以 PR #51 合併（`08da419`）。詳見 [審查報告第 10 節](validation/2026-11-25-independent-review-phase-2-web.md#10實測紀錄2026-11-26鍵盤操作與深色模式對比度)。

- 對比度：淺色、深色共 14 個頁面狀態，只有深色檢索頁選取列的次要文字是 3.66:1，已改用主文字色。
- 鍵盤：7 頁 Tab 都能到達所有可操作元素且焦點框可見；略過連結、聊天送出與開引用、停止、檢索選片段、主題切換、評估篩選都能只用鍵盤完成。
- 測試：新增 `contrast.spec.ts`、`keyboard.spec.ts`（不需新套件）；5 種破壞變體都被抓到。Playwright 41 passed、Vitest 43 passed，typecheck、lint、build 通過。
- 未達條件：非文字元素的對比、螢幕閱讀器、Firefox／Safari／實機未測。實測者與修正者是同一個 AI 工具。
- 下一個動作：使用者決定是否提交、開 PR。

目前階段與前進判斷（2026-11-26，手機寬度與 pg store 實測）：使用者指示實測審查時未驗證的手機寬度與 pg store。分支 `test/mobile-width-and-pg-store`。後續：已以 PR #49 合併（`4d63d24`）。詳見 [審查報告第 9 節](validation/2026-11-25-independent-review-phase-2-web.md#9實測紀錄2026-11-26手機寬度與-pg-store)。

- pg store：臨時 pgvector 容器（用完即刪，沒有動使用者的資料庫）。17 項 pg 測試全跑通過；正式索引 `ce5090f4…` 以 209 個查詢 × k=1／5／20 比對檔案索引，三分支、候選池、`bm25_matched`、`search()` 與觀測 API 都 0 項不符。
- 手機寬度：375／768 px 共 16 個頁面組合，只有評估研究頁被長版本字串撐寬；已修 `.facts` 格線並新增 `e2e/mobile.spec.ts`（6 頁）。回退修正時測試會失敗。
- 證據：typecheck、lint、Vitest 43 passed、build、Playwright 15 passed。
- 未達條件：實機與 Safari、鍵盤與螢幕閱讀器、深色模式對比度未系統性檢查；`serve --store pg` 整套服務只由既有 pytest 涵蓋。實測者與修正者是同一個 AI 工具。
- 下一個動作：使用者決定是否提交、開 PR。

目前階段與前進判斷（2026-11-26，前端 lint／Playwright 與審查次要項 1～7）：PR #47（I2～I4）已依使用者指示提交、開 PR 並合併（`f678f62`；CI 第一次因測試映像沒有前端原始碼而失敗，補上略過條件後通過）。使用者接著指示處理「lint／Playwright」與「次要項 1～7」。修正在 `chore/web-lint-e2e-minor`。後續：已以 PR #48 合併（`90ff1f8`）；`npm audit` 的 minimatch 已由 Dependabot PR #50 升級（`524b2ab`）。詳見 [審查報告第 8 節](validation/2026-11-25-independent-review-phase-2-web.md#8修正紀錄2026-11-26lintplaywright-與次要項-17)。

- lint：ESLint＋typescript-eslint＋react-hooks 規則，`npm run lint` 進 CI。既有 7 處「來源改變時重設本地狀態」與 1 處 render 中讀 ref，用逐行註解標為例外並寫明理由，改寫另案評估。
- Playwright：`web/e2e/fixture_server.py` 用正式串流流程與 demo 情境替身模型；7 項聊天情境（含上游斷線、停止顯示）與 2 項檢索頁測試，進 CI 的 `e2e` job。
- 次要項：1 evaluation.md／interview.md 改兩位小數；2 版本說明與設定寫進彙總 JSON（由原始資料計算），圖表刻度改由資料計算；3 搜尋 API 加 `bm25_matched`，分開「BM25 未命中（0 分）」與「前 20 名外」；4 上游串流沒有結束訊號就斷線時，回報「串流在完成前中斷」；5 聊天頁依據改用 `/v1` 的中文說法並顯示修正次數；6 方法色與狀態色改成全站共用；7 測試改用畫面的 `formatPct`、核對其他評估檔的內容，`test_devllm.py` 註明是工具測試。
- 證據：pytest 235 passed、8 skipped；Vitest 43 passed；Playwright 9 passed；ruff、OpenAPI、demo、typecheck、lint、build 通過。破壞測試 11 種都至少被一套測試抓到。
- 未達條件：
  - `npm audit` 有 1 項中度風險（lint 工具的 minimatch），待修正版發布滿兩週後升級。
  - 手機寬度與 pg store 仍未實測。
  - 修正者與審查者是同一個 AI 工具，需要獨立審查。
- 使用者 2026-11-26 接受 BlueOak-1.0.0（minimatch 等）與 CC-BY-4.0（caniuse-lite）授權，並指示提交、開 PR 並合併。
- 下一個動作：合併後由使用者決定手機寬度、pg store 實測與獨立審查的安排。

目前階段與前進判斷（2026-11-25，修正審查 I2～I4）：PR #46 已由使用者合併（`76f97f9`），接續處理 I2～I4。修正在 `fix/web-review-i2-i4`，尚未提交。詳見 [審查報告第 7 節](validation/2026-11-25-independent-review-phase-2-web.md#7修正紀錄2026-11-25i2i4)。

- I2：搜尋 API 多了 `embedding` 欄位。檢索除錯頁顯示完整的索引 ID、嵌入模型 revision 與維度，並以搜尋回應本身的版本為準。
- I3：聊天輪次與檢索欄位拆成獨立元件，用 `react-dom/server` 寫元件測試，沒有新增依賴。原本測試全綠的 3 種缺陷現在都會被抓到。
- I4：回答句的 ⚠ 說明改用與 `/v1` 相同的措辭；模型核對中的「部分支持」「未直接寫出」「未完成核對」分開顯示。另有 pytest 鎖住前後端措辭一致。
- 證據：
  - 回歸破壞測試 9 種都被抓到。
  - pytest 235 passed、8 skipped；Vitest 40 passed；ruff、OpenAPI、demo、typecheck、build 都通過。
  - 無介面 Chrome 確認版本資訊、⚠ 說明，以及六種聊天情境的回歸。
- 未達條件：
  - 前端 lint、Playwright 需要新增依賴與下載，待使用者決定。
  - 次要項 1～7 尚未處理。
  - 手機寬度、深色模式與 pg store 未實測。
  - 修正者與審查者是同一個 AI 工具，還需要獨立審查。
- 下一個動作：由使用者審查 diff，決定是否提交、開 PR，以及 lint／Playwright 與次要項的處理方式。

目前階段與前進判斷（2026-11-25，修正審查 S1、I1）：使用者指示先修 S1、I1 並補測試。修正在 `fix/web-rrf-pool-and-stream-idle`（基於 `2413b2e`），尚未提交或推送。詳見 [審查報告第 6 節](validation/2026-11-25-independent-review-phase-2-web.md#6修正紀錄2026-11-25使用者指示先修-s1i1)。

- S1：搜尋 API 每一列多了 `bm25_rank`／`vector_rank`（RRF 候選池即各分支前 20 名中的名次），並多了 `rrf_pool`、`rrf_k`。前端改用候選池判定「僅 X」。演算法不變，聊天的 schema 不變。
- I1：`streamChat` 超過 40 秒沒有收到任何資料（含心跳）就以失敗結束。開發 proxy 在 serve 中途結束時，會立刻中斷瀏覽器端的連線。
- 測法與證據：
  - 新增 pytest 2 項、Vitest 5 項。8 種回歸破壞都至少讓 1 項測試失敗。
  - pytest 234 passed、8 skipped；Vitest 33 passed；ruff、OpenAPI、demo、typecheck、build 都通過。
  - 無介面 Chrome 確認 RRF 標籤正確；殺掉 serve 後不到 1 秒就顯示失敗與重送按鈕；六種聊天情境回歸正常。
- 未達條件：40 秒閒置計時只有單元測試涵蓋。pg store、I2～I4 與次要項尚未處理。修正者與審查者是同一個 AI 工具，還需要獨立審查。
- 下一個動作：由使用者審查 diff，決定是否提交、開 PR，以及其餘項目的處理方式。

目前階段與前進判斷（2026-11-25，Phase 2 網頁功能獨立 AI 審查）：使用者指示以審查者角色檢核 Codex 開發的檢索除錯頁、評估儀表板與聊天串流。這一輪只新增審查報告並更新本檔，沒有修改程式、測試或設定。這是 AI 審查，不等於獨立真人批准。

- 被審範圍與版本：`feat/web-retrieval-eval` 與 `feat/web-chat` 已合併，所以改審 `b8a1ec0..2413b2e`（PR #43–#45），被測 `main` = `2413b2e`。[審查報告](validation/2026-11-25-independent-review-phase-2-web.md) 記錄指令、證據、重現方式與未驗證項目。
- 重新執行的結果：
  - ruff、OpenAPI 檢查、demo、前端 typecheck、build 都通過。
  - Vitest 28 項通過。
  - pytest 232 passed、8 skipped。需改用 `--basetemp`，因為審查沙箱不能寫系統暫存資料夾。
  - 前端 lint 與 Playwright 在 repo 中不存在。
- 確認沒問題的部分：
  - 從原始逐題資料重算評估數字，與彙總、README、畫面一致，0 項不符。
  - 合成資料上除錯 API、`KnowledgeBase.search` 與獨立重算的 RRF 一致。
  - 六種情境中，草稿從沒有和「有依據」狀態同時出現。
  - `/v1` 的舊測試 40 項通過。
- 主要發現：
  - 嚴重：S1 檢索除錯頁的「僅 BM25／僅 向量」只看前 k 名。兩個分支前 20 名都有貢獻的 RRF 第 1 名被標成「僅 向量」。
  - 重要：I1 經 Vite proxy 時，後端中途終止會讓前端無限停在「生成中（草稿）」。I2 檢索除錯頁沒有顯示 embedding revision。I3 破壞測試有 4 項全綠（RRF 前 20 截斷、草稿以有依據樣式呈現、final 不取代草稿、前端 fused 順序），也沒有元件測試與 e2e。I4 誤引句沒有 README 所說的 ⚠。
- 未驗證：pg store（沒有資料庫）、PDF 上的標亮（合成索引沒有 PDF）、真實索引與 vLLM、深色模式與手機寬度。
- 前進判斷與下一個動作：停在使用者決策。由使用者決定要修哪些問題、用哪個工具修。建議順序為 S1 → I1 → I3 → I2 → I4。

目前階段與前進判斷（2026-11-25，Phase 2 本機提交）：依使用者授權分成工作台與評估、文件與證據、聊天與檢索，以及公開文件四個本機提交。隔離快照依序通過型別檢查、24／25／28 項 Vitest 與正式 build。Python 測試共 232 項通過，8 項未設定資料庫連線的整合測試略過。Vite 保留既有 bundle 大小提示。

- 中英文 README 和 [系統架構](../../architecture.md) 同步更新正式入口、證據流程、聊天串流與評估資料來源。[真實端到端驗證](validation/2026-11-25-rag-phase-2-live.md) 保留測試範圍，實拍留在 Git 忽略的 `data/review/`。本機分支整理完畢，遠端 PR 與發佈另行處理。

目前階段與前進判斷（2026-11-25，Phase 2 真實端到端驗收）：已使用現有 Qwen 本機模型與 iPAS 真實索引驗證正式聊天和檢索。刻意切斷串流後可重送原問題、停止顯示會關閉瀏覽器連線、引用可開教材 PDF 第 172 頁並返回原焦點，BM25／向量／RRF 各返回 8 筆。[真實驗收紀錄](validation/2026-11-25-rag-phase-2-live.md) 附實拍和重跑方式。模型保持運作供使用者試用。模型自動修正只有合成案例覆蓋，完整回答品質與實體裝置驗收另計。

目前階段與前進判斷（2026-11-25，Phase 2 第三階段）：正式聊天與檢索除錯已接入藍色工作台，停在人工 UI／UX Review。

- 交付含引用／檢索／執行檢查器、串流中斷後重送、停止顯示及晚到事件隔離、共用證據往返，以及檢索結果鍵盤操作與重試。
- [第三階段驗證](validation/2026-11-25-rag-phase-2-chat.md) 記錄型別檢查、Vitest 28 項、正式 build、Python 232 項、真實索引 BM25 和 Chromium 合成串流測試。8 項 PostgreSQL 測試略過。真實模型串流與向量／融合查詢仍待驗收。

目前階段與前進判斷（2026-11-25，Phase 2 第二階段）：正式文件管理與共用證據工作區已實作，停在人工 UI／UX Review。

- 最小產出為正式文件清單、詳細頁、原頁／解析文字工作區及 [第二階段驗證](validation/2026-11-25-rag-phase-2-documents.md)。Chrome 用本機索引驗證選頁、切片段、兩段返回與舊路由。用明確標註的合成案例驗證缺 PDF、舊索引無頁序、三種對位、引用歸屬及手機跳轉。
- TypeScript、Vitest 25 項、正式 build 與 Python 測試 232 項通過。8 項 PostgreSQL 整合測試因未設定 `PG_TEST_DSN` 略過。本機實拍位於 `data/review/rag-phase-2-documents/`。
- 下一步由使用者在正式入口審查文件列表、選頁返回與引用檢視。正式串流的中斷、重試與停止顯示待下一階段驗證。

目前階段與前進判斷（2026-11-25，Phase 2 第一階段）：正式工作台、評估總覽、實驗比較已實作，等待人工 UI／UX Review。

- 最小產出為正式入口的藍色工作台、兩版評估比較、原研究入口及 [Phase 2 正式工作台驗證](validation/2026-11-25-rag-phase-2-workspace.md)。型別、前端 24 項測試、正式 build 及三尺寸 Chrome 唯讀測試通過。本機截圖位於 `data/review/rag-phase-2-workspace/`。
- 手動審查仍待完成。接入後續階段時需驗收文件選頁返回、引用判定與選中片段的對應，以及正式串流的中斷與重試。
- 前進判斷為停在人工審查。此次維持原 API、歷史資料、推論服務與後續功能範圍。

目前階段與前進判斷（2026-11-25，Phase 1.6 聊天回放修正）：使用者在原型輸入 Transformer 問題，畫面卻接上固定保養回答。原型現已改用固定範例問題與播放按鈕，另提供正式聊天連結。Chrome 驗證無自由輸入、答覆與範例問題一致、連結指向正式入口，並重跑回放狀態、PDF 與全站瀏覽器流程和截圖。原型型別檢查及既有 23 項 Vitest 通過。正式模型答覆未重測，繼續等待人工 UI／UX Review。

目前階段與前進判斷（2026-11-25，Phase 1.6 藍色分析工作台）：使用者選定 B、桌面側欄及藍色色系。七個隔離原型頁面已完成，等待人工 UI／UX Review。

- 最小產出是 [工作台設計與正式實作分期](design/rag_observability_blue_workspace.md)、[瀏覽器驗證](validation/2026-11-25-rag-blue-workspace.md) 與本機 `data/review/rag-workspace-phase-1-6/` 的 17 張截圖。核對兩份真實評估彙總、唯讀文件流程、合成聊天狀態及三種 PDF 對位。TypeScript、Vitest 23 項與正式 build 通過。
- 未達條件是使用者 UI／UX 驗收。跨瀏覽器、實體觸控、完整無障礙與正式 SSE 尚未驗證。此輪沒有提交、推送、模型推論、重新評估或修改正式產品。
- 前進判斷為停止在原型審查，待使用者回覆再安排正式實作。

目前階段與前進判斷（2026-11-25，Phase 1.5 高保真視覺原型）：設計探索與隔離原型驗證完成，方案送使用者審查。使用者已確認目標、受眾、248 題預設、語言／主題與資料邊界。

- 最小產出與證據為 [原型與設計比較](design/rag_observability_visual_prototype.md) 和 [瀏覽器驗證紀錄](validation/2026-11-25-rag-visual-prototype.md)。原型在 `web/prototypes/rag-observability/`，Chrome 取得 41 張畫面，本機存 `data/review/rag-visual-phase-1-5/`。主流程、資料範圍、PDF 兩頁標亮與返回焦點／捲動已驗證。原型型別、Vitest 23 項及正式 build 通過。
- 未達條件是使用者選版與產品驗收，另列未做的實機、跨瀏覽器與朗讀測試。維持正式入口與歷史資料，沒有變更 API、觸發模型、提交或推送。
- 前進判斷為完成 Phase 1.5 設計交付後停止，下一步由使用者檢視 A／B／C 並選定方向。

目前階段與前進判斷（2026-11-25，RAG 可觀測性 UI／UX 重設計）：使用者授權 Discovery、現況審查與設計規劃。探索完成，資訊架構、設計與測試規劃送審。主來源為 [UI／UX 重設計規劃](design/rag_observability_ux_redesign.md)，使用者已確認的方向與範圍見 [brief](brief.md)。

- 最小產出與證據：以本機 `c39ec85` 對照前端、OpenAPI／FastAPI 與已版控評估 JSON。唯讀檢視四頁，評估頁有六個二級標題、八張表、顯示 +5.35，未觸發查詢或生成。四個競品採官方來源查證，無法直接操作或驗證的部分列於 Benchmark。核對 12 項交付、11 個建議、10 條候選驗收、文件內部連結與線框用數字。
- 未達條件：主要受眾、首頁與預設資料版本、設計方向、完整雙語及首批實作未確認。完整歷史逐題與證據映射仍需另行核對；本輪沒有重跑產品測試或 CI。未修改正式功能、未啟動模型、未提交或推送。
- 前進判斷與下一個動作：等待使用者確認提案第 12 節的三項決策，再定首批範圍與正式驗收條件。

目前階段與前進判斷（2026-11-25，全端化第 4 階段，PR #44 交付）：使用者確認中、英文 README 的保留題成對差與 95% 信賴區間應與儀表板使用相同的兩位小數，並授權更新後合併。原提交 `c15ef60` 的 CI run `45555277926` 已通過。這次以版控的保留題彙總和儀表板同一套格式對照兩份 README，再以更新後提交的 CI 確認可合併。

- 本機核對兩份 README 與保留題彙總，243 題為 +5.35（+1.65～+9.05），248 題為 +5.65（+2.42～+9.68）。`npm.cmd --prefix web test` 23 項通過，`git diff --check` 通過。用無介面 Chrome 開啟 `#/eval`，確認兩組成對差與區間。另開啟 `#/kb/ipas/search`，用「差分隱私與同態加密的差異」、k=8 確認有返回檢索結果。
- 審查與交付完成。核對 `c39ec85` 的 README diff、評估彙總與第 4 階段測試證據，並確認 [CI run #91](https://github.com/Cheryl33990/ipas-learning-hub/actions/runs/45556238558) 的 `test-and-container` 與 `web` 都通過。依使用者授權以 merge commit 合併 [PR #44](https://github.com/Cheryl33990/ipas-learning-hub/pull/44) 到 `main`（`1ee287fa16cf3b2d6799f52c737810df1e16d65f`）。GitHub 確認已合併，且合併版本的兩份 README 均含更新後的區間。部署、使用者驗收與結案仍待各自確認。下一步等候第 5 階段指示。

目前階段與前進判斷（2026-11-25，全端化第 4 階段：檢索除錯頁與評估儀表板，開始）：第 3 階段已依使用者指示以 PR #43 merge 到 main（`66ea41e`），merge 前 CI 兩個 job 都通過；vLLM 已依指示停止（Exited 0）。第 4 階段範圍與儀表板資料來源（複製 243／248 題彙總進 examples）寫在 [brief](brief.md)，設計與測法見 [檢索除錯與評估設計](design/web-retrieval-eval.md)。branch `feat/web-retrieval-eval`。目前階段：設計與測試規劃完成，進入實作。

目前階段與前進判斷（2026-11-25，全端化第 4 階段，實作與本機驗證）：目前階段是「實作」，有可審查的 diff，尚未 commit。被測版本是 `feat/web-retrieval-eval`（基於 `66ea41e`）的未提交工作樹。

- **新增的彙總檔：** `examples/ipas/eval/heldout-summary-2026-11-18.json`，由 `data/evaluation/heldout-2026-11-18/summary.json` 與 `reparse-2026-11-18/combined.json` 的 `combined` 部分組成。另外加上 `meta.json` 的索引、模型、prompt 與程式版本，並在檔內記錄來源的 SHA-256。
  - 複製前已檢查：只有數字與試卷代號，沒有 12 字以上的連續中文，也沒有題目或選項原文；逐題的 `before_after` 與 `rerun_cases` 沒有複製。
  - 與 README 一致：243 題 BM25／向量／混合分別為 81.9%／84.0%／87.2%，248 題為 82.3%／83.5%／87.9%。
  - 成對差的原始值是 0.0535（CI 0.0165～0.0905）。README 四捨五入寫成 +5.3（+1.7～+9.0），所以儀表板改用兩位小數顯示 +5.35（+1.65～+9.05），避免兩邊看起來不一致；Vitest 也直接鎖住原始值。
- **前端新增：**
  - `lib/align.ts`（三欄對齊）、`lib/evalData.ts`（匯入 examples JSON 的型別守衛、彙總與格式化）；
  - `pages/SearchPage.tsx`、`EvalPage.tsx`、`ChunkInspector.tsx`（由引用面板抽出共用）；
  - 路由 `#/kb/<kb>/search?q=&k=`、`#/eval`，導覽列加上「檢索除錯」「評估」；
  - `vite.config.ts` 的 `server.fs.allow` 只開放 `examples/ipas/eval`。
  - 後端與 `web/openapi.json` 都沒有改。
- **自動檢查：** Vitest 23 passed（新增三欄對齊、儀表板數字等於 README／evaluation.md、缺欄位時明確失敗、搜尋路由）；typecheck 與 build 通過；pytest 232 passed、8 skipped。
- **實際操作：** serve 用 `--store file`、hybrid、索引 `ce5090f4da27…`；Vite 5173；headless Chrome＋DevTools Protocol。
  - 檢索除錯頁問「差分隱私與同態加密的差異」，k=8：
    - 三欄各 8 筆，chunk_id 序列與直接呼叫 `/api/kb/ipas/search` 完全相同；
    - BM25 與向量重疊 4 個；
    - BM25 第 3 名 `subject2:3-47:1` 只在 BM25 出現，也沒有進入 RRF 前 8 名；
    - 點選後開啟 PDF 第 53 頁，顯示「PDF 上完全對位」。
    - 操作中修正：點選後的 PDF 用直排版面，在寬畫面上被放得太大，改成左右並排。
  - 評估儀表板：六個區塊都顯示，沒有錯誤。243 題表格逐欄等於 evaluation.md（BM25 199／5／37／0／2、81.9%、77.0%、21／30 ms、6.8／10.4 s），合成負例被模型標出 67.0%、被字詞核對標出 54.3%。
    - 操作中修正：檢索測試集最後一欄原本寫「完整題數差」，實際是完整率差（百分點），已改名。
- **未驗證：** 實際的滑鼠懸停（只用程式點選）、沒有向量時的單欄畫面、深色模式與手機寬度。

目前階段與前進判斷（2026-11-25，全端化第 3 階段：聊天頁與引用面板，開始）：第 2 階段已依使用者指示以 PR #42 merge 到 main（`b8a1ec0`），merge 前 CI 兩個 job 都通過。第 3 階段範圍與驗收方式（記憶體內紀錄、替身串流＋真實 vLLM）由使用者確認，寫在 [brief](brief.md)。設計與測法見 [網頁聊天頁設計](design/web-chat.md)。branch `feat/web-chat`。目前階段：設計與測試規劃完成，進入實作。

目前階段與前進判斷（2026-11-25，全端化第 3 階段，實作與替身驗證）：目前階段是「實作」，有可審查的 diff，尚未 commit。被測版本是 `feat/web-chat`（基於 `b8a1ec0`）的未提交工作樹。

- **新增：**
  - `ipas_hub.devllm`：替身 LLM，只用標準函式庫，只綁 127.0.0.1。
  - `web/src/lib/sse.ts`、`lib/chat.ts`、`api/chat.ts`、`pages/ChatPage.tsx`、`CitationPanel.tsx`。
  - 頁面元件抽成 `PagePanes.tsx`，頁面檢視與引用面板共用。
  - 後端 API 沒改，`web/openapi.json` 不變。
- **自動檢查：**
  - pytest 232 passed、8 skipped（新增 `tests/test_devllm.py` 7 個，含接上真正的 `cli.chat_stream` → `rag.answer` 時，正常與 retry 的事件順序）。
  - ruff、`cli openapi --check`、demo 通過。
  - Vitest 16 passed（新增 SSE 解析：任意位置切開、註解、`\r\n`；狀態轉換：正常、retry 清草稿、error 後忽略、停止）。
  - 前端 typecheck 與 build 通過。
- **替身 LLM 實際操作：**
  - 環境：serve 用 `--store file`，索引 `ce5090f4da27…`（hybrid），`--web none`，profile iPAS，`LLM_BASE_URL=http://127.0.0.1:8009/v1`；替身 `--delay 0.03`；`npm run dev`。
  - 操作方式：用 headless Chrome＋DevTools Protocol 腳本（session scratchpad 的 `cdp_chat.mjs`）填問題、按送出、每 0.5 秒記錄階段、點第一個引用並截圖。
  - 正常：檢索 1.0 s → 第一段草稿 2.5 s（灰色、標明未經檢查）→ 檢查與完成 6.9 s；`[教材1]`、`[教材2]` 可點。引用面板顯示來源、字詞核對（替身是合成句，所以標記重疊低，符合預期）、模型核對「直接支持」、PDF 第 172 頁標亮與「PDF 上完全對位」。
  - retry：3.1 s 丟棄第一份草稿，顯示原因「引用了 evidence 中不存在的 id：dev:0-0:9」，重新生成，8.9 s 完成，標示修正 1 次。
  - 失敗（替身回 HTTP 500）：0.1 s 結束，顯示「⚠ 無法產生有依據的解答…HTTP 500」，沒有顯示成回答。
  - 三題在同一個分頁依序保留，確認紀錄留在記憶體。
  - 操作中修正：引用面板把重疊比例重複顯示了兩次。
- **真實 vLLM（使用者 2026-11-25 同意後執行）：**
  - 資源：啟動前 GPU 可用 14,095 MiB、RAM 17.5 GB。只看這次啟動的 log（`--since StartedAt`）：兩個 shard 6.36 秒載完，出現 `Application startup complete`。載入後 RAM 剩 3.0 GB，所以 serve 用 `--method bm25`（不載入 bge-m3）、`--web none`、iPAS profile、預設開啟模型核對。
  - 同一題「請問差分隱私跟同態加密的差異」：
    - 第 1 題（vLLM 啟動後的第一個請求）：草稿從 0.8 s 開始，28.9 s 以 `error`「模型回覆超過長度上限而被截斷」結束。畫面正確顯示失敗警示，沒有顯示成回答。
    - 第 2 題：草稿 0.6 s → 檢查 6.7 s → 完成 8.0 s，supported，5 句。`[教材1]` 被 3 句引用，字詞重疊 0.96／0.83／0.31，模型核對都是直接支持；PDF 第 172 頁完全對位。
  - 截斷原因的排查：用完全相同的 prompt（同樣 BM25 前 5 段、iPAS profile）直接對 vLLM 交替送非串流與串流各 2 次。4 次都是 `finish=stop`、344 tokens、696 字、5 句，而且四次輸出逐字相同。所以串流本身不會改變輸出。
  - 兩次截斷（第 1 階段那次與這次）都發生在 vLLM 啟動後的第一個請求，後續同題都正常。推測與首次請求時的 kernel 初始化有關，但只有 2 次觀察，沒有驗證，不下結論。暫時的做法：截斷時以 `error` 結束、不顯示成回答，已經是現有行為。
- **未驗證：**
  - 外部（維基）引用的面板，這次用 `--web none`。
  - 「停止顯示」按鈕的實際點擊。
  - 深色模式與手機寬度。

目前階段與前進判斷（2026-11-25，全端化第 2 階段：前端骨架、文件總覽、PDF 與片段並排，開始）：第 1 階段已依使用者要求以 PR #41 merge 到 main（`25ff89a`）；merge 前確認 CI 每一步都成功（pytest 233 passed，含 pg）。第 2 階段範圍、標亮方式（解析文字精確標，PDF 盡量標並明寫對不上的片段）與測試範圍（本階段最小 CI＋Vitest）由使用者確認，寫在 [brief](brief.md)。設計與測法見 [網頁前端設計](design/web-ui.md)。branch `feat/web-skeleton`。目前階段：設計與測試規劃完成，進入實作。

目前階段與前進判斷（2026-11-25，全端化第 2 階段，實作與本機驗證）：目前階段是「實作」，有可審查的 diff；尚未 commit。被測版本是 `feat/web-skeleton`（基於 `25ff89a`）的未提交工作樹。

- **依賴與授權：** 版本都固定為精確版本。TypeScript 用 5.9.3，因為 openapi-typescript 要求 ^5。lock 內有 3 個套件不在 MIT／BSD／Apache 類別：lightningcss（MPL-2.0）、argparse（Python-2.0）、type-fest（MIT OR CC0）。都只在開發與建置時用到，使用者 2026-11-25 同意接受，已記入 THIRD_PARTY_NOTICES。pdf.js 只提供 CMap，不帶 standard_fonts（含 SIL OFL）與 wasm。
- **本機環境注意：**
  - 本機 Node 是 v25，不在 Vite 宣告支援的版本內，會出現 EBADENGINE 警告；CI 用 Node 24。
  - Windows 上在小寫磁碟代號的工作目錄（`c:\...`）執行 Vitest，會載入兩份模組，報錯「Vitest failed to find the current suite」。改到 `C:\...` 執行就正常；CI 的 Linux 不受影響。
- **自動檢查：** Vitest 8 passed（片段切分、PDF 比對、路由；先寫測試，第一次跑有 1 個失敗：同一文字項目內隔著空白時標亮斷開，修正後全過）。`npm run typecheck`、`npm run build` 通過；`gen:api` 重新產生後雜湊不變。
- **實際操作中找到並修掉的問題：**
  1. react-pdf 11 用 `use()` suspend，頁面沒有 Suspense 邊界時，React 會停在上一個畫面，整頁看起來卡在「載入中」。加了 Suspense 後修正。
  2. `new URL("pdfjs-dist/...", import.meta.url)` 在 Vite 不會轉換套件路徑，改用 `?url` 匯入 worker。
- **實際操作：** serve 用 `--store file`，索引 `ce5090f4da27…`（hybrid），port 8100；搭配 `npm run dev`（5173）。瀏覽器擴充功能沒有連上，改用本機 headless Chrome 加 DevTools Protocol 腳本（session scratchpad 的 `cdp.mjs`），量測時間用真實時間。headless 的 `--virtual-time-budget` 截圖模式碰到 pdf.js worker 不會推進，PDF 會一直停在載入中，不能當作畫面證據。截圖存在 scratchpad，含教材畫面，不進版控。
  - 總覽：五份文件的版本、SHA-256、頁數、片段數、PDF 頁範圍、勘誤（例如 intermediate1 已套用 19／19、intermediate2 未套用），都顯示「可開啟」。
  - intermediate2 PDF 第 172 頁（頁碼 6-34）：PDF 正確繪製；選取 `intermediate2:6-34:1` 時，右側解析文字與左側 PDF 標亮的範圍一致；兩個片段都是「PDF 上完全對位」。
  - 有勘誤的頁：subject1 p31 三段都是近似對位；intermediate1 p9、p25 與 intermediate3 p22 第 0 段近似、第 1 段完全對位。subject1 p31 的截圖顯示近似對位的範圍與右側選取片段一致。近似對位除了勘誤，也會因為項目符號字元不同而觸發（解析文字是「□」，PDF 文字層是「•」）。這次操作沒有遇到「無法對位」的實例。
  - 邊界情況：intermediate2 p182 顯示 404「頁碼超出範圍…最後一頁是 PDF 第 181 頁」，並提供回到第 181 頁的連結；p1 顯示「此頁沒有納入索引的文字」；`#/kb/ipas/chunks/intermediate2:6-34:1` 轉到 p172 並選取該片段；不存在的片段與未知 kb 都顯示 404 訊息。
  - 沒有 PDF 與舊索引：用 `data/test-tmp/web-missing/` 的合成索引，另開 serve 8101 與 Vite 5174。總覽顯示「沒有相符的檔案」「舊索引未記錄」；頁面顯示「本機沒有與索引雜湊相符的 PDF」；兩段重疊內容故意不一致的合成片段，退回「只列文字、不標亮」；沒有 PDF 頁的文件顯示「此索引沒有記錄這份文件的 PDF 頁」；它的片段跳轉顯示文字並說明無法開到對應頁。測完已關閉 8101、5174 與偵錯用 Chrome。
- **未驗證：** 實際滑鼠點擊、捲動與翻頁操作（只用網址直接進入各狀態）；深色模式；手機寬度；建置後的 `dist/` 由後端提供（第 5 階段）。
- **下一步：** commit、推送、開 PR，CI（含新的 web job）通過後依使用者指示 merge；之後是第 3 階段（自製聊天頁）。

目前階段與前進判斷（2026-11-25，全端化第 1 階段：後端 API 化，實作與本機驗證）：目前階段是「實作」，已有可審查的 diff；尚未 commit、推送或開 PR。被測版本是 branch `feat/fastapi-api`（基於 `37d28b9`）的未提交工作樹。

實際測試結果（皆為本輪實跑；本機預設 tmp 有權限錯誤，pytest 一律加 `--basetemp <scratchpad>`）：

- 重構前先錄 `search()` 特性測試（4 個），用舊程式跑通過後才重構，重構後仍通過。
- `uv run pytest`（沒有 `PG_TEST_DSN`）：225 passed、8 skipped。基準 `37d28b9` 是 200 passed、7 skipped。`tests/test_server.py` 原有測試未修改，全部通過。
- 接 pg：臨時 pgvector 容器 `ipas-pgtest`（`pgvector/pgvector:0.8.6-pg17`＋CI 同一 digest，127.0.0.1:5439，`--rm`，只有合成資料），`PG_TEST_DSN` 指向它，結果 233 passed、0 skipped。新的 pg 觀測 API 測試第一次失敗，原因是測試的查詢向量沒有正規化：pg 算餘弦，檔案索引算內積。正式 encoder 都以 `normalize_embeddings=True` 輸出，所以改的是測試 fixture，斷言沒有放寬。該容器之後已停止並自動刪除；要重跑需重建。
- 容器：`docker build --target test`，容器內 225 passed、8 skipped；`--target runtime` 建置成功，`--network none … --help` 正常，映像內可匯入 fastapi／uvicorn。`docker compose --profile llm --profile ui --profile db --profile serve config --quiet` 通過。
- `ruff check`、`ruff format --check` 通過；`python -m ipas_hub.demo` exit 0；`cli openapi --check` 一致。
- 只裝核心依賴的 venv（uv 0.9.11 `--no-dev`，只有 numpy、pypdf）跑示範：第一次失敗，因為 `demo.py` 從 `server` 匯入 `failure_text`，而 `server` 改為依賴 fastapi。已把不依賴框架的 OpenAI 格式與失敗訊息移到 `openai_compat.py`（`server` 轉匯出原名稱），重跑通過；CI 也加了同一步驟。

curl 端點紀錄。服務是在本機啟動的 `cli serve --store file`，索引 `ce5090f4da27…`（五科，bge-m3，1389 片段），參數 `--web none --no-verify --profile examples/ipas/profile.json --port 8123`，`HF_HUB_OFFLINE=1`。當時 vLLM 沒有啟動。腳本與回應存在 session scratchpad 的 `curl_check.sh`、`curl-out/`，不進版控，也不在此轉錄教材原文。

- `GET /` 200 HTML；`GET /v1/models` 200，回傳 `rag`。
- `POST /v1/chat/completions`：非串流 200，因 LLM 無法連線，回傳「⚠ 無法產生有依據的解答」警示（既有行為）。串流 200 `text/event-stream`，區塊依序為 `: keepalive`、兩個 data chunk、`data: [DONE]`。
- `GET /api/kb` 200：kb `ipas`、method hybrid、5 文件、1389 片段、400／300、bge-m3 revision `5617a9f6…`。
- `GET /api/kb/ipas/docs` 200：五份文件的版本、SHA-256、頁數、片段數、PDF 頁範圍、勘誤筆數與套用數（例如 intermediate1 19／19、intermediate2 not_applied 0）、`pdf_url`。
- `GET …/docs/subject1/pages/5` 200：label 1-1，一個片段 `[0, 307)`。`GET …/chunks/intermediate2:6-34:1` 200：範圍 `[300, 688)`，與前段重疊 `[300, 400)`，所在頁是 PDF 172。
- `POST …/search` 200：bm25／vector／fused 各 5 名，含分數。
- `GET /files/subject1.pdf`（Range 0-15）206，帶 `application/pdf`、`inline`、`nosniff` 標頭。
- `POST /api/chat` 200 SSE，事件為 `retrieval` → `error`（LLM 無法連線）。
- `GET /api/openapi.json` 200，與 `web/openapi.json` 相同。
- 錯誤情況：未知 kb 404、不存在的 chunk 404、頁碼 71（超出 subject1 最後一頁 70）404、頁碼 0 422、`k=21` 422、`/api/chat` 未知模型 400、未知路徑 404、`PUT /files` 405。
- 注意：Windows Git Bash 的 `curl -d` 會把中文參數轉成 cp950，伺服器因而回 400「utf-8 codec can't decode」。這是用戶端編碼造成的；改用 UTF-8 檔案加 `--data-binary @檔案` 就正常。

真實 vLLM 端到端串流（2026-11-25 約 12:15，使用者同意後執行）：

- 啟動前條件：GPU 可用 14,542 MiB（≥ 10.5 GB）、主機可用 RAM 16.9 GB（≥ 16 GB）。Docker／WSL2 上限仍是 15.2 GiB，沒有 `.wslconfig`。
- 啟動：`docker compose --profile llm up -d vllm`。只看這次啟動後的 log（`docker logs --since <StartedAt>`）：兩個 shard 在 6 秒內載完（`Loading weights took 6.11 seconds`），KV cache 6,608 tokens，出現 `Application startup complete`。
- 注意：沿用的容器保留了 11-17 的舊 log，不加 `--since` 會誤判已就緒。
- 載入後主機可用 RAM 降到約 3.4 GB。為了不再載入 bge-m3，serve 改用 `--method bm25`，其他參數同上方 curl 紀錄。這次驗證的是串流，與檢索方法無關。
- 同一題（差分隱私與同態加密的差異），用 `scratchpad/stream_check.py` 測，事件時間由用戶端量測：
  - 第 1 次 `/api/chat`：`retrieval`（0.05 s，5 hits），之後 820 個 `draft`，從 0.69 s 送到 28.35 s，共 1126 字，最後以 `error`「模型回覆超過長度上限而被截斷」結束（`max_tokens` 1500）。草稿 19 句互不相同，沒有重複迴圈。截斷的拒絕與非串流相同，以 `error` 結束、沒有送出 `final`，符合設計。
  - 第 1 次之後的 `/v1` 串流：0.01 s 送 `: keepalive`，6.71 s 送兩個 data chunk 與 `[DONE]`，604 字。
  - 第 2 次 `/api/chat`：189 個 `draft`，從 0.64 s 到 5.81 s，6.45 s `checking`，6.46 s `final`（supported、textbook_only、repair 0、604 字）。
  - 第 2 次之後的 `/v1` 串流：0.00 s 心跳、6.47 s 資料，604 字，第一行與 `final` 相同（「狀態：有依據（只用教材）」）。
- 判讀：草稿確實邊生成邊送，`/v1` 輸出格式不變。兩次中有一次生成過長被截斷；只有兩個樣本，無法判斷是 vLLM 串流模式造成的，還是 temperature 0 下仍有的輸出變異，不另下結論。
- 未驗證：真實模型的 `retry` 路徑（兩次都沒有觸發）、混合檢索下的 `/api/chat`、逐字比對 `final` 與 `/v1` 全文（實測只比了長度與第一行；完整相等由 `test_cli_chat_stream_drafts_then_checks_and_final_text_matches_v1` 以替身模型驗證）。
- 收尾：已 `docker stop` vLLM（Exited 0，保留容器），並結束本機 serve。

下一步：commit、推送 branch、開 PR（不 merge），以 PR 上的 CI 結果為準；接著是第 2 階段（前端骨架、文件總覽、PDF 與片段並排）。草稿過長截斷是否與串流有關，可在第 3 階段聊天頁時以更多題目觀察。

目前階段與前進判斷（2026-11-25，全端化第 1 階段：後端 API 化，開始）：範圍變更由使用者 2026-11-25 確認，已寫入 [brief](brief.md)。SSE 設計由使用者選定「`/v1` 契約不變，新增 `/api/chat` 串流」，記在 [ADR-001](decisions/ADR-001-fastapi-and-vite-react.md)。介面與測法見 [可觀測性 API 設計](design/observability-api.md)。目前階段是「設計與測試規劃」完成，進入實作。branch `feat/fastapi-api`，基於 `37d28b9`。基準：`uv run pytest --basetemp <scratch>` 200 passed、7 skipped；本機預設 tmp 有權限錯誤，要指定 `--basetemp`。新依賴（fastapi MIT、starlette BSD-3、uvicorn BSD-3、opentelemetry-api Apache-2.0、annotated-doc MIT）都在允許的授權類別內，用 uv 0.9.11 鎖定（與 CI 同版）。下一步：先寫鎖定 `search()` 的特性測試，再改程式。

目前階段與前進判斷（2026-11-19，新手 RAG 報告）：開始以使用者既有分詞／關鍵字經驗為教學起點，完成條件為涵蓋切塊、embedding、混合檢索、品質與測試的完整可讀報告。收尾已交付單一 HTML 至 `C:\Users\jenny\Desktop\claude-code\reports\2026-11\2026-11-19_chunking-embedding-rag_beginner-guide.html`，來源草稿在忽略的 `data/report-build/`。以 37d28b9 及官方模型卡／研究核對內容，12 節、切塊示意、例子、參考來源與練習題齊全。HTML 編碼、導覽目標與來源／目的 SHA-256 一致已驗；Chrome 首屏截圖可讀，未逐段截圖或驗證列印分頁。首次 Chrome 渲染因沙箱 GPU 失敗，第二次本機 headless 渲染成功。本輪未重跑模型實驗。報告交付完成，產品品質及新機交接仍沿用既有待辦。

目前階段與前進判斷（2026-11-19，chunking 依據問答）：開始以 HEAD `37d28b9` 的切塊程式、設計及既有比較確認數值來源；收尾查閱 Bhat 等人 2025（arXiv:2505.21700）與 Qu 等人 NAACL 2025（2025.findings-naacl.114）。紀錄未提供最初 400／300 由特定論文推導的依據；現有小樣本對照支持保留，精確最優值、其他資料及端到端品質效益仍待驗證。本輪只核對既有結果，未重跑實驗。問答可交付，後續沿用既有品質及交接事項。

目前階段與前進判斷（2026-11-19，RAG 技術問答，收尾）：核對 `guide.py`、`knowledge.py`、iPAS 來源設定、測試與評估紀錄。說明頁內 400／300、BGE-M3 與 E5 成本／品質對照、檢索證據與回答評估、pytest／pgvector／CI／端到端驗證。沿用已記錄的實驗，本輪未重跑；小樣本及引用品質的驗證缺口仍在。問答可交付，後續沿用既有交接及品質驗證事項。

目前階段與前進判斷（2026-11-19，RAG 技術問答，開始）：以 HEAD `37d28b9` 確認目前切塊、embedding 選型、RAG 品質證據與工程測法。

目前階段與前進判斷（2026-11-19，面試官視角審查，收尾）：審查 HEAD `37d28b9` 的 README、RAG／索引／HTTP 程式、評估、CI 設定及交接紀錄。Windows 既有 Python 3.14.7 `.venv` 實跑六個離線 demo 情境均符合預期，pytest 200 passed、7 skipped（未設定 `PG_TEST_DSN`）。本輪未重跑 Docker、GPU、真實模型或新機安裝。主觀評分為本機 side project 8／10，可作面試作品；通用文件引用品質與陌生使用者從零交接仍待驗收，模型自身知識補充仍是候選。審查可交付，未進行產品驗收。建議下一輪優先由一名陌生使用者依手冊從零安裝、匯入自有 PDF、實際問答並點開引用，記錄卡點與修正。

目前階段與前進判斷（2026-11-19，面試官視角審查，開始）：以 HEAD `37d28b9` 的 README 為入口，核對已確認方向、實作、評估與交接。完成條件為有證據的評分及完成度判斷。

目前階段與前進判斷（2026-11-19，表格與簽名的受限解析及回退，探索收尾）：分支 `docs/handoff-validation`、HEAD `81088e7`。固定五段／2,000 字元測 13 道新題，啟用 6／13；分項核對加解碼 9／13、解析加回退 10／13，新增 F08，原 9 道無退步。核對基線 p50 1,389 ms，回放估算候選 1,166 ms。重播 C03／C09 均回退，10 道合成路由例符合 9 道；R05 附註拆出且失去欄位標記時仍誤放。結果見 [評估](../../evaluation.md#表格與簽名的受限解析及回退2026-11-19) 與 `data/evaluation/ipas-structured-fallback-20261119/`。pytest 200 passed／7 skipped（未設定 `PG_TEST_DSN`），Ruff 與 diff check 通過。探索可交付，按前一輪約定結束此候選的驗證，此路線無端到端測試，正式設定維持現況。若未來能保留附註與表格的結構關聯，再用 R05 檢查。引用盲判待獨立擴充。

目前階段與前進判斷（2026-11-19，表格與簽名的受限解析及回退，開始）：使用者同意接續第一批。分支 `docs/handoff-validation`、HEAD `81088e7`，保留六份本機文件變更。固定五段及 2,000 字元，重新測多版本及後置條件，並凍結新手冊。比較上一輪分項核對與僅在範圍、欄位、格式都吻合時直接解析的流程，量啟用、誤放、既有正確答案及耗時。結果再決定是否進端到端回歸。

目前階段與前進判斷（2026-11-19，規則子句與精確欄位定位，探索收尾）：分支 `docs/handoff-validation`、HEAD `81088e7`。固定五段／2,000 字元，重播 10 道舊題並測三份新手冊的 11 題。原模型擷取舊題 7／10、新題 3／11；子句解析首跑 9／10、10／11，修正簽名省略號後同資料重播 10／10、11／11。X04、M01／M02 找回，12 道合成邊界有 9 道符合；同段跨版本與後置限定條件仍有兩種誤放。人工提供問句範圍，無法推及一般問句。新題單次 p50 為子句解析 0.18 ms、模型擷取 157 ms、分項回答 1,364 ms。證據在 `data/evaluation/ipas-default-clauses-20261119/`，見 [回答評估](../../evaluation.md#規則子句與精確欄位定位2026-11-19)。pytest 200 passed／7 skipped（未設定 `PG_TEST_DSN`），Ruff 和 diff check 通過。最小探索產出可交付，現有證據不足以切換。下一步以原文表格列及簽名的結構關聯限制解析啟用，驗證多版本、附註及回退後的作答。正式設定、提交、PR、部署與品質驗收另列。

目前階段與前進判斷（2026-11-19，規則子句與精確欄位定位，開始）：使用者同意接續。分支 `docs/handoff-validation`、HEAD `81088e7`，保留六份本機文件變更。以 X04、M01／M02 及兩道解碼誤放例回歸，另凍結新手冊，固定五段／2,000 字元。比較原規則擷取與直接讀取明示規則子句，量有據值、錯誤範圍、反證與耗時。正式配置另行決定。

目前階段與前進判斷（2026-11-19，明示預設規則擷取與反證，探索收尾）：分支 `docs/handoff-validation`、HEAD `81088e7`。原五段重播 N03、N10、X04，另測三份官方手冊的 10 題。範圍版修正 N03、N10，仍漏擷取 X04 的 9 天及 PostgreSQL 兩題的 5432。舊分項回答文字新題 10／10、加原解碼 8／10，範圍版 8／10。舊解碼兩題失分可用摘錄標題換行重播復原。擷取 p50 0.30 秒，舊核對 1.45 秒。固定編號診斷揭露版本前綴與同句不同條件兩處誤放，未併入主試跑。產出見 [回答評估](../../evaluation.md#明示預設規則擷取與反證2026-11-19) 及 `data/evaluation/ipas-explicit-default-20261119/`。pytest 200 passed／7 skipped（未設定 `PG_TEST_DSN`），Ruff 與 diff check 通過。可交付探索，正式採用證據不足。下一步檢驗確切版本、完整欄位與同一規則子句的值，並以多份新手冊回歸。正式設定、提交、PR、部署與品質驗收另列。

目前階段與前進判斷（2026-11-19，明示預設規則擷取與反證，開始）：使用者同意接續。分支 `docs/handoff-validation`、HEAD `81088e7`，保留六份本機文件變更。以 N03、N10、X04 的原五段重播，另凍結不同官方手冊的確認、反證及跨實作題。每題仍限五段／2,000 字元，比較同次回答與先擷取適用實作、未設定條件及值再比對。正式設定另行決定。

目前階段與前進判斷（2026-11-19，範例與實作預設的分項核對，探索收尾）：分支 `docs/handoff-validation`、HEAD `81088e7`。完成 A06／A07、11 道新教材和 4 道合成手冊題，固定五段／2,000 字元。候選修正 A07，保住 A06。新教材有據通過均 2／5，缺據明確判不足由 5／6 降為 3／6，N10 通過解碼並誤稱工具一定採用教材建議；答案合宜由 7／11 降為 5／11。合成 X03 答覆改善，X04 仍拒絕使用已明載的 9 天預設反證 4 天。單次核對 p50 2.36 秒降至 1.54 秒。本機最小交付為 [結果](../../evaluation.md#範例與實作預設的分項核對2026-11-19) 與 `data/evaluation/ipas-default-intent-20261119/run-03/`，失敗與中止的先導試跑另有保留。pytest 200 passed／7 skipped（未設定 `PG_TEST_DSN`），Ruff 與 diff check 通過。可交付探索結果，候選未達採用證據。下一個可驗證動作是先擷取實作、未設定條件及明示值，再比對題述值，使用 N03、N10、X04 與新手冊對照。正式設定、提交、PR、部署與品質驗收另列。

目前階段與前進判斷（2026-11-19，範例與實作預設的分項核對，開始）：使用者同意接續。分支 `docs/handoff-validation`、HEAD `81088e7`，保留六份本機文件變更。以 A06／A07 回歸及未用於調整的教材配對題，固定五段／2,000 字元比較上一輪條件式核對與分項核對。逐筆保存問句意圖、引用、候選答案與耗時，另驗證明示預設及原回答保留。正式設定另行決定。

目前階段與前進判斷（2026-11-19，預設題路由與相鄰名稱補證，探索收尾）：分支 `docs/handoff-validation`、HEAD `81088e7`。固定五段／2,000 字元完成七道新教材與六道合成題。各方案保住教材有據 4／4，均放行核採樣實作預設缺據的 A07。條件式核對攔下合成 S12，保住 S16 範例證據，但原回答未重寫。補名救回 S13；固定編號壓力測試顯示只看前句會誤接兩例，加入承接語仍誤放雙名稱的歧義代詞。追加六道句型測試錯四道。條件式核對 p50 1.98 秒，比原提示多 45 ms。逐筆證據及重跑程式在 `data/evaluation/ipas-conditional-gate-20261119/`，見 [回答評估](../../evaluation.md#條件式預設判準與相鄰名稱補證2026-11-19)。pytest 200 passed／7 skipped（未設定 `PG_TEST_DSN`），Ruff 與 diff check 通過。可交付本機探索，現有證據不足以選定方案。下一步以 A06／A07 回歸與新教材配對題驗證按「教材範例、實作預設、教材能否確認」要求對應引文。正式設定、提交、PR、部署與品質驗收另列。

目前階段與前進判斷（2026-11-19，預設題路由與相鄰名稱補證，開始）：使用者同意接續；分支 `docs/handoff-validation`、HEAD `81088e7`。先凍結教材新題、合成對照與五段／2,000 字元。比較原提示、全部套用與條件式套用，並測相鄰補證的保留率及跨主題誤接。逐題保存判定與耗時，正式配置另行決定。

目前階段與前進判斷（2026-11-19，預設值明示與同來源編號合併，探索收尾）：分支 `docs/handoff-validation`、HEAD `81088e7`，完成 13 題固定證據交叉比較。C05 的九個有效編號歸於四個原片段，合併後保住原有據答覆。合成兩道只列選項的門檻誤放行由 2／2 到 0／2，兩道明示預設均保留。新教材三道缺據均原已拒答，兩種解碼下有據保留為原提示 3／4、預設明示 2／4。J04／J05 的同片段前句補名為事後診斷，兩題恢復，未合併計分。可交付本機結果，正式採用證據仍不足。下一步只對明確預設題套用判準，並在獨立新題檢查同片段相鄰名稱補證。見 [回答評估](../../evaluation.md#預設值明示與同片段證據合併2026-11-19)，原始輸出與腳本在 `data/evaluation/ipas-default-span-20261119/`。pytest 200 passed／7 skipped（無 `PG_TEST_DSN`），Ruff 與 diff check 通過。正式配置、提交、PR、部署及品質驗收另列。

目前階段與前進判斷（2026-11-19，預設值明示與同來源編號合併，開始）：使用者同意接續。分支 `docs/handoff-validation`、HEAD `81088e7`，保留既有文件變更。凍結新題、原題重播和同一五段／2,000 字元。規則交叉比較預設值判準與編號解碼，檢查過量、無效及重複編號、有據與缺據。教材案例與合成控制分開計分，結果以逐題證據、耗時和重跑腳本交付，正式配置另行決定。

目前階段與前進判斷（2026-11-19，同名缺功能與別名獨立驗證，探索收尾）：分支 `docs/handoff-validation`、HEAD `81088e7`。固定五段／2,000 字元完成 16 題 × 兩種回答提示。原有據各 6／6，現行／候選提示無據作答 2／1。名稱門檻均未攔，功能門檻各攔 2／2、1／1，但兩組均誤擋有據的 C05。C07 同名缺預設的兩份 pandas 回答被程式攔下，模型原判仍把選項當預設。事後追加預設判準可改正該判讀，C05 的多編號格式仍未解。小寫與 DVC 教材別名有據題通過，中文自造名稱 C15 仍漏擷取。證據與重跑方式見 [回答評估](../../evaluation.md#同名缺功能與別名的新題對照2026-11-19)，原文和逐題輸出在 `data/evaluation/ipas-gate-challenge-20261119/`。pytest 200 passed／7 skipped（無 `PG_TEST_DSN`），Ruff 與 diff check 通過。成果可交付，仍留在探索。下一步在新例驗證預設值的明示要求與按來源合併編號。正式配置、提交、PR、部署與品質驗收另列。

目前階段與前進判斷（2026-11-19，同名缺功能與別名獨立驗證，開始）：使用者同意接續。分支 `docs/handoff-validation`、HEAD `81088e7`，保留既有本機文件變更。先凍結含同名但功能缺據、中文及全小寫名稱、教材證明別名的測試題。每題固定五段與 2,000 字元，量原提示、候選提示與段落編號門檻的差異。逐題核對漏攔、誤擋、耗時與驗證範圍，正式配置另行處理。

目前階段與前進判斷（2026-11-19，具名證據門檻與漏報，探索收尾）：分支 `docs/handoff-validation`、HEAD `81088e7`。固定五段／2,000 字元完成 18 題第一版、22 題拆開名稱擷取版及五題事後診斷。第一版在 t30 理由辨認缺據，仍誤報不適用；拆開後攔下該無據作答。十道新題原有五個有據回答，字面門檻保留四個，要求引文保留三個，五個原拒答都維持。用教材縮寫對照和段落編號在事後救回 K8s、SHAP，未在新題重驗。全小寫和中文名稱仍未檢出。結果可交付，留在探索。下一步找名稱出現但功能缺據、且原模型會硬答的新例，與有據的別名及中文名稱對照。見 [回答評估](../../evaluation.md#具名功能的證據門檻2026-11-19)，本機證據與重跑檔在 `data/evaluation/ipas-named-evidence-20261119/`。pytest 200 passed／7 skipped（無 `PG_TEST_DSN`），Ruff 與 diff check 通過。正式配置、提交、PR、部署與品質驗收另列。

目前階段與前進判斷（2026-11-19，具名證據門檻與漏報，開始）：使用者同意接續；分支 `docs/handoff-validation`、HEAD `81088e7`，保留既有本機變更。先凍結同一五段／2,000 字元的回放與新題，分別量具名詞存在及功能／條件支持門檻，檢查 t30 核對漏報與可回答對照的誤拒。完成條件為逐題原始證據、判定、耗時與重跑腳本。正式設定另行決定。

目前階段與前進判斷（2026-11-19，共同重排與引用修正，探索收尾）：分支仍為 `docs/handoff-validation`、HEAD `81088e7`。在固定五段／2,000 字元完成 13 題 × 2 條件。重排保住 t05、t23 並找回 P07、F03，指定引文由 3／5 到 5／5（舊）、3／4 到 4／4（新）。有據作答由 3／5 到 4／5（舊）、新題均 3／4，拒答由 4／4 降至 3／4（t30）。新呼叫中位數約 459 ms。固定證據的引用修正在 F05 的 3 句成功，六句未解，t30 因原核對漏報未觸發。證據與重跑腳本在 `data/evaluation/ipas-rerank-20261119/`，摘要在 [檢索實驗](../../retrieval-experiments.md#三路共同重排2026-11-19) 及 [回答評估](../../evaluation.md#固定五段的局部引用修正2026-11-19)。pytest 200 passed／7 skipped（無 `PG_TEST_DSN`），Ruff 與 diff check 通過。結果可交付、仍留在探索。下一步在同一預算測具名證據門檻與引用核對的漏報觸發。正式配置、提交、PR、部署與品質驗收另列。

目前階段與前進判斷（2026-11-19，共同重排與引用修正，開始）：使用者同意接續，分支 `docs/handoff-validation`、HEAD `81088e7`，保留六份既有文件變更。先凍結實驗，使用原題、自由改寫和術語結果的同一候選池，比較原固定順位與共同重排，輸出仍限五段／2,000 字元。另以固定證據測弱引用的局部修正，保留已支持內容並檢查真正缺據情境。結果以逐題得失、延遲及可重跑腳本交付，正式配置另列。

目前階段與前進判斷（2026-11-19，三路候選與回答提示交叉比較，探索收尾）：分支 `docs/handoff-validation`、HEAD `81088e7`，既有文件變更保留。完成 14 題 × 4 條件，固定五段／2,000 字元。三路候選找回 t05、t23，舊可答有據由 1／4 增至 3／4，新可答由 5／5 降到 4／5（F05 引錯片段）。候選提示讓 t29、t30 在相同三路片段下由 0／2 增至 2／2 合理拒答。三道新缺據題四格皆合理拒答。三路查詢逐題多約 980 ms。P07 和 F03 的指定引文已在完整候選池，但被固定順位擠出五段。結果可交付，仍在探索。下一步在固定預算比較共同重排和引用核對後的局部修正。見 [檢索實驗](../../retrieval-experiments.md#三路候選與回答提示交叉比較2026-11-19) 與 [回答評估](../../evaluation.md#三路候選與兩種回答提示2026-11-19)，本機原始與重跑檔在 `data/evaluation/ipas-fusion-20261119/`。pytest 200 passed／7 skipped（無 `PG_TEST_DSN`），Ruff 與 diff check 通過。正式配置、提交、PR、部署及使用者驗收另列。

目前階段與前進判斷（2026-11-19，三路候選與回答提示交叉比較，開始）：使用者同意接續。分支 `docs/handoff-validation`、HEAD `81088e7`，保留六份既有文件變更。先凍結三路共用五段／2,000 字元的方法、舊例與新題。用現行混合與三路候選各搭配現行和候選提示，比較命中、核心有據、具名缺據拒答及耗時。結束條件為逐題成對輸出、可重跑腳本與比較摘要，正式配置另行決定。

目前階段與前進判斷（2026-11-19，第二輪品質缺口，探索收尾）：在 `docs/handoff-validation`、`81088e7` 完成三組凍結成對實驗及事後診斷。雙語術語候選救回 t05 與新題 G01，t23 仍在候選篩選落選。舊／新可答題核心有據均由 2／4 到 3／4，四道缺據題首跑合理拒答由 3 到 1，其中 G05 兩次輸入完全相同。固定證據的候選回答提示救回 t29／t30 的拒答，兩題正向對照維持有據，P07 補另一頁 ROC-AUC 才能同時引述方法和正負類區分。兩份新 NIST PDF 上混合與純向量皆答對 5／6 有據核心、拒答 2／2。最小產出見 [檢索實驗](../../retrieval-experiments.md) 與 [回答評估](../../evaluation.md)，逐題證據和重跑腳本在 `data/evaluation/ipas-glossary-20261119/`。pytest 200 passed／7 skipped（無 `PG_TEST_DSN`），Ruff 與 diff check 通過。研究結果可交付，仍留在探索。下一步做同一五段預算下的原題＋術語共同候選，以及更大一批正反例。正式配置、提交、PR、部署與品質驗收各自待決。

引用核對（真實教材九段已人工判讀）：作者 B01–B08 完全支持，B09 部分支持。原回覆、正規化欄位及系統結果分存。字詞核對標出 0／1、模型 1／1，兩者各在 8 段直接支持中警告 1 段，均無缺判。D02／D03 沿用原標籤與草案。可交付本批統計，真實弱支持只有一段，仍待擴充。下一步用不同問題收集數值、版本、條件與引用直接矛盾的樣本再盲判。

目前階段與前進判斷（2026-11-19，術語檢索與固定證據生成，開始）：使用者同意補上缺口。分支仍為 `docs/handoff-validation`，HEAD `81088e7`，保留既有六份未提交文件。探索使用既有 iPAS 索引與本機模型，以教材原文建立雙語術語候選，固定五段及 2,000 字元，比較現行混合、舊錯例及事前凍結的新題。生成另固定證據與原問題，測選對指標及具名功能拒答。最小交付是逐題檢索、回答、引用與耗時對照，正式設定與發布另行處理。引用盲判已請作者獨立判讀，人工結果待回填。

目前階段與前進判斷（2026-11-19，iPAS 改寫檢索，探索收尾）：在 `docs/handoff-validation`、`81088e7` 保留接手時六份文件修改。用 `ce5090f4…` 重新核對兩題的原 PDF 頁及分支前 20。固定五段／2,000 字元完成 17 題 × 4 方法的本機成對比較。兩種改寫找回 t23 並答出 7，t05 只有手動帶入已知術語的診斷找回。術語改寫新題核心有據作答 6／7，保留前三為 5／7，現行混合首跑 3／7、P06 同設定重試後 4／7。兩種改寫的逐題檢索增量中位數約 392／491 ms。退步見 P01、t30，純向量在 iPAS 沒救回舊錯例。可交付本機實驗，留在探索，尚無方案可選定。下一步以教材術語清單限制改寫候選，換一批新題驗證。結果與方法見 [檢索實驗](../../retrieval-experiments.md#ipas-改寫檢索成對試驗2026-11-19)。首跑、修復與重試證據在 `data/evaluation/ipas-paraphrase-20261119/`。pytest 200 passed／7 skipped（無 `PG_TEST_DSN`），Ruff 和 diff check 通過。正式配置、提交、PR、部署與使用者驗收仍為後續階段。

引用核對（探索，盲判材料可交付）：按逐項關鍵主張判準寫下 D02／D03 的校準草案，保留作者原判和系統輸出。9 段真實 iPAS PDF 回答的盲判表與判定鍵各自存放。尚待作者採用或調整判準及回填盲判，下一步再對照漏報、誤報與缺判。見 [回答評估](../../evaluation.md)。

目前階段與前進判斷（2026-11-19，iPAS 改寫檢索，開始）：分支 `docs/handoff-validation`、HEAD `81088e7`，與本機 `origin/main`（`f8b8032`）的 tree 相同。接手時有六份未提交文件，保留其內容。已確認探索範圍為重現 t05／t23、以固定五段與 2,000 字元比較可逆方法，舊例查回歸，新改寫題先凍結再跑，另量回答與延遲。既有紀錄支持原文已入索引，尚缺本輪重現及可比較輸出。先核對題意、支持原文與兩路排名，再凍結候選與新題；正式設定與 Git 操作另處理。

引用核對目前在探索，沿用作者 D01–D06 原判與系統判定。待完成 D02／D03 關鍵主張判準校準後，再準備真實 PDF 盲判資料。

目前階段與前進判斷（2026-11-19，六題獨立弱引用盲判完成）：以作者本輪 D01–D06 原始標籤與 D02／D04／D05 理由保存至 `distinct-human-author.json`，用既有系統輸出重算 `distinct-human-comparison.json`。字詞核對漏報 2／3，模型核對 0／3，兩者各警告 1／3 句作者標為直接支持（D03）。D02／D03 作為後續校準案例，保留原判。六題結果見 [回答評估](../../evaluation.md)，未重跑模型或變更正式程式。

目前階段與前進判斷（2026-11-19，弱引用盲判更正與補題）：作者更正 W01–W06 並指出重複題型。保存原版及更正版，重算 `weak-human-comparison-revised.json`：以更正版為準，兩種核對均 0／4 漏報、0／2 誤報，模型等級一致 5／6。W01 仍有作者與模型的等級差異。原表為兩個配對問題的六種條件；新增 D01–D06 六個不同問題、回答、證據，檢查題目唯一並先保存系統輸出。新表的真人判定尚待回傳；正式程式未改。

目前階段與前進判斷（2026-11-19，檢索漏段與弱引用核對，收尾）：以現行 `81088e7` 程式重現四道錯例，RFC R01／S05 完整證據在向量排名 3／1、混合均 13；iPAS t05／t23 在兩路前 20 均未入圍。用兩個獨立檔案索引、最多五段與 2,000 字元，凍結 6 道同文件新 RFC 題，開發題與新題分列。50 候選未提升，鄰段補回一題新 RFC。英文查詢與追加純向量探索均找回 RFC 舊例 2／2、新題 6／6 指定證據；同模型端到端答出舊例 2／2、新題 6／6，兩道無答案對照均拒答。現行混合也答出新題 6／6，其中兩題用到其他支持片段。純向量檢索中位數約 67 ms，英文改查約 629 ms，樣本及量測範圍詳見 [檢索實驗](../../retrieval-experiments.md)。iPAS 兩道仍未修復，正式參數未改。弱引用 W01–W06 合成盲判表、原系統結果與對照器已分開保存，待作者標註後計漏報。證據在 `data/evaluation/retrieval-followup-20261119/`。pytest 200 passed／7 skipped、Ruff 與 diff check 通過。下一步在獨立英文文件比較純向量與混合，以及依人工弱引用結果決定核對調整；未提交或部署。

目前階段與前進判斷（2026-11-19，檢索漏段與弱引用核對，開始）：使用者同意接續。先追蹤 RFC R01／S05 與 iPAS t05／t23 的片段與各分支排名。以相同上下文預算試候選；舊錯例為回歸，新題另行凍結。準備同句搭配不同強度證據的盲判材料，按作者判讀算漏報，保留程式行為及舊結果。

目前階段與前進判斷（2026-11-19，iPAS 短版引用盲判，收尾）：專案作者在本輪對話確認已閱讀 S01–S08，全部標直接支持。原樣保存至 `data/evaluation/real-pdf-guard-20261119/human-review-author.json`，以 `compare_human.py` 對照 `testset-v1-answer-20261119` 原始輸出，保存 `human-review-comparison.json`。字詞警告與模型核對均 0／8 誤報、無缺判；作者標註沒有弱支持樣本，漏報率不可估計。S04、S08 與前一輪 Codex 的部分支持判定不同，兩套判定各自保留。短版八句已完成；完整 113 句仍未全部人工判讀。摘要見 [回答評估](../../evaluation.md)。本輪為資料對照及文件更新，未修改正式程式或重跑模型。若要量漏報，下一步先定義直接支持的邊界，再納入人工確認的部分／不支持樣本。

目前階段與前進判斷（2026-11-19，真人盲判與真實 PDF 拒答比較）：RFC Editor 兩份 PDF 下載後核對 SHA-256，凍結 12 題（有答案／無答案各 6）、證據與評分方式，固定章節計畫 `b7089bdd…`、混合 Top 5 計畫 `1ff8b832…`、獨立實驗索引 `14ec7768…`。以 `81088e7` 程式（與 `origin/main` 的程式樹一致）、同一 qwen3-vl-8b-fp8 與通用 profile，現行／候選各跑兩條件，共 48 筆完成無錯誤。固定章節皆 6／6 正答核心、6／6 拒答；混合下皆 4／6 正答核心、6／6 拒答，R01 同頁未帶回關鍵片段、S05 漏適用範圍。候選較常指出缺少什麼，但這批無拒答或答對率提升。結果與取捨記 [回答評估](../../evaluation.md)，正式設定未改。短版 8 句材料及對照器在 `data/evaluation/real-pdf-guard-20261119/`，使用者表示可判讀（同日對話），尚待 S01–S08 判定；以人工測試輸入驗證對照器，未計為人工結果。pytest 200 passed／7 skipped（未設定 `PG_TEST_DSN`），Ruff 與 diff check 通過。真實 PDF 比較可交付；人工盲判收到後再與系統警告對照。

目前階段與前進判斷（2026-11-19，真人盲判與真實 PDF 拒答比較，開始）：使用者同意進行上一輪建議。準備短版盲判材料，保存真人判讀與模型輸出的區隔。另用未參與候選提示開發的實際 PDF 編題，先凍結文件版本、題目、證據與判準，再以相同證據及既有本機模型成對比較現行與候選提示；記錄回答、拒答、延遲與限制。正式服務設定維持，是否採用由後續證據決定。

目前階段與前進判斷（2026-11-19，PR #39 後品質缺口，收尾）：遠端 `main` 為 `f8b8032`，與本機已合併 head `81088e7` 的 Git tree 相同。對盲判材料先讀證據再對照原模型，Codex 抽查 4 題 9 句，5 句直接支持、3 句部分支持、1 句無引用，核對漏掉 3 句部分支持；非真人盲判。10 道 iPAS 舊題的改寫檢索對照，8 道有答案題原查詢／改寫／融合均 4／8 完整，t05／t23 未改善；改寫模型 p50 約 601 ms。10 道新合成題以固定證據及本機 qwen3-vl-8b-fp8 比較兩個提示，兩組有答案題均 5／5，無答案題回報不足從 4／5 到 5／5（狀態與內文的一致性）。正式配置尚無足夠獨立證據可變更。使用空白資料目錄與臨時 Docker AnythingLLM、新 Chrome 設定檔完成工作區建立、透過現有 `rag` 回答、點教材第 172 頁，臨時服務已停止；固定生成模型以新快取 dry-run 確認 13 檔約 10.6 GB，未下載或載入權重。模型知識補充的每次明確啟用方案記在 brief，待確認。原始證據集中 `data/evaluation/quality-followup-20261119/`，含教材截圖留在本機。pytest 200 passed／7 skipped（無 `PG_TEST_DSN`）、Ruff、diff check 通過。交付本輪診斷與交接補驗，未提交或部署。下一輪先完成真人逐句判讀及獨立真實文件成對試驗，另安排新手下載及載入實測。

目前階段與前進判斷（2026-11-19，PR #39 後品質缺口，開始）：使用者要求接續處理。先以現有回答樣本核對錯誤來源，再在不接觸正式配置的前提下比較查詢改寫與拒答提示。拒答比較使用新合成證據與題目，檢索探索標明使用既有開發案例。檢查完整新機驗收的環境，並整理模型知識補充的候選行為與驗收。人工標註、乾淨新機及正式模型政策仍分別記錄。

目前階段與前進判斷（2026-11-19，PR #39 後缺口盤點）：使用者回報已合併，核對遠端 `main` 已有同機兩層驗證紀錄。以合併文件、評估結果與 brief 盤點，引用支持度、拒答與改寫檢索仍需獨立判讀及新題比較；完整新機與 AnythingLLM 首次操作、原方向的模型知識補充模式也尚待驗證或設計。既有本機單人流程可作為完整作品展示。下一輪先人工盲判既有案例，再決定品質修正與驗證範圍。本輪為盤點，未重跑測試或調整程式。

目前階段與前進判斷（2026-11-19，交接驗證與評估口徑 PR）：使用者授權提交並開 PR，本批限雙語 README、文件導覽、交接清單、評估與進度紀錄。審查基底 `eb01d19`，核對 243／240 題口徑、同機兩層證據及未驗收範圍。暫存前重做文件連結、diff、Ruff、pytest 與離線示範檢查，確認只有文件進版控。以獨立分支提交後，由同一提交的 GitHub Actions 確認可審查，最終狀態記在 PR。合併與部署另行處理。

提交前驗證：本機 200 passed／7 skipped（未設定 `PG_TEST_DSN`），Ruff lint 與 29 檔格式檢查通過，六個離線情境符合預期，文件 90 個相對連結與錨點通過，`git diff --check` 通過。`data/` 沒有追蹤檔案。以上證據足以送審，PR 與 hosted CI 記錄為本輪交付依據。

目前階段與前進判斷（2026-11-19，同機兩層驗證，收尾）：獨立 clone `eb01d19`，沿用 CPython 3.14.7 與 uv 可執行檔，指定空白 `UV_CACHE_DIR` 與新 `.venv`，`uv sync --locked` 成功。`uv run --no-sync python -m ipas_hub.demo` 六個情境符合預期；以合成 Northstar PDF 和手冊的來源設定建索引 `8515ca96…`，BM25 首筆 `manual:2:0`，含 37 天、PDF 第 2 頁。第二層沿用該索引及既有 qwen3-vl-8b-fp8，以新 Chrome 設定檔、臨時測試聊天頁與 CLI RAG 端點提問。回答 37 天；點連結後 Chrome 截圖顯示第 2／3 頁與支持文字，HTTP 200、PDF 回傳逐位元一致。`period` 造成一次已知字詞誤報。一般沙箱無法啟動 uv，Chrome 子程序也因 GPU 權限中止，經核准的驗證命令重試通過。臨時服務已停止，既有模型與 RAG 端點都仍回 HTTP 200。原始輸出、截圖與重跑腳本位於 `data/evaluation/two-layer-20261119/`；摘要見 [新機交接驗收](../../handoff-check.md#同一台-windows-電腦的隔離實測2026-11-19)。同機兩層均可交付，完整新機／新手驗收、生成模型首次下載與 AnythingLLM 首次設定尚未執行。未部署或提交。

目前階段與前進判斷（2026-11-19，同機兩層驗證，開始）：使用者要求執行先前提出的兩層驗證。第一層以本機 HEAD 的獨立 clone、空白 Python 環境及空白套件快取開始，確認離線示範與自有文字型 PDF 能建索引、查詢、回傳正確頁碼。第二層沿用既有生成模型，使用獨立索引與臨時 RAG 端點，驗證新瀏覽器工作階段提問與 PDF 跳頁。按實際環境記錄重用項與替代路徑。

目前階段與前進判斷（2026-11-19，處理 side project 審查缺口，收尾）：雙語 README／evaluation 統一記錄 243 題含 3 題試跑，試跑原始 `rows.jsonl` 提供三個題 ID；排除九筆後用 `exam_eval.summarize` 重算，混合 209／240、BM25 196／240、差 +5.4 個百分點，保留原結果。以 `eb01d19` 的 CLI、本機 `.venv`、BGE-M3 快取、既有 qwen3-vl-8b-fp8，於空白資料目錄跑新合成 PDF、獨立索引及臨時 HTTP 服務，BM25／混合各五題。引用 PDF 位元組與頁碼核對通過；保留期限被延伸成刪除日期，且字詞警告誤標正確改寫。第一次測試腳本因 CP950 無法列印警告字元而中止，用 `-X utf8` 重跑。現有 UI、資料庫與模型未重建；`docker` CLI 在此 PowerShell 找不到、`uv` 執行被拒，沒有乾淨的第二台電腦／真人測試者。已交付 [新機交接驗收](../../handoff-check.md)。在 `data/evaluation/side-project-followup/` 保存隔離流程原始輸出、敏感度重算、30 題／113 句盲判材料及診斷。t05／t23 的前 5、10、20 筆仍缺完整證據；候選提示在 6 個已知案例讓 t29 拒答，其餘狀態一致，需新題驗證後才決定是否採用。pytest 200 通過／7 項 pgvector 略過，Ruff lint／format 與 diff check 通過。尚缺獨立新手乾淨新機驗收、真人逐句標註及候選提示的新題比較。本輪可交付文件與實驗，未提交、部署或宣告上述驗收通過。

目前階段與前進判斷（2026-11-19，處理 side project 審查缺口，開始）：使用者要求處理上一輪發現。涵蓋公開評估口徑、隔離環境重做與真人交接、回答品質與錯例驗證。先核對現有手冊與評估資料，再以空白目錄、獨立索引及既有本機模型驗證一個新文件流程，並保留被測版本、成功判準及未驗證的環節。正式檢索／拒答策略有待受控比較，先保留目前配置和舊結果。

目前階段與前進判斷（2026-11-19，首次閱讀者的 side project 審查，收尾）：以 `eb01d19` 查閱雙語 README、前一個合併差異、切塊／檢索／回答／HTTP 程式與評估紀錄。本機既有 `.venv` 實跑六個離線情境，均符合預期（腳本化模型）；pytest 200 passed／7 skipped（未設 `PG_TEST_DSN`），ruff lint 與 29 檔格式檢查通過。查到 [PR #38 的 CI](https://github.com/Cheryl33990/ipas-learning-hub/actions/runs/44467027239) 在 `1d8b164` 成功。AI 審查評分 8／10（工程作品範圍），足以展示完整的單人本機 RAG 流程。待驗證的是陌生使用者在乾淨環境從建索引到 UI 點回原頁、以及人工逐句判讀的拒答與引用品質。本輪未重新下載或架設、未執行真實模型或 UI。文件另有一處宣稱不一致：README 揭露 243 題中 3 題用於管線試跑，evaluation 的對外文案寫 243 題均未用於開發。評分與五項面試問題均已核對，可交付本輪意見；候選下一步是修正文案並做一次乾淨新機交接，未列為已授權的實作或驗收。

目前階段與前進判斷（2026-11-19，首次閱讀者的 side project 審查，開始）：使用者要求以資深工程師視角評分，並核對五項 RAG 面試問題。以本機 HEAD `eb01d19` 的 README、程式、測試與評估證據為審查基準，預計重跑離線示範與可用的本機測試。交付條件為有依據的評分、作品完成度判斷與待驗證缺口。本輪範圍為審查與進度紀錄。

目前階段與前進判斷（2026-11-19，RAG 參考文件整理，提交前驗證）：作者授權提交並開 PR。本機重跑 pytest 為 200 passed／7 skipped（此程序未設定 `PG_TEST_DSN`），ruff lint、29 檔格式檢查與 diff check 通過。前一筆文件檢查結果仍適用。提交到獨立分支後，以 GitHub Actions 驗證相同提交，再開 PR。實際 hosted CI 與 PR 結果以 GitHub 紀錄為準，合併與部署另行確認。

目前階段與前進判斷（2026-11-19，RAG 參考文件整理，審查與交付）：以 main `2084487` 加本輪文件差異查證。雙語 README 串接離線示範、完整架設與自用 PDF。面試導覽留在技術文件區，協作案例連回實驗主來源。現況與限制收回 README／評估文件，重複的 STATUS 與舊 README 全文移出目前工作樹，舊版仍可由固定 commit 追溯。勞基法保留重現步驟與結果，移除本機工作區識別碼。檢查 41 份 Markdown 的 298 個相對連結與錨點、三份操作文件的 22 段 PowerShell 語法及雙語 README 的示範輸出。六個離線情境與 diff check 通過，GitHub 的固定歷史連結已確認。純文件變更，未重跑完整測試、乾淨新機安裝或服務。最小交付證據已齊，可送作者審閱。本輪未提交、開 PR、合併或部署。

目前階段與前進判斷（2026-11-19，RAG 參考文件整理，開始）：作者確認依「離線示範、完整架設、自用 PDF」的閱讀路徑整理，面試導覽留在技術文件區。範圍為文件導覽、重複狀態與歷史入口、勞基法案例的可重做步驟。驗證以實際 diff、相對連結與錨點、PowerShell 範例語法、既有離線示範為準。待更新文件並通過上述檢查，不啟動模型或資料庫。

目前階段與前進判斷（2026-11-19，重啟 serve 與提交）：作者接受建議，同意重啟 serve 並提交、開 PR（來源：本輪對話）。以 `docker compose --profile serve up -d --build --no-deps serve` 只重建 serve 映像檔，vLLM、db、ui 未動；約 18 秒後 /v1/models 回 rag 與 labor-law，restarts=0，rag 仍用索引 ce5090f4…，容器內確認已含 provenance_warnings。尚未經 AnythingLLM 畫面實際觸發新警告（需一題會產生無引用句的問題）。公開 JSON 以遞迴掃描比對教材與題目原文，未發現原文。分支改名為 feat/retrieval-evidence-eval（原 docs/progress-next，未曾推送），連同前一筆「記錄 PR 36 合併」一起提交並開 PR；不合併。

目前階段與前進判斷（2026-11-19，來源宣稱警告實作）：作者同意實作最小修正（來源：本輪對話）。先在 tests/test_rag.py 加 4 個測試（無引用句警告且選項行除外、外部宣稱無外部引用、有外部引用不警告、依據不足說明不警告），執行觀察 4 失敗（KeyError warnings），再於 rag.py 新增 provenance_warnings、結果欄位 uncited_segments、render_text 顯示 ⚠ 與摘要「另有 N 句沒有引用」；舊結果缺欄位時以 .get 相容。全套 200 passed／7 skipped（PG_TEST_DSN 未設），ruff check／format 通過。以 34 筆真實回答離線重放（不呼叫模型）：6 筆有警告，t02 兩項皆標出，另 5 句為未引用的推論或重述。文件：EVIDENCE 新增一列、interview 幻覺表、evaluation 後續修正。未重啟 serve（需重啟才生效），未提交。

目前階段與前進判斷（2026-11-19，凍結測試集回答層試跑）：作者同意使用本機 vLLM（來源：本輪對話）。設定先寫入 `data/evaluation/testset-v1-answer-20261119/answer-plan.json` 再執行（run_answers.py）：檔案索引 ce5090f4…、混合、k=5、iPAS profile、qwen3-vl-8b-fp8、temperature 0、核對開啟；教材模式 30 題、維基模式 4 題無答案題，各一次，34／34 rc=0。煙霧測試用一題非測試題：第一次因 query 檔不在 data/ 失敗、第二次因未給模型名稱失敗，第三次通過後才正式執行；CLI 照常寫入 data/runs/。結果（summarize_answers.py → examples/ipas/eval/answer-testset-v1-2026-11-19.json）：教材模式無答案 3／4 拒答，t29 以相關頁硬答並標有依據，核對 3 句只標 1 句；維基模式 2／4 拒答，t30 依維基作答；可回答誤拒 2／26（t05、t23 改寫題，檢索前 5 無證據）；長情境選項 5／5；t02 不開外搜卻寫「依外部資料」且無引用，程式未警告。t07 引用的 subject2 3-42 不在證據草稿，凍結後不改、記為限制。文件：evaluation 新增節、interview 幻覺表更新並新增「無引用的來源宣稱」列。未改程式、服務或索引，未提交。待作者決定：是否實作最小修正（對無引用句、或不開外搜卻宣稱外部的句子加 ⚠）。

目前階段與前進判斷（2026-11-19，新測試集凍結與唯一一次執行）：作者同意候選清單（retrieval-plan-evidence.json 的 20 組）後凍結：`data/evaluation/testset-v1/freeze.json`（cases 0c30eabb…、questions 0d089134…、plan b13e6694…、evaluator 35cacc0b…）。執行一次（沿用 11-18 向量），輸出 `data/evaluation/testset-v1-run-20261119/`，指紋 83f6f091…，20／20 完成；export_testset_run.py 產生公開摘要 `examples/ipas/eval/retrieval-testset-v1-2026-11-19.json`（含題型拆分與 26 題成對 bootstrap 區間）。結果：現行 400／300 BGE 混合證據完整 k=5 21／26、1,000 字元 15、2,000 字元 21，最好或並列；200／150 與 400／400 少 5 題（區間不含 0）；E5 混合 19（區間含 0，p50 約 24 vs 145 ms）；純向量與 BM25 各 18（區間含 0）；改寫題 3／6 最弱；無答案 4 題所有方案都取回候選。偏差核對：出題者讀 400／300 片段；幾何上 200／150、400／400 各 1 個需求無法完整落在單一片段，影響小於觀察差距。文件：retrieval-experiments 新增結果節、interview 更新三項結論與改善順序、STATUS、規劃狀態。正式設定未變、未提交。本批測試集已用過，之後只作開發集。下一步候選：用 4 題無答案題跑回答層拒答（需本機 vLLM，屬執行中服務，須先徵得作者同意）；或由作者撰寫下一批測試題。

目前階段與前進判斷（2026-11-19，新測試集人工確認版）：作者選擇只逐項確認 17 個單一直接支持的需求，並全部同意（來源：本輪對話）；其餘判讀為作者接受 AI 草稿、未逐項判讀，已寫入 review_record.scope。build_cases.py 產生 `data/evaluation/testset-v1/cases.json`（split=test、human-reviewed，30 題含 4 題無答案；load_cases 驗證通過）。freeze_testset.py 加記候選計畫 retrieval-plan-evidence.json 與 evaluator 的雜湊。尚未凍結、尚未執行；等作者確認候選方案清單。

目前階段與前進判斷（2026-11-19，新測試集證據規則確認）：作者同意三項建議（來源：本輪對話）：t16 縮小需求、7 題維持兩個需求、長情境題只標正確選項依據。79 項逐項判讀尚未進行；在作者確認前不產生 human-reviewed 的 cases.json、不凍結。

目前階段與前進判斷（2026-11-19，新測試集證據草稿）：作者確認 30 題已審閱，可進入證據標註（來源：使用者本輪訊息）。Claude Code 依答案要點、source_hint 與全庫關鍵詞起草證據，未執行任何檢索方案。產出（皆在 data/evaluation/testset-v1/）：build_evidence_draft.py → evidence-draft.json（26 題可回答、33 個需求，7 題需合併兩個需求：t08、t11、t13、t14、t16、t21、t25；判讀為直接支持 51、部分支持 22、不支持 1；練習題解析 3 頁依作者規則算證據；4 題無答案題各列相關但不足的頁，不計分）；prepare_review.py → evidence-review.md／.json（79 項，附 PDF 頁連結，無系統排名）。所有引文以評估器的 validate_evidence／locate_evidence 逐字核對通過；PDF 私用區字元以解析函式保留原字串，未放寬比對。待作者決定：t16 教材沒寫「列式只讀所需欄位」，草稿把需求縮為「列式格式適合分析、降低 I/O」；17 個需求只有一頁直接支持，應優先確認；長情境題只標正確選項的依據，不標排除干擾選項的依據。下一步：作者判讀 → 產生 human-reviewed 的 cases.json → 凍結 → 執行比較。

目前階段與前進判斷（2026-11-19，修訂後題目的 AI 複查）：Claude Code 重跑全部文字檢查，未執行檢索。30 題全數通過：欄位完整、id 唯一、依據頁存在、同頁最多 2 次、無排除概念詞、與教材最長相同 ≤10 字、與 700 題歷年試題及 8 題開發題最長相同皆 <12 字（原 t27 的 MCP 重疊已消失）。自行核對 Codex 的說法：t27 教材只在中級科目 2 的 4-11／4-12 提到多副本容錯，「機架」零命中，`rack` 的 3 處命中都是 Tracking；t28 教材只在 5-5 提到 Benjamini–Hochberg 的用途，沒有計算步驟；題目設定的 BH 校正會觸發單調修正（最小兩個值都變成 0.022），前提正確。兩題都是「教材有相關主題但沒有細節」的較難無答案題。Codex 查詢了外部官方文件，只用於確認題目前提。下一步：作者確認 30 題都已審閱，再由 Claude Code 起草證據。

目前階段與前進判斷（2026-11-19，新測試集 v1 審查後修訂完成，待作者審閱）：依作者回饋在 `data/evaluation/testset-v1/questions.json` 以 HDFS 三副本跨機架放置替換 t27，並將 t28 改為 Benjamini–Hochberg 校正後 p 值計算。指定索引五科 680 頁的純文字比對找到兩題的相關教材背景，23 個細節關鍵詞零命中。對照 Apache Hadoop 與 R 官方資料確認兩題前提，另以 [Qwen 官方 Voice Design 說明](https://github.com/QwenLM/Qwen3-TTS#voice-design) 查核 t29，明確寫成已有旁白稿後生成試音。t25、t30 沿用。JSON 讀回驗證 30 題、ID 唯一、預填配置一致。未執行專案檢索或評估。下一步由作者審閱，再進入證據標註與凍結。

目前階段與前進判斷（2026-11-19，Codex 題目草稿的 AI 檢查）：Claude Code 以純文字比對檢查 30 題，未執行任何檢索或評估。通過：JSON 與欄位完整、id 唯一、source_hint 30 題的頁皆存在、跨頁題至少 2 頁且 t08 跨科、同頁最多用 2 次、題目與答案要點不含 8 題開發集排除概念的關鍵詞、題目與五科教材最長連續相同 ≤10 字、與 8 題開發題最長相同 ≤5 字、改寫題 6 題都沒有出現教材術語或其英文。需處理：t27（MCP）與歷年試題（共 700 題）有 27 字相同（「Model Context Protocol（MCP）」），屬已分析過的概念，建議換題。建議：無答案 4 題都是「新技術名稱」型，可改 1–2 題為「教材有相關主題但沒有該細節」；t29 的產品功能前提 AI 無法查證，若之後用於回答評估需作者確認；t30 教材有 Masked 語言模型等相近概念，可當作較難的無答案題，標註時記為相關但不足；t25（泛化）與開發題差分隱私同節，概念不同，暫保留。Codex 依 AGENTS 讀了 brief／progress，其中有開發結果摘要，屬輕度接觸，記錄於此。Codex 紀錄中的 data/ 連結已改為純路徑。下一步：作者逐題審閱並決定 t27 與無答案題調整，再由 Claude Code 起草證據。

目前階段與前進判斷（2026-11-19，新測試集 v1 題目草稿已交付審查）：依 AGENTS、流程指南、review 規則、brief、progress、出題規劃及 testset-v1 README 與範本，以指定教材索引 ce5090f4… 的 chunks 起草 30 題（`data/evaluation/testset-v1/questions.json`，不進版控），全部標為 Codex 撰寫。預填科目、章與題型皆沿用。已讀回驗證 JSON、必填欄位、唯一 ID、跨頁／跨科與頁面使用次數。無答案題 48 個關鍵詞在五科 680 頁的可擷取文字均零命中。未執行任何檢索或評估程式。下一步由作者逐題審閱修改，再進入證據標註與凍結。

目前階段與前進判斷（2026-11-19，新測試集準備）：作者確認第 3 題 intermediate2 5-26、第 4 題 intermediate3 6-21 為直接支持，另存 `data/evaluation/retrieval-dev-evidence-v3.json`（判定與 v2 相同，只更新 review；分數不變，未重跑），44 項已確認 4 項。作者同意先寫新測試題。新增規劃 [retrieval-test-set-v1](design/retrieval-test-set-v1.md)；`data/evaluation/testset-v1/questions.json` 預填 30 格（26 格可回答依頁數分配五科、題型交錯，第一題跨頁格標跨科；4 格無答案）與撰寫說明 README.md；`data/evaluation/freeze_testset.py` 只接受 split=test、human-reviewed、有 review_record 的 cases.json，並拒絕重複凍結。題目文字尚未撰寫，AI 未代寫、未執行任何檢索。階段：測試設計，等待作者出題。下一步：作者填題 → AI 檢查格式與排除概念 → AI 起草證據、作者確認 → 凍結 → 執行比較。

目前階段與前進判斷（2026-11-19，作者確認三項判讀後重評）：作者在對話確認：練習題解析可作證據；第 40 題 subject1 3-59 算支持；第 3、32 題維持兩個必須同時滿足的需求（來源：使用者本輪訊息，2026-11-19）。產生 `data/evaluation/retrieval-dev-evidence-v2.json`（build_evidence_v2.py；逐項 review 為 author-confirmed／ai-draft，整體仍 ai-provisional，因其餘 42 項未確認），判讀材料 JSON 改 partially-reviewed。以 v2 重評輸出 `data/evaluation/retrieval-evidence-v2-20261119/`，公開摘要 `examples/ipas/eval/retrieval-evidence-v2-2026-11-19.json`；指紋 d4718b71…、案例 a094c61c…、evaluator 35cacc0b…（LF 版）。20／20 單元 top-5 與 11-18 相同；所有計數與 MRR 與草稿版完全相同（3-59 未在任何方案 top-5 中排在定義頁前）。未改正式設定、未提交。下一步：作者判讀其餘項目（優先新增的中級頁），或先撰寫新測試題；需作者決定出題者。

目前階段與前進判斷（2026-11-19，檢索實驗審查與證據層級重評，結束）：階段為審查與交付；工具、AI 標註草稿與重評完成，**等待作者判讀標註**，正式選型未驗收。被測版本 07d635e＋前輪未提交變更＋本輪 diff。

- 程式：`retrieval_eval.py` 新增 `evidence`（requirement 全部須滿足、alternatives 等價替代、逐字引文與四種判定，只計 direct）、片段位移還原與 complete／intact、固定字元預算 `budgets`、保存前 20 名排名、`--reuse-vectors`（核對片段全文、模型 revision／前綴、向量雜湊）、指紋納入 Python／套件版本。測試：先寫 8 個新測試並在既有續跑測試加版本檢查，執行觀察到 9 項失敗（函式未實作／版本未入指紋），實作後通過；再補 1 個完整流程證據測試。evaluator 測試 23 個；全套 196 passed／7 skipped（PG_TEST_DSN 未設），ruff check／format 通過。
- 資料（皆在 data/，未進版控）：`data/evaluation/retrieval-dev-evidence-draft.json`（AI 草稿，build_evidence_draft.py 產生）；作者判讀材料 `data/evaluation/evidence-review-20261119/evidence-review-batch1.md`／`.json`（44 項，無模型排名）；重評輸出 `data/evaluation/retrieval-evidence-20261119/`。公開無原文摘要 `examples/ipas/eval/retrieval-evidence-2026-11-19.json`，計畫 `examples/ipas/eval/retrieval-plan-evidence.json`（預算 1,000／2,000 字元）。
- 重評：沿用 11-18 向量（不重新嵌入），20／20 單元的 top-5 頁與舊結果逐題相同。指紋 ee8652d7…；Python 3.14.7、numpy 2.5.5、sentence-transformers 6.3.0、torch 2.15.0。草稿標註 13 需求、5 題需合併；直接支持頁 13→25（新增 17 頁在中級）；v1 13 頁中 6 頁直接支持、2 頁判為不支持。結果：第一輪排名作廢；現行 400／300 BGE 混合 k=5 證據完整 3／8、2,000 字元 3／8；BGE 混合 800／600 k=5 7／8 但 1,000 字元剩 1／8；200／150 方案在小預算較穩。8 題、AI 標註，差距不足以改設定。正式模型、索引、DB、服務均未動。
- 失敗與修正：引文核對擋下 8 段含 PDF 私用區字元的引文，改為保留原字元而非放寬比對；heredoc／sed 改寫兩次失敗，改用 Write／Python；Python write_text 在 Windows 寫出 CRLF，已轉 LF。evaluator 執行時為 CRLF（SHA 503056dc…），轉 LF 後 35cacc0b…，已核對只差換行。
- 文件：retrieval-experiments（審查表、證據指標、預算、向量重用、集合安排、第二輪結果；第一輪加作廢註記，原文保留）、interview（四級狀態、chunking 三層、embedding 契約／成本／品質、混合不預設最好、品質四層、幻覺失敗類型表、第四個協作案例）、EVIDENCE、STATUS、README 中英版。135 個本機連結目標存在、無 replacement character、code fence 平衡、git diff --check 通過、`git ls-files data` 無輸出。
- 未做：作者判讀、新測試集撰寫、無答案題、token 預算、LLM 回答重跑、DB／UI／CI。AI 自查，不是獨立真人審查。未提交、開 PR 或合併。
- 下一步：作者確認三項關鍵判讀（見本輪回覆）與判讀材料；確認後另存 human-reviewed 版並重評（約數分鐘，重用向量）；再依集合安排撰寫新測試題。

目前階段與前進判斷（2026-11-19，檢索實驗審查與證據層級重評，開始）：使用者要求接續 Codex 未提交成果，審查實驗能否支持結論、先改善評估資料，再串成五個 RAG 主題與 AI 協作說明。授權：審查、補強評估工具與測試、標註草稿、小範圍離線驗證、更新文件；不用付費 API、不改正式模型／索引／DB／服務、不提交或發布。基底 07d635e＋前輪未提交 16 檔（保留，未還原）。階段：審查 → 評估資料設計。審查發現：(1) 舊結果 20 個單元的 top-5 取回頁中 23–38／40 來自中級三科，但 13 個 v1 參考頁全在初級兩科，頁面分數系統性低估且無法區分模型差異；(2) 頁面命中不檢查取回片段是否含支持原文；(3) k=5 的平均上下文從 200／150 約 1,000 字元到 800／600 約 2,900 字元，固定 k 不是固定成本；(4) 實驗指紋未含 Python／套件版本，E5 8 個單元是另一次執行續跑，BGE 與 E5 的延遲屬跨次比較；(5) 分母、去重、MRR 定義與測試一致，E5 snapshot 無 sentence-transformers 預設 prompt，前綴不會重複，token 計數含特殊符號且查詢最長 218 tokens。測法：先寫證據片段、等價替代／必須合併、固定字元預算、向量重用核對與環境指紋測試並觀察失敗，再實作；真實資料只重評排名，重用已記錄雜湊的文件向量，不重算嵌入。

目前階段與前進判斷（2026-11-18，chunking／embedding 比較，實測與文件交付）：審查與交付；本輪工具、有限探索與證據完成，可送作者審閱，正式模型選型尚未驗收。新增 `src/ipas_hub/retrieval_eval.py`、`tests/test_retrieval_eval.py`、`examples/ipas/eval/retrieval-plan.json`、`examples/ipas/eval/retrieval-pilot-2026-11-18.json`；方法與結果主來源 [檢索實驗](../../retrieval-experiments.md)，README 中英版、docs 導覽、面試導覽、evaluation、EVIDENCE、STATUS 與第三方模型清單同步。僅使用目前五科 PDF／勘誤、8 題歷史開發案例（保留原 AI 暫定參考頁），沒有使用既有 243／248 題調參，也沒有新增已確認品質 AC。

實驗：200/150、400/400、400/300、800/600 字元視窗 × 固定 revision 的 BGE-M3／multilingual-e5-small，各跑向量與 RRF 混合，加 4 個 BM25 控制，共 20／20 單元完成。CPU 4 threads、batch 8；暖機後每題重複 3 次、k=1/3/5 以同次 top-5 的前綴計分。使用檔案／記憶體索引，不連 DB／LLM。實驗指紋 `ceac95f246d9a8431c145382fa8dbe397f613e81dc117a5706d33f318cebd800`；被測版為 07d635e＋新增 evaluator，evaluator SHA-256 `0f80a41d9f37623ff9511e54aea57462637c5d9f4340a9367ada4d88b02425ca`，完整程式、模型、來源、lock 與結果雜湊在公開摘要。當次原始資料保存在 `data/evaluation/retrieval-study-20261118/`，工具／彙總／複核輔助腳本在 `data/evaluation/`；權重在既有 HF 快取及 `data/models/hub`，未進版控。

結果：四切法重建相同 680 個已解析頁、380,235 不重複字元；片段數 2,657／1,292／1,389／713。現行 400/300 的片段與 ce5090f4 原索引相同，BGE 向量最大絕對差 0。400/300 混合：BGE p50 392.9 ms、MRR@5 0.1875；E5 p50 73.8 ms、MRR@5 0.15，兩者暫定頁 Hit@5 都 2/8。E5 200/150 混合 Hit 4/8、MRR 約 0.223，對現行基線逐題 MRR 改善 2／退步 1／相同 5；BGE 400/300 純向量 MRR 約 0.354，不能挑混合有利列來報告。E5 800/600 截斷 8/713 文件片段，其餘候選文件及全部查詢未超限。結果只對有限、有爭議的 AI 參考頁成立，沒有人工 gold、無答案題、新測試集或固定生成 token budget，不聲稱回答正確率或新模型勝出。正式 400/300＋BGE、資料庫、服務與既有索引皆未更動。

測試／review：先寫的 8 個 evaluator 測試在模組未建立時 import 失敗，實作後通過；再補 6 個測試（含四種視窗參數化、完整替身流程、混合指紋拒絕）。本輪完整測試 187 passed／7 skipped（PG_TEST_DSN 未設），4.05 秒；ruff check／format 通過，CLI help 與 HF download 參數核對。逐筆重算 20 單元的 480 筆題目／k 指標及彙總、原始結果雜湊、目前 src 雜湊、排名穩定性皆通過；480 筆不是 480 個獨立問題。12 份文件 198 個相對連結目標存在，無 replacement character、code fences 平衡，git diff --check 通過，git ls-files data 無輸出。公開 JSON 不含八題題目原文；已審閱實際新模組／測試及文件差異。未重跑真實 LLM、DB 整合、UI、Docker 或 hosted CI，AI review 不作真人批准。

失敗與復原：初次網路受 sandbox 限制，取得工具核准後下載公開固定模型；下載腳本起初把 cache 放 repo/models，核對絕對路徑後移至 data/models，未納入版控。首次 E5 僅下載部分檔案，BGE 完成後遇 IncompleteSnapshotError；補齊同 revision、與載入相同排除清單的附檔，離線檢查通過，以同指紋 --model e5-small 續跑，保留原 12 單元、完成另 8 單元。下載與評估程序皆正常結束。沒有將失敗填 0 或改用另一版本。

未達條件與下一步：已準備 `data/evaluation/retrieval-study-20261118/reference-review.md`／`reference-review-template.json`，8 題、13 個參考頁附原文與 PDF 連結，未顯示模型勝負、仍待作者判讀；之後另存人工標註版、設計新測試題，再比較固定上下文成本下的回答支持度。E5 前綴只在 evaluator，正式採用需另加生產契約與重建索引。此次未提交、開 PR、合併或部署；前輪未提交文件仍保留。回復只需還原本輪新增模組／測試／設定／摘要及文件改動，實驗資料留 data/，無須回滾正式服務。

目前階段與前進判斷（2026-11-18，chunking／embedding 比較，開始）：使用者授權在專案補上測試與選型，並明確選擇先比較 chunking 與 embedding，排除生成模型。階段：探索與測試規劃；基底 07d635e＋前輪未提交面試文件，保留既有變更。已有 8 題開發檢索案例，但參考頁為 AI 探索標註且有歷史爭議，不能冒充人工 gold；既有 243／248 題不得再作選型後的全新保留集。計畫新增獨立離線 evaluator，四種固定視窗（200/150、400/400、400/300、800/600）× BGE-M3／multilingual-e5-small，含 BM25 控制；不改正式索引、DB、serve。測法先以合成案例驗證頁碼去重、Hit／Recall／MRR、不可回答分母、輸入／版本核對、模型前綴與失敗不出假結果，再跑本機探索。品質不設捏造門檻；完成條件為可重跑工具、當次版本／結果／限制與人工複核材料。候選 E5 須依官方模型卡加 query／passage 前綴並記截斷；僅下載本機開源權重，不使用付費 API。下一步完成實驗設計與測試。

目前階段與前進判斷（2026-11-18，面試官視角 RAG／AI 協作審查，完成文件）：階段為審查與交付，可送作者審閱。新增主來源 `docs/interview.md`，六項問題各列現況、取捨、限制與程式／測試／歷史證據；README 中英版、docs/README、architecture 加入口，README 將「自己寫」改為專案工程範圍並揭露 AI 協助。AI review 發現並修正 EVIDENCE「零分不回傳」未限定 BM25 的敘述；向量無相似度拒答門檻，不能延伸成離題皆拒答。審查結論：文件可送審，chunking／embedding 最優性與頁碼召回證據不足，改善建議未當成新 AC。既有 243 題與局部重跑合成 248 題、模型核對未包含在舊延遲、局部 TDD 與非全程 TDD 均分開說明。

本輪驗證版本：07d635e＋上述文件 diff。8 份變更文件的 163 個本機相對連結目標存在，無 Unicode replacement character；六項主題與 code fence 檢查通過，EVIDENCE 74 個測試名稱皆在 tests 存在，git diff --check 通過。首次主題檢查因 PowerShell 管線傳遞全形標點導致 assertion 失敗，改以 ASCII Unicode escape 後通過，文件未因此更動；未冒稱第一次即通過。已讀實際 diff 並核對新文件參數／歷史數字／案例。純文件未跑 pytest、真實模型評估、DB、容器或 hosted CI，沒有新增實驗結果。未提交、開 PR、合併或重啟服務。下一步由作者審閱面試說明，確認能現場解釋程式與個人參與範圍；模型／切塊比較和標註集為後續候選工作。本輪文件可逆，回復只需還原本批文件變更並移除新導覽，不影響索引或服務。

目前階段與前進判斷（2026-11-18，面試官視角 RAG／AI 協作審查，開始）：使用者提供朋友建議，授權審查與補充 chunking、embedding 選型、檢索、品質評估、幻覺處理與 AI 協作。基底 07d635e，開始工作樹乾淨。階段：探索 → 文件設計；已核對程式與公開評估，採公開面試導覽串接既有主來源，避免複製完整評估結果。測法：逐項核對程式參數、測試名稱、歷史紀錄與數字，檢查相對連結及 diff；純文件不新增應用測試。未知：embedding／chunking 最佳參數、作者能否現場解釋與修改程式；不得由文件推定。下一步完成導覽、README 入口及 AI 自查。網頁與 shell 讀模板失敗，已改由 GitHub connector 讀取固定 commit 的指南與參考規則。

目前階段與前進判斷（2026-11-18，PR #36 合併）：PR #36 已由使用者合併（d12e4b3），CI run 44295433062 通過；pull 後工作目錄無變更檔案。目前沒有進行中的任務；使用者確認後刪除 fresh-ipas 測試 volume 3 個（pg-data 75 MB、ui-storage 1.8 MB、hf-cache 空），刪除前確認無容器使用；ipas-learning-hub_* 與模型 volume 未動，端點 rag／labor-law 仍可用。之後依使用者要求刪除暫存資料夾內的 fresh-ipas clone 與其測試暫存（約 1 GB，含測試下載的教材 PDF、測試索引與測試 .env）。本筆隨下一個分支一起提交。

目前階段與前進判斷（2026-11-18，PR #35 合併後確認）：PR #35 已由使用者合併（90fea39），CI run 44285782256 通過。使用者已在 .env 加入 HF_CACHE_DIR 與 RAG_ROUTES（AI 只確認鍵存在、RAG_ROUTES 為 config/rag-routes.json，未讀出路徑值）。不帶 shell 環境變數執行 docker compose --profile serve --profile ui up -d：serve、ui、db、vllm 皆維持 Running、未重建，代表 .env 設定與先前帶入的值一致；/v1/models 回 rag 與 labor-law。使用者選擇做 .gitattributes 並一起送出本筆。分支 chore/gitattributes：新增 .gitattributes（* text=auto eol=lf；gif、png、jpg、pdf 為 binary）。測法：git add --renormalize 後索引無任何變更（93 個文字檔原本就是 LF）；確認工作目錄無未提交修改後，以 git rm --cached -r 加 git reset --hard 重新 checkout，工作目錄 94 個檔案皆為 LF，未追蹤的 .env 與 data/ 不受影響；修改 README 後 git add 不再出現 CRLF 警告；ruff、pytest、demo 皆通過。fresh-ipas 測試 volume 是否刪除仍待使用者決定。下一步：開 PR、等 CI，等使用者合併。

目前階段與前進判斷（2026-11-18，serve 放進 Compose 與重新 clone 驗證）：使用者已將全域 git email 改為 noreply（AI 只確認是否為 noreply）。使用者選擇：serve 放進 Compose；從零安裝驗證做「作者電腦重新 clone 走一遍」。分支 feat/compose-serve（基於 docs/progress-next，含上一筆未送出的收尾紀錄）。實作：server.make_server 與 cli serve 新增 --host（預設 127.0.0.1）；compose 新增 serve 服務（profile serve，容器內 0.0.0.0、主機只公開 127.0.0.1:RAG_PORT，restart unless-stopped，掛 data/raw 唯讀、data/runs、config 唯讀、HF_CACHE_DIR 唯讀；db、vllm 也加入 serve profile）；映像含 embeddings，Linux 改用 CPU 版 torch（pyproject 明列 torch 並設 pytorch-cpu 來源，uv.lock 移除 15 個 nvidia 套件與 triton；Windows 仍為 PyPI torch 2.15.0，本機 sync 只重裝專案本身），映像 3.23 GB、建置約 100 秒。測法：先寫 3 個失敗測試（預設綁 127.0.0.1、指定才改綁、serve 參數預設值與路由傳遞），實作後通過；全部 173 passed／7 skipped，ruff check／format 通過，compose config（含 serve profile）通過，CI 的 compose 檢查加入 serve profile。實跑（作者既有 stack）：serve 容器載入 rag 與 labor-law，問答含向量檢索與模型核對正常，PDF 連結 200，data/runs 寫入，ui 容器可連 host.docker.internal:8100。重新 clone 驗證（暫存資料夾 fresh-ipas，獨立 Compose 專案）：README 一分鐘導覽 uv sync／demo／pytest 皆通過（uv 有快取，秒數不代表新機）；setup.md 第 1–5 步：fetch 五科下載成功、hf download 已有快取、全新 db（依手冊排錯表設 PG_PORT=5434，測試用隨機密碼只寫在暫存 clone 的 .env）、建索引 365 秒（無勘誤設定，index_id 328db1c1…）、混合搜尋成功；第 6 步未執行（沿用既有模型 volume，LLM_MODEL_VOLUME 依手冊設定）；第 7 步方法 A 第一次失敗：預設路由 config/rag-routes.json 含 labor-law，新使用者沒有這個庫，serve 啟動即停止。修正：新增 examples/ipas/routes.json（只有 rag），compose 預設改用它，多知識庫用 .env 的 RAG_ROUTES；config 唯讀掛入容器，custom-data.md 補說明。修正後方法 A 通過：serve 就緒、問答 24 秒、PDF 連結 200、ui 容器可連端點。AnythingLLM 首次設定畫面未操作（Chrome 擴充未連線）。測試 stack 已 down，fresh-ipas 的 db 與 ui volume 保留未刪。恢復作者 stack：以 --profile serve --profile ui 啟動，HF_CACHE_DIR 與 RAG_ROUTES=config/rag-routes.json 以 shell 環境變數帶入（未改 .env），rag 與 labor-law 皆可用；使用者需在 .env 加這兩行，否則之後 docker compose up 重建 serve 時會改回只有 rag 或找不到嵌入模型。這是本機服務變更，不是部署或驗收。下一步：開 PR、等 CI，等使用者合併。

目前階段與前進判斷（2026-11-18，收尾）：PR #34 已由使用者合併（6922836）。使用者在 AnythingLLM 畫面確認排版正常（結尾核對統計分段、⚠ 標示、依據連結），本輪「確認 ⚠ 排版」完成，此為使用者試用確認，不是正式驗收。使用者詢問本專案 RAG 與 AnythingLLM 內建文件 RAG 的差異，已口頭說明；兩者未在同一批題目上正式比較，使用者決定先不做。目前沒有進行中的任務；serve 仍由 Claude Code session 背景執行，session 結束可能停止。本筆隨下一個分支一起提交。

目前階段與前進判斷（2026-11-18，PR #33 合併後重啟本機服務）：PR #33 已由使用者合併（f343701），CI run 44279003831 通過。使用者要求重啟：停止前一次背景啟動的 serve，以 main f343701 相同參數重新啟動（PGPASSWORD 同樣在單一指令內從 .env 讀入，未印出、未寫入檔案；服務仍掛在 Claude Code session 底下）。驗證：/v1/models 回 rag 與 labor-law；以「請問ADAM 跟 SGD 的差異在哪」呼叫 /v1/chat/completions，回覆中「核對：…」「模型核對 5 句：皆直接支持…」「提醒：…」各自成段，回覆不含「答案」。AnythingLLM 畫面待使用者確認。這是本機服務重啟，不是部署或驗收。下一步：使用者確認畫面；若要長期使用，建議使用者在自己的終端機啟動 serve。

目前階段與前進判斷（2026-11-18，本機服務重啟，等待使用者在畫面確認排版）：PR #32 已由使用者合併（2fd31b8），CI run 44277252794 通過。使用者同意後重啟本機 serve：停止 2026-11-17 啟動的舊 process（--store pg --routes config/rag-routes.json --port 8100），以 main 2fd31b8 的程式重新啟動相同參數；PG_DSN 指向 Compose db（127.0.0.1:5433），PGPASSWORD 在單一指令內從 .env 讀入環境變數，未印出、未寫入檔案。服務掛在 Claude Code session 底下，session 結束可能隨之停止。驗證：/v1/models 回 rag 與 labor-law；以顯著性圖原題呼叫 /v1/chat/completions（model rag，開外搜），回覆 Markdown 中模型核對 ⚠ 各自成段，結尾有「模型核對 5 句：1 句未直接支持、1 句部分支持」。Chrome 擴充未連線，AnythingLLM 畫面排版未由 AI 檢視。使用者截圖（問 ADAM 與 SGD 差異）回報：⚠ 各自成段、依據連結正常，但結尾「核對：…」與「模型核對…」併成同一段。修正（分支 fix/markdown-verify-line，基於 2fd31b8）：render_text 的 Markdown 版在模型核對統計前空一行，終端機版不變；先寫失敗測試再修，全部 171 passed／7 skipped，ruff 通過。修正需再重啟 serve 才會生效，尚未重啟。使用者另回報「不是解題也會出現答案或選擇」：掃描 data/runs 中 30 筆無選項的提問，4 筆含「答案：B」（差分隱私與 K 匿名化，11-18 11:14 左右），都由 11-17 啟動的舊 serve 回答；移除多餘答案的 drop_unasked_choice 於 399f3d5（11-18 11:49）才加入，舊 process 沒有載入。重啟後 ADAM 那題模型仍寫了「答案：D」，已由程式移除（removed_choice=D），畫面上未出現。其餘紀錄沒有選項式用語，判定不需再改程式。這是本機服務重啟，不是部署或驗收。

目前階段與前進判斷（2026-11-18，修正切題後重新判讀三方法皆拒答題，草稿待使用者確認）：PR #31 已由使用者合併（5678a6c），CI run 44275856208 通過；AnythingLLM 畫面上 ⚠ 排版尚未看過。分支 docs/refusal-review-reparse（基於 5678a6c）。以 248 題補充結果（225 題正式＋23 題重跑）重算三方法皆拒答：13 題（原 15 題）。離開名單 3 題：i115-1-s2-47、s3-43（修正後三方法答對）、s3-47（圖題，修正後 BM25 與混合答錯）；新進 1 題：i115-1-s2-39（新切出）。13 題中 9 題題目文字未變，沿用 PR #27 已確認的判讀；需重判 4 題（s2-39 新切出；s2-45、s2-46、s3-41 加回題組情境或截掉混入文字）。做法同前：以修正後題目重跑混合（k=5、外搜關閉、qwen3-vl-8b-fp8、檔案索引 ce5090f4…，未使用 .env 密碼），4 題皆仍拒答；混合 top-5 與重跑評估相同；取三方法 top-20，並以關鍵詞搜尋 1,389 個片段。本機檔案 data/evaluation/refusal-review-reparse/（diagnose.py、raw.json，含原文不進版控）。AI 草稿：s2-45、s2-46 未涵蓋（教材無 groupby、nlargest、布林篩選等語法，Pandas 只出現名稱）；s3-41 未涵蓋（教材只把翻轉列為一般影像資料增強，未說明不適用於有方向的字母）；s2-39 程式碼在圖中，且教材無 Python 函式預設參數等內容（def、append、預設參數皆 0 筆），分類待使用者決定「未涵蓋」或「圖表」。檢索失敗 0。使用者 2026-11-18 確認 4 題草稿皆同意，s2-39 分為未涵蓋。結果：13 題中未涵蓋 12、圖表 1、題幹解析 0、檢索失敗 0。新判定檔 examples/ipas/eval/refusal-review-reparse-2026-11-18.json（13 題，標明沿用或重判；不含原文），舊判定檔不改寫；evaluation.md 新增小節並在舊小節的後續更正加連結；STATUS 已完成與下一步更新（下一步：在 AnythingLLM 畫面確認 ⚠ 排版）。本輪只改文件與判定檔，未改程式。下一步：開 PR、等 CI，等使用者合併。

目前階段與前進判斷（2026-11-18，引用主題相近但沒有直接支持，設計與測試規劃）：PR #30 已由使用者合併（9a22e8c）。分支 feat/citation-support（基於 9a22e8c）。先量現況（本機 data/evaluation/review-sample/raw.json，20 題抽樣的回答原文）：130 句中 94 句帶引用，字詞核對標記 34 句（15／20 題至少一句被標）；34 句中 32 句的原因是「找不到題目中的詞（可能只是重述題目）」，只有 2 句是低重疊。顯著性圖那題（b115-2-s1-30）的第一句其實有被標記（Saliency、Map 不在片段中），但理由和其他 31 句一樣是「可能只是重述題目」，所以沒有區分度；evaluation.md 寫「字詞核對沒有抓出」不精確，本輪一併更正。該詞也不在該題 top-5 任何片段中，代表這句來自模型本身的知識，重新選引用無法修正，應改標為推論或不引用；被標的題目詞中只有 4 句可在其他未引用的片段找到。已向使用者提出測法（逐句標註＋以同題未引用片段替換做合成負例、量召回率與誤標率、先量基準不設門檻）與兩種改法（本機 LLM 逐句核對、只改字詞規則），等使用者決定。

使用者 2026-11-18 決定：改法 A（本機 LLM 逐句核對）、測法只用合成負例（不做人工標註）、不支持的句子只在畫面標示（不改寫回答）。實作（審查與交付）：rag.verify_segments 與 prompts/verify_citations.txt；回答後再呼叫模型一次，送出帶引用的句子與被引用片段（每個片段只送一次，因 vLLM 上下文 6144），逐句判定 supported／partial／unsupported，寫入 check.support；呼叫失敗、格式不對或漏句標 unverified 並顯示原因，不當作通過；render_text 分開顯示模型核對與字詞核對，結尾加模型核對統計；字詞核對的 flagged_segments 意義不變。answer() 預設 verify=False；cli ask／serve 預設開啟（--no-verify 關閉），exam_eval 組的參數沒有 verify，評估流程不變。測法與結果：先寫 10 個失敗的合成測試（預設關閉、只送帶引用句、判定寫入與顯示、四種失敗皆標未核對、無引用句不呼叫、ask 依參數開關），實作後全部通過；全部 170 passed／7 skipped，ruff check 與 format --check 通過，demo 通過。合成負例（本機 data/evaluation/citation-verify/run.py、run1.json、run2.json，含原文不進版控；qwen3-vl-8b-fp8，兩次判定完全相同，40 次呼叫約 97 秒）：作者判完全支持的 18 題 86 句中模型標出 19 句（22%），字詞核對 30 句（35%）；合成負例 94 句模型標出 63 句（67%），字詞核對 51 句（54%）；顯著性圖題 5 句皆 unsupported；引用練習題那題 0 句（這類問題抓不到）。Claude 抽查（未經作者確認）：負例被判 supported 的 31 句抽 10 句，約 3 句片段確實支持、4 句部分、3 句明顯漏抓；完全支持題被標的 19 句抽 8 句都含片段沒寫的細節或推論。逐句判定（不含原文）存 examples/ipas/eval/citation-verify-2026-11-18.json。真實端到端（ask --store file，索引 ce5090f4…，--web none）：顯著性圖原題 5 句皆顯示「模型核對：引用片段沒有直接寫出此句」。文件：evaluation.md 新增小節並加「字詞核對沒有抓出」的後續更正；README 中英、EVIDENCE、STATUS（下一步改為重新判讀三方法皆拒答題）、architecture 同步。下一步：開 PR、等 CI，等使用者合併。

目前階段與前進判斷（2026-11-18，ruff format）：PR #29 已由使用者合併（38f083c），CI run 44272951815 通過，是 main ruleset 生效後第一個 PR。全域 git email 與 GitHub email 隱私設定由使用者自行處理，AI 未驗證。分支 style/ruff-format（基於 38f083c）。使用者選擇做 ruff format。範圍：版控內 Python 檔只有 src 與 tests 共 27 個（先前估計約 31 檔），其中 26 檔被重新格式化，沿用 line-length 120。測法：格式化前後對 27 檔各算 ast.dump 的 SHA-256，兩份完全相同（純格式、行為不變）；ruff format --check、ruff check 通過；pytest 160 passed／7 skipped。commit 拆兩筆：fcb4c1b（只有格式化）與後續一筆（CI 新增 ruff format --check 步驟、pyproject 註解、README 中英 CI 說明、.git-blame-ignore-revs 列入格式化 commit，讓 git blame 略過它）。.git-blame-ignore-revs 依賴保留原 commit hash，所以本 PR 要用 merge commit 合併，不要 squash。下一步：開 PR、等 CI，等使用者合併。

目前階段與前進判斷（2026-11-18，資安收尾，等待使用者決定）：PR #28 已由使用者合併（4c06689）。分支 chore/security-hardening（基於 4c06689）。唯讀檢查（gh api，未修改任何設定）：secret scanning、push protection、Dependabot alerts 與 security updates 皆未開啟；main 沒有分支保護，也沒有 ruleset；CI 的 check 名稱為 test-and-container；forks 0。commit email（只判斷是否為 noreply，未輸出地址）：68 個 commit 中有 25 個的作者與 committer 都是同一個非 noreply 地址，時間分布在 2026-11-16 到 2026-11-18，不是只有早期；最早一筆之後 main 上有 66 個 commit，改寫歷史會讓這些 hash 全部改變，已追蹤文件中引用的既有 commit hash 有 58 個。全域 git email 不是 noreply；本 repo 的本機設定已是 noreply。使用者 2026-11-18 決定：(a) 執行，不加 dependabot.yml；(b) 選 A（只防止以後再外洩，不改寫歷史）；(c) 照建議設定。已執行並以 gh api 讀回驗證：secret_scanning、secret_scanning_push_protection、dependabot_security_updates 皆為 enabled；vulnerability-alerts 回 204（已開啟）；automated-security-fixes enabled=true。新增 ruleset「main」（id 27535237，enforcement active，目標為預設分支）：禁止刪除、禁止 force push、必須經 PR（不要求審核人數）、必須通過 test-and-container；未設 bypass。rules/branches/main 讀回這四條規則。email 選 A 後，已公開的 25 個 commit 不改寫；全域 git email 改為 noreply，以及 GitHub 的 Keep my email addresses private 與 Block command line pushes that expose my email，由使用者自行設定，AI 未代為執行，也未驗證。本 PR 是 ruleset 生效後的第一個 PR，會實際測到必須通過 CI 才能合併的規則。下一步：使用者合併本 PR；之後從「引用主題相近但沒有直接支持」、ruff format、重新判讀三方法皆拒答的題目三項中選一項。

目前階段與前進判斷（2026-11-18，修正試題切題解析）：PR #27 已由使用者合併（b3bc6d3）。分支 fix/exam-question-groups（基於 b3bc6d3）。檢查真實試題 PDF 後發現的問題比 PR #27 記錄的更多：(1) 答案欄全形字母（Ａ–Ｄ）未被辨識，i115-1-s1-50、s2-39、s2-40、s3-44、s3-45 共 5 題從未切出，整題併入前一題，所以正式評估實際只涵蓋 248 題中的 243 題；(2)「題目 答案」順序相反的頁首未移除；(3)「二、程式題」大題標題接在前一題；(4) 題組情境與指示句（可能在情境前或後、可能跨行）接在前一題，題組內各題反而沒有情境。修正：exam.py 接受全形字母並轉回 A–D；頁首與大題標題列入雜訊；題組情境從最後一個 (D) 後第一個縮排行切出，移除指示句，加在題組範圍內每一題的前面。測法：先寫 4 個失敗的合成測試（全形與反序頁首、情境在指示句後、情境在指示句前、指示句跨行與大題標題），修正後全數通過；全部測試 160 passed／7 skipped，ruff 通過。真實 PDF 比對（本機）：五卷題號皆連續，共 248 題；與舊版相比 23 題不同（新切出 5、文字變更 18），沒有頁首或指示句殘留；3 題「(A) 出現兩次」是題幹原文引用。重跑：使用者選擇在指令內帶入 PGPASSWORD（從 .env 讀入單一 process 環境變數，未印出、未寫入檔案）；以本機子集設定 data/evaluation/reparse-2026-11-18/manifest.json 執行正式 exam_eval，23 題 × 3 方法共 69 筆完成，索引 ce5090f4…、prompt b9e2e2a7…、程式 54cb88d。combine.py 以 summarize() 合併 225 題正式結果＋23 題重跑：248 題 BM25 204（82.3%）、向量 207（83.5%）、混合 218（87.9%）；混合對 BM25 +5.6 個百分點（CI +2.4 ~ +9.7），向量 +1.2（−2.8 ~ +5.2）；以同一函式重算正式 243 題與已發布數字一致。i115-1-s2-47 加回題組情境後三方法皆答對，PR #27 判為「未涵蓋」是因題目缺情境；判定檔不改寫，於 evaluation.md 加後續更正。結果寫入 evaluation.md（補充小節、更正、證據表）、README 中英版、STATUS。正式 243 題數字不改寫。已開 PR #28，CI 通過（run 44271119216）；未合併。下一步：等使用者合併。

目前階段與前進判斷（2026-11-18，三方法皆拒答 15 題判讀，草稿待使用者確認）：PR #26 已由使用者合併（aaa7e87），repo 已 Public。分支 docs/refusal-review（基於 aaa7e87）。做法：以正式評估相同設定（混合、k=5、外搜關閉、qwen3-vl-8b-fp8；檔案索引 ce5090f4…，避免使用 .env 密碼）重跑 15 題，皆仍拒答，混合 top-5 與正式評估（pg）逐筆相同；另取三方法 top-20，並以關鍵詞搜尋全部 1,389 個片段，確認教材是否涵蓋。題幹混入下一題組的 3 題，手動截掉後重跑。本機檔案在 data/evaluation/refusal-review/（diagnose.py、clean_stem.py、raw.json、clean_stem.json、draft.json、review.md；含試題與教材原文，不進版控）。AI 草稿分類：未涵蓋 12（GRPO、AutoSkill、Dify 對話歷史、Agentic Coding、合約上下文設計、Agent 任務規劃器、Solution Graph、ReAct、Pandas 三題、翻轉破壞字母方向）、圖表 2（Apriori 交易表、描述 A–F）、題幹解析 1（i115-1-s3-43：截掉後答 D＝官方答案）、檢索失敗 0。另發現 243 題中有 7 題題幹混入下一題組文字（exam.py 解析問題），其中 3 題在本 15 題內。使用者 2026-11-18 確認 15 題分類全部同意，並決定本 PR 只放判讀結果、exam.py 修正另開 PR。判定（不含原文）存 examples/ipas/eval/refusal-review-2026-11-18.json，結果寫入 evaluation.md（新增小節、更新 24 題說明、證據表與不支持描述）與 STATUS（下一步改為修正切題解析）。已開 PR #27，CI 通過（run 44268840400）；未合併。下一步：等使用者合併；之後可另開 PR 修正 exam.py 切題（7 題題幹混入下一題組）並重跑受影響題目。

目前階段與前進判斷（2026-11-18，repo 公開）：PR #25 已由使用者合併（bd860a5）。使用者自行將 repo 改為 Public；已以 gh repo view 確認 visibility=PUBLIC，未登入的 HTTP 請求取得 200。本分支 docs/status-public 更新 STATUS 可見性與公開前準備區塊。公開前準備（檢核、PR #22–#25、About／topics）全部完成。可選後續（未授權、未開始）：ruff format（約 31 檔）；三方法皆拒答 15 題逐題判讀；引用主題相近但未直接支持的改善。

目前階段與前進判斷（2026-11-18，GitHub About 與 topics）：PR #24 已由使用者合併。使用者同意照提案修改 About 與 topics（對外動作），已以 gh repo edit 執行並讀回確認：description「Local RAG that cites every answer sentence back to the exact PDF page and version, with BM25/vector/RRF hybrid retrieval, pgvector and vLLM. Example: Taiwan iPAS AI Application Planner exam prep.」；topics bm25、citations、hybrid-search、llm-evaluation、local-llm、pgvector、postgresql、python、rag、retrieval-augmented-generation、traditional-chinese、vllm；homepage 留空。repo 仍為 PRIVATE：改為 Public 使用者尚未同意，未執行。下一步：等使用者決定是否公開（指令：gh repo edit Cheryl33990/ipas-learning-hub --visibility public --accept-visibility-change-consequences）；之後可做 ruff format 與拒答 15 題判讀。

目前階段與前進判斷（2026-11-18，PR C：雙語 README）：PR #23 已由使用者合併（fd0a4f1）。分支 docs/bilingual-readme（基於 fd0a4f1）。使用者確認語言分層：README 中英雙語（英文 README.md 為預設、README.zh-TW.md 為中文），About／topics／PR 與 commit 標題／pyproject description／.env.example／CI 用英文；docs/ 維持中文；docs/internal 不翻譯；程式註解維持中文；prompts、回答與錯誤訊息、profile 必須中文。本輪：git mv README.md → README.zh-TW.md 並加語言切換；新寫英文 README.md，結構與中文版一致，並註明 docs/、prompts 與回答為中文；docs/README.md 改連中文版並附英文連結；pyproject description 改英文。順帶修正：中文 README「為什麼做這個」表最後一列仍寫「樣本太小、尚不足以宣稱勝出」，已與 evaluation.md 不一致，兩版改為「243 題保留題：混合比 BM25 高 5.3 個百分點；向量相對 BM25 的區間含 0」。驗證：腳本比對兩版 README 二級標題數（11／11）與正文數字（排除程式碼區塊與連結後完全相同）、相對連結皆存在；數字對照 evaluation.md。已開 PR #24，CI 通過（run 44266232799）；GitHub API 渲染結果含切換連結、mermaid 與 GIF，尚未目視檢查；未合併。下一步：等使用者合併 PR #24，再提出 About／topics／公開指令，待使用者同意才執行。

目前階段與前進判斷（2026-11-18，PR B：.env.example）：PR #22 已由使用者合併（8d6741e）。分支 docs/env-example（基於 8d6741e）。從 compose.yaml、程式 getenv、CI 與文件整理全部環境變數，新增 .env.example（英文註解，依讀取者分 A Compose 自動讀取／B 主機 Python 須在 shell 設定／C 開發與建置三區；每項註明用途、必填與預設，值一律佔位符；未讀取 .env 實際值）。查核發現：RAG_PORT 只告訴 UI 連哪個埠，serve 本身用 --port（預設 8100）；IPAS_CODE_VERSION 只在 git 不可用時作為後備；compose 的 app 容器 LLM_MODEL 由 LLM_SERVED_NAME 帶入。.gitignore 的 `.env` 規則不排除 .env.example（git check-ignore 確認），未改 .gitignore。setup.md 改為由範本複製 .env、移除「repo 為 private」句；README、custom-data、SECURITY 加上引用。驗證：docker compose --env-file .env.example（三個 profile）config 通過；PowerShell 複製指令與 PGPASSWORD 擷取在暫存資料夾實跑可用；git diff --check 通過。只改文件與範本，未跑 pytest（CI 會跑）。已開 PR #23（6effd01），CI 通過（run 44264028240）；未合併。下一步：等使用者合併 PR #23，再做 PR C（英文 README）。

目前階段與前進判斷（2026-11-18，公開前成熟度檢核與架構清理）：main 5891f4c（PR #21 已合併）。檢核（以首次閱讀的資深工程師角度）：47 個 commit 歷史未曾追蹤 data/、PDF、.env，未發現密鑰或本機路徑，tracked 檔無教材／試題長段原文；25 個 commit 作者 email 為個人信箱，使用者決定接受（PR refs 會保留舊 commit，改寫歷史也無法完全移除），本 repo 本機 git 設定改用 noreply；範本 repo problem-def-template 已由使用者公開，連結回 200，選 (a) 保留連結。使用者確認並授權的範圍：PR A（本分支 chore/public-cleanup）刪除探索期模組 explore2／explain／record／scoring 與其測試、拆分 rag.answer、加入 ruff check；之後依序 PR B（.env.example）、PR C（英文 README）、最後提出 About／topics／公開指令待使用者同意。rag.answer 測法：既有 test_rag 約 40 個 answer 測試＋一次性等價腳本（11 種情境含修正、選擇題、同頁多段、外部、無證據、拒絕），重構前後完整輸出逐位元相同（腳本與輸出在 session 暫存，不進版控）；answer 由約 83 行降為 43 行。驗證：uv run pytest --basetemp 暫存 156 passed／7 skipped（移除 14＋2 個探索模組測試，原 172）；ruff check 通過；demo 六情境符合預期；git diff --check 通過。未做：ruff format（會改 31 檔，另開 PR）；乾淨新機安裝仍未驗證。已提交 742c56b 並開 PR #22，GitHub Actions CI 全部步驟通過（run 44263376325）；未合併。下一步：等使用者合併 PR #22，再做 PR B（.env.example）。

目前階段與前進判斷（2026-11-18，答對題理由與引用抽樣判讀）：PR #20 已由使用者合併（71ef78a）。分支 docs/reasoning-review（基於 71ef78a），未提交。從混合答對 212 題中每卷隨機抽 4 題（random.Random(0)），以正式評估相同設定重跑取得原文（20 題選項皆與正式評估相同），產出本機對照表 data/evaluation/review-sample/review.md（含試題與教材原文，不進版控；腳本 sample.py、原始輸出 raw.json 同處）。使用者（作者本人）判讀：理由對 20（i115-1-s3-48 原誤填「支」，使用者確認為「對」）；引用支 18、部 2（b115-2-s1-30 引用 NLP 概論而無顯著性圖說明；i115-1-s3-48 引用章末練習題題目）、不 0。判定（不含原文）存 examples/ipas/eval/reasoning-review-2026-11-18.json，結果寫入 evaluation.md、README、STATUS。另發現 i115-1-s3-48 題幹混入下一題組情境文字（試題解析問題）。非獨立第三方審查。使用者授權提交並開 PR。

目前階段與前進判斷（2026-11-18，保留題評估完成，審查與交付）：PR #19 已由使用者合併（132ea9a），本分支基底 c82fcb1 已在 main 內。正式評估 729 筆全部完成，無中斷：BM25 199／243（81.9%）、向量 204（84.0%）、混合 212（87.2%）；混合對 BM25 改善 17、退步 4，差 +5.3 個百分點（成對 bootstrap 95% CI +1.7 ~ +9.0），向量對 BM25 CI −2.1 ~ +6.2 含 0。檢索 p50 21／245／242 ms，生成 p50 約 7 秒。錯誤 5 筆皆為修正後仍引用不存在的 id；補全觸發 5 筆（4 題）；修正 46 筆；三方法皆錯 24 題（15 題皆拒答，原因未人工判讀）；字詞警告約六成回答出現，雜訊高。結果填入 docs/evaluation.md、README、STATUS；逐筆輸出留 data/evaluation/heldout-2026-11-18/（不進版控）。驗證：172 passed／7 skipped，diff check 通過。未做：理由／引用語意判讀、拒答題逐題判讀。下一步：提交並開 PR。

（以下為同日稍早紀錄）保留題評估實作：PR #19（MIT、移除範本）當時已開，未合併。使用者選定 240 題方案並授權執行。分支 feat/heldout-eval（基於 chore/public-prep c82fcb1），未提交。新增 exam_eval.py（官方答案自動比對、三方法輪換、可續跑、成對 bootstrap、報告不含題目原文、code_version 未提交時加 +dirty）與 examples/ipas/eval/heldout.json（5 卷 243 題）；試跑 3 題×3 方法發現模型少寫片段序號導致拒答，經使用者選 A，新增 rag.complete_chunk_ids（唯一對應才補全並記 completed_citations）。測試 172 passed／7 skipped。正式評估 2026-11-18 背景執行中：索引 ce5090f4…、qwen3-vl-8b-fp8、prompt b9e2e2a7…、web none、k=5，輸出 data/evaluation/heldout-2026-11-18/。下一步：完成後填入 docs/evaluation.md 與 README，提交並開 PR。

目前階段與前進判斷（2026-11-18，公開前準備，審查與交付）：PR #18 已由使用者合併（5f0f098，CI pass）。使用者決定：程式採 MIT、移除協作範本、評估試題先列清單。分支 chore/public-prep（基於 5f0f098），未提交。新增 LICENSE（MIT，Copyright 2026 Cheryl33990）與 pyproject license 欄位（wheel metadata 為 License-Expression: MIT，uv lock --check 通過）；查得 problem-def-template 為作者自有私人 repo（HEAD 仍為 4c73a73），本機 docs/internal/workflow 與其差異僅路徑改名與 metadata 格式，故移除 35 檔，AGENTS、PR 範本、internal README、brief、progress、readme_history、驗證紀錄的連結改指範本 repo 4c73a73；README／STATUS／THIRD_PARTY_NOTICES／examples 授權敘述改為 MIT；依使用者查證與法源（產業人才能力鑑定辦法，法源產業創新條例第 18 條第 2 項），逐選項解析判斷可保留並記理由與限制。驗證：162 passed／7 skipped；39 份 Markdown 失效連結 0；EVIDENCE 58 個測試名稱皆存在。評估試題盤點：本機 14 份公告試題皆可解析並附官方答案（每份 39–50 題）；開發期間 115 年第三次初級科目 1 大量使用，其他梯次僅零星 1–2 題；115 年第一次中級三科完全未用。下一步：使用者選定保留測試集後實作批次評估。

目前階段與前進判斷（2026-11-18，通用管線＋iPAS 單一範例，審查與交付）：分支 docs/public-presentation（基於 09947fb），未提交。第一段：參考 Hsiang-Tang/canopus 的公開呈現，新增離線示範、docs/EVIDENCE.md、docs/STATUS.md、SECURITY.md，重寫 README，CI 加示範步驟，pyproject 描述更新。第二段（使用者 2026-11-18 決定：勞基法只移出公開文件、示範改用自寫 iPAS 筆記、套件名維持 ipas_hub）：參考 Azure-Samples/azure-search-openai-demo、zylon-ai/private-gpt、Langchain-Chatchat 等做法，新增 profile.py（prompts/answer.txt 改為共用契約＋{{intro}} 等欄位；iPAS profile 組出的 prompt 雜湊等於抽出前 b9e2e2a7…，歷史 prompt_sha256 可比較；未指定時用通用設定），ask／serve 加 --profile，路由可選 profile（rag 指向 iPAS，labor-law 改用通用設定）；新增 fetch.py 與 cli fetch（https、SHA-256 不符不留檔、不覆寫不同內容；download_base 放設定頂層以免改變既有 index_id）；維基來源標示 CC BY-SA 4.0、授權連結與「經模型改寫」；iPAS 設定搬到 examples/ipas/（knowledge-base*.json、profile.json、sample/notes.json 自寫筆記、README），index 預設 --config 同步；demo 改用自寫筆記與 iPAS profile；docs/documents.md 改為 docs/custom-data.md（換資料三要素），docs/examples/labor-law.md 移到 docs/internal/project/examples/ 並修連結；setup、architecture、environment、THIRD_PARTY_NOTICES、EVIDENCE、STATUS 同步；Dockerfile／.dockerignore 加入 examples。驗證：Windows 159 passed／7 skipped（pg 未設 DSN 略過）；Docker test 目標 159 passed／7 skipped，runtime 映像 --network none 可跑 demo；cli fetch 對本機五份教材皆 present，另實際自官方下載初級科目 1 至暫存路徑、雜湊相符後刪除；EVIDENCE 55 個測試名稱皆存在；74 份 Markdown 只剩既有範本佔位連結 1 個；README 示範輸出與實際一致；uv lock --check、git diff --check 通過；hosted CI 未跑；真實 LLM 未重跑。未決（作者決定）：LICENSE、explanations 逐選項解析的權利、repo 公開與 GitHub 描述、操作畫面錄製。補充（同日）：使用者錄製 GIF（真實 vLLM、iPAS profile、rag 路由）時，非選擇題「請問差分隱私與K匿名化的差異」回答末尾出現「答案：B」；送出的 prompt 與改版前相同，屬既有行為。新增 rag.drop_unasked_choice：題目無選項時由程式移除「答案：X」並記錄 removed_choice，選擇題不變；3 項新測試，2 項既有選擇題測試補上選項；Windows 162 passed／7 skipped。使用者重啟 serve 後重錄（非選擇題「請問差分隱私跟同態加密的差異」，回答末尾已無「答案：X」，引用連到 PDF 第 172 頁），即為本版在真實 vLLM 上的人工確認。GIF 由原檔（桌面，2466×1365、37 秒，未修改）裁切聊天欄與 PDF 區、輸入 2 倍速、等待 4 倍速並加字幕、PDF 留 3 秒、縮至 960px，輸出 docs/assets/demo.gif（16.6 秒、4.6 MB），放入 README「實際畫面」。下一步：使用者看 diff，授權後提交與開 PR。

目前階段與前進判斷（2026-11-17，分支清理完成）：使用者明確要求檢查並刪除雲端舊分支。本機／遠端 main 為 09947fb，工作樹開始時乾淨；原遠端共 18 個分支、無開啟中的 PR。17 個非 main 分支逐一以 merge-base 與 rev-list 核對，皆為 main 祖先、未合併提交數 0，且對應 PR #1–#17 全部已合併、head SHA 相符；刪除前的名稱／SHA 存於 data/review/branch-cleanup-20261117.json。已以 atomic push 與各分支預期 SHA 的 force-with-lease 完成 17 個遠端分支刪除，fetch --prune 後 ls-remote --heads 確認只剩 main，SHA 未變。本機分支保留，程式與服務未改，不執行應用測試。本輪清理完成，無待刪遠端分支；本段為本機未提交紀錄，不另開補記 PR。

目前階段與前進判斷（2026-11-17，文件整理提交與合併）：使用者詢問 docs/internal 是否應忽略，並明確授權討論後提交、開 PR 與 merge。判斷為保留版控：此處含設計／驗證及解析工具所需紀錄，internal 並非私密；README／gitignore 註解已說明，本機草稿沿用 data/review。GitHub 查核目前 repo 為 private，本輪不改可見性。開始為審查與交付；沿用前輪程式 131 passed／7 skipped 與連結／產生器驗證，提交前再檢查實際 staged diff、機敏資料與搬移完整性；CI 須對應本批 head 通過才依授權合併。保留智慧財產與公開準備缺口，AI 自查不冒充真人批准。最終提交、PR、CI 與 merge 識別記在該 PR 和回覆，不另開補記 PR；此紀錄隨本批提交。

目前階段與前進判斷（2026-11-17，面試作品集文件整理完成）：可送使用者審查。README 聚焦用途、工程重點、架構、實測硬體與使用入口；公開文件為 docs/{README,architecture,environment,setup,documents,evaluation}.md 與 docs/examples/labor-law.md。64 個原有檔案搬移，歷史／協作集中 docs/internal/project、docs/internal/workflow；AGENTS、PR 範本、explore2／explain 讀寫路徑同步修正。Markdown 頁頂 metadata 全改 HTML 註解，產生器同步，歷史狀態與證據保留。硬體查核為 Ryzen 7 9800X3D／8C16T、32 GiB RAM、RTX 5070 Ti 16 GB、Windows 11 Pro build 26200，詳細軟體版本見 [環境](../../environment.md)。初次受限 CIM 拒絕及 Docker／uv 不可執行後，經工具核准在使用者環境完成唯讀查核；未讀序號或變更服務。

本輪驗證：基底 ceea64a＋累積工作樹；`.venv/Scripts/python.exe -m pytest -q -p no:cacheprovider --basetemp=data/test-tmp/docs-layout-20261117` 為 131 passed／7 skipped（PG_TEST_DSN 未設定），3.05 秒；50 筆探索標註可讀、render_public 與搬移後解析全文一致。70 份 Markdown 無頁頂 YAML 表格；本機連結無新增斷鏈（原範本 HTML 註解中的示意「路徑」保留），diff check 通過。原始資料／索引未改；未重跑真實模型、Docker build、hosted CI 或 GitHub 頁面目視。Git 尚未 stage，搬移會先顯示舊檔 D／新檔 ??，不是丟棄歷史。未提交／PR／合併／開源發布；下一步使用者審閱公開入口，另批處理既有授權與品質缺口。

目前階段與前進判斷（2026-11-17，面試作品集文件整理開始）：使用者要求實際硬體環境、精簡公開目錄與移除頁頂 metadata 表格。已授權文件結構調整；方案為公開文件集中 docs、協作與歷史集中 docs/internal，AGENTS／產生器引用同步更新；metadata 改 HTML 註解。事前測法：搬移前記錄本機相對連結基線，搬移後確認無新增斷鏈／舊路徑，檢查產生器輸出及既有測試；不變更 RAG 行為與運作服務。硬體唯讀核對，不收錄序號或機器名稱。下一步完成搬移、環境表與 README 精簡／AI。

目前階段與前進判斷（2026-11-17，開源與智慧財產盤點完成）：新增根目錄 [THIRD_PARTY_NOTICES.md](../../../THIRD_PARTY_NOTICES.md)，列主要工具／模型用途、lock／Compose 版本依據、官方授權來源、資料與再散布邊界，README／brief 已連入。查核官方 LICENSE／模型卡、Docker Desktop／Wikimedia 條款及臺灣著作權法；本機 metadata 發現 Psycopg LGPL-3.0-only、NumPy／PyTorch 多重條款。Qwen 固定 revision 的 LICENSE 未能讀取，僅確認官方模型卡 Apache-2.0；未冒充精確 artifact 查核。git ls-files data 與指定 PDF／圖片／向量／權重副檔名無追蹤結果；文件 51 個本機連結及 diff check 通過。本輪純文件未重跑應用測試，前輪 131 passed／7 skipped 只屬前輪。結論為可送文件審查，非法律合規保證；本專案／模板授權、教材與解析公開權利、維基輸出授權告知、完整映像及傳遞依賴盤點仍待處理。下一步由作者決定分享形式與程式授權，依實際交付 artifact 完成權利核對；本輪無公開、提交、部署或對外聯絡。

目前階段與前進判斷（2026-11-17，開源與智慧財產盤點開始）：使用者要求說明開源工具並符合智慧財產。沿用前輪未提交文件，核對 pyproject／uv.lock／Docker／模型設定、官方授權與資料來源政策；先建立清單與分享邊界，再檢查連結及差異。未完成條件為精確套件／映像所含全部授權、教材再利用權限與本專案授權決定；不將工具開源或非商業使用推定成所有素材均可再散布。未授權公開發布；下一步補授權說明／AI。

目前階段與前進判斷（2026-11-17，side project 盤點完成）：文件實作與 AI 自查完成，可送使用者審查。README 已重整為產品／架構入口；新增 requirements、一般 PDF 快速開始及[嚴格審查](validation/2026-11-17-side-project-review.md)，原 README 封存 readme_history.md，修正 AI 架設文件的過期分庫指引。基底 ceea64a 加本輪純文件差異；131 passed、7 skipped（未設定 PG_TEST_DSN），52 個本機連結與四段 PowerShell 語法檢查通過、CLI 選項核對與 diff check 通過。尚缺乾淨新機重現、可分享示範／人工品質評估、生成 prompt 通用化及授權選擇；建議下一輪先補自寫 PDF 示範與分庫案例，候選判準未視為使用者接受。未改程式、服務、資料庫或索引，未提交／PR／合併／發布；審查不是品質驗收或整體結案。

目前階段與前進判斷（2026-11-17，side project 嚴格盤點）：探索與文件修訂。使用者授權檢查完整度、重整 README、補充 requirements 與通用文件 RAG 定位。基底 ceea64a2502b1f44d5d67842c61b0c4761aa5620，開始時工作樹乾淨。最小證據為程式／設定／測試／既有驗證交叉核對；測法為現有離線測試、CLI 範例、相對連結及 diff 檢查。未達條件為陌生人重現、內容品質及分享門檻；本輪不改執行行為、不操作現有服務。下一步完成 README、通用匯入說明與具優先序的審查發現／AI。

目前階段與前進判斷（2026-11-17，本批交付）：使用者已確認本次進展並明確授權提交、開PR與合併。feat/document-knowledge-bases基底c4bd89d，受審範圍為一般PDF、勞基法獨立庫、模型分庫路由、測試及操作文件；提交前重跑138 passed（含本機pg），未改動運作中的服務。AI自查可送審，依本批hosted CI結果合併；最終CI／merge SHA以同一PR紀錄為準，不另開合併補記PR。本筆與末筆隨功能同批提交，品質缺陷及未驗證範圍仍保留。

目前階段與前進判斷（2026-11-17，使用者工作區試用與設定說明）：使用者已實際試用並確認勞基法回答到問題、詢問機器學習時不提供解答（OK）；這是該次操作確認，不推定全面品質驗收。截圖中AnythingLLM向量計數0屬其內建LanceDB空工作區；自建RAG另查pgvector，唯讀核對ipas為1,389／1,389個向量、labor-law為51／51個向量，皆1,024維。說明兩層設定與搜尋參數差異，不改目前運作設定。

目前階段與前進判斷（2026-11-17，勞基法工作區已啟用）：本機操作驗證完成、可供使用者試用。使用者要求直接執行並給連結；已啟動共用8100，rag→ipas／維基、labor-law→labor-law／web none，沿用現有勞基法工作區並實跑2題。138測試通過，UI頁HTTP與實際工作區SSE／PDF可用，原rag設定保持；工時題的變形工時補充概括過度已記內容缺陷。原8101臨時服務已由共用入口取代並停止，db／ui／vLLM保留。工作區連結與啟停見labor_law_setup.md；未提交合併或對外發布。

目前階段與前進判斷（2026-11-17，勞基法實作）：實作完成、審查與試用。feat/document-knowledge-bases 在 main c4bd89d 加未提交變更；一般 PDF／--kb／跨庫拒絕已實作，勞基法官方 PDF 建立 51 塊、1,024 維索引 6f1226f8… 並載入 pg。132 個測試通過（含資料庫），4 題真實檢索與 1 題 LLM／HTTP 引用管線通過；不宣稱法律或整體品質驗收。操作見 labor_law_setup.md，原 8100 未動，多庫重啟 iPAS 須加 --kb ipas。未提交、開 PR 或發布，詳見末筆。

目前階段與前進判斷（2026-11-17，通用 PDF 與知識庫隔離）：定義轉設計。使用者將範圍擴至內部文件／法條等文字型 PDF，要求文件與測試分割，並同意上一輪順序。已更新 brief，核對既有 SQL 依 index_id 隔離、預設卻選全域最近索引的限制；第一批候選為通用 PDF、明確知識庫選擇、跨庫不召回及測試資料隔離。尚未改程式／資料庫或確定重大架構，下一步定介面、相容策略與逐項測法。

目前階段與前進判斷（2026-11-17，可換教材的 RAG side project）：定義階段。使用者明確提出可擴充非 iPAS 教材、以模型知識或 web 補強，以及供他人參考的完整產品體驗；已寫入 brief 的「產品方向更新」。缺口為文件格式／匯入方式、無依據補充政策與驗收邊界。一般 PDF 與來源分層屬 AI 候選方案，未當作已確認 AC；本輪不直接改 parser／prompt。下一步將通用教材匯入、回答來源與示範交付拆成可驗證小批次。

目前階段與前進判斷（2026-11-17，新手交接與效能證據盤點）：本輪從探索／文件設計進到審查。使用者已親自看見資料庫向量，詢問完整度、新手／AI 架設文件與混合搜尋說服力。已建立新手手冊、AI 架設指引與證據盤點，README 更新現況；只新增文件，未修改檢索。新機從零生成模型路徑與新手實測未通過驗證，評估方案為暫定未採用；未執行新 benchmark、提交或發布。詳見末筆。

目前階段與前進判斷（2026-11-17，本輪交付完成）：使用者明確授權提交、開 PR、合併。已提交 e9bdd9e，建立 [PR #15](https://github.com/Cheryl33990/ipas-learning-hub/pull/15)，本批 CI 通過後轉 ready 並合併為 c4bd89d。本機 main 已快轉同步。交付證據見末筆；部署、介面試用與品質驗收尚未完成。本段及末筆為合併後本機補記，尚未提交。

目前階段與前進判斷（2026-11-17，本輪接手審查）：審查與交付。受審版本為 chore/data-layout-intermediate、基底 127f204 加未提交的 13 檔變更。README 的 UTF-8 讀檔及五科操作說明已修正，本輪單元測試與真實教材回歸通過，AI review 判斷可提交並開 PR；合併仍須本批 CI 通過及負責人最後決定。尚未提交、開 PR 或合併；答題品質及人工勘誤複核未驗收。詳細證據見末筆。

本檔是當前工作入口。第一輪結果保留；第二輪解析與補記分別由 PR #1、#2 合併，main 為 5cf7d96。第三輪先做雙科檢索、Docker、CI/CD 與 MLOps 基礎，LLM 下一步再選。使用者已回覆「當前的內容 OK」，接受目前原型；第廿一筆記錄主機及 Docker 37 個測試通過、新 8 題基準三種檢索各 5／8。檢索限制、hosted CI 及 LLM 未驗證項保留。docs/rag-next-iteration-plan 分支尚未 commit 或推送，本次內容接受不當作提交授權。

第二十四筆完成指定未命中診斷：24 組前五頁碼序列與歷史一致，原結果維持各 5／8；5 題、9 組未命中的排名與片段支持範圍見[診斷](validation/2026-11-16-retrieval-miss-analysis.md)。建議先做獨立的支持範圍標註版評估 v2，尚未採用；原排序、索引、案例與解析未變。AI 判讀待關鍵人工確認。

第二十五筆：使用者已同意 v2 方案；[v2 結果](validation/2026-11-16-retrieval-support-v2.md)完成全 8 題、90 筆片段標註與 24 組凍結結果重評，120 個前五位置均有分類。方法採用與內容判讀分開：標註仍為 AI 待審，原 v1 保留，未改排序或選 LLM。資料主來源為 data/evaluation/rag-retrieval-support-v2.json；原文對照與獨立驗證腳本在同目錄，不進版控。

目前進度（第三十八筆）：使用者已批准最終 29 檔 diff 的 commit／push／Draft PR；已提交並推送 b38e031，建立 [Draft PR #3](https://github.com/Cheryl33990/ipas-learning-hub/pull/3)。目前為程式審查與雲端 CI 待確認階段；三組試用已回覆，本輪先前 Windows／Docker 各37項測試通過。上方及歷史紀錄按當時狀態保留，最新動作以此與末筆為準。本筆交付紀錄為提交後補記，尚未提交。

目前進度（第六十四筆）：PR #14 已合併為 127f204。data/raw 已改為級別／類型兩層、官方檔名；中級三科教材與 AI 整理的中級勘誤已納入新索引 ce5090f4…（已載入資料庫），中級試題 6 題實跑 5 題引用中級教材。未提交，待使用者審查。見末筆。

目前進度（第六十三筆）：刪除多下載的模型檔並修正因此發現的載入問題；聊天回覆改為每句分段、瀏覽器開端點時顯示說明頁；與 README 修正一起提交、開 PR 並合併。接著調整資料夾並納入中級教材。見末筆。

目前進度（第六十二筆）：PR #13 已合併為 a8b085f、main CI success。依 README 在全新 clone 從頭重現成功；發現 README 的模型下載指令會多抓 2.3 GB，已在 docs/repro-verification 修正，未提交。AnythingLLM 畫面經 --store pg 的操作待使用者試用。見末筆。

目前進度（第六十一筆）：PR #12 已合併為 96d91cb；預設檢索方法改為混合（兩種儲存皆同，沒有向量時自動改用 BM25 並提醒）；feat/pgvector 提交並開 PR，待同意合併。見末筆。

目前進度（第六十筆）：PostgreSQL＋pgvector 已在 feat/pgvector 實作並實機驗證（資料庫與檔案索引檢索結果相同、serve --store pg 可用），未提交，待使用者審查；PR #12 待同意合併。見末筆。

目前進度（第五十七筆）：選擇題改為一定明寫「答案：X」、⚠ 註明是否為題目用詞、圓括號內的 id 會清除；同 8 題重跑 8 題都明寫並與官方一致。準備提交並開 PR，之後做 pgvector，見末筆。

目前進度（第五十六筆）：PR #10、#11 已合併，main 為 7371408、CI success。官方資源 17 份已下載到 data/raw/ 的新子目錄；新試題抽 8 題試跑皆選出官方答案，並記下四項觀察到的問題。pgvector 細部設計待提，見末筆。本筆與第五十五筆尚未提交。

目前進度（第五十五筆）：PDF 頁碼提交為 135e1a1、開 PR #11；PR #10、#11 皆待使用者同意合併。試題下載網址與大小已列出，等使用者確認範圍，尚未下載，見末筆。

目前進度（第五十四筆）：第二步已提交為 9814af5、開 PR #10（CI pass，待使用者同意合併）。PDF 頁碼與教材連結在分支 feat/pdf-page-links 實作完成並實機核對，未提交；AnythingLLM 畫面上點連結尚未驗證，見末筆。

目前進度（第五十三筆）：新對話接手並核對狀態；第二步變更（端點＋AnythingLLM）已備妥 diff，等使用者同意提交與開 PR。之後依序做 PDF 頁碼與教材連結、試題下載、pgvector，做法已提案待確認，見末筆。

目前進度（第五十二筆）：PR #9 已合併為 222013a；使用者試用後決定補 PDF 頁碼（可連到教材該頁）、下載其他試題、加入 pgvector。第二步變更仍未提交，見末筆。

目前進度（第五十一筆）：PR #9 已開、CI pass、待合併；第二步的 OpenAI 相容端點與 AnythingLLM 介面已實作並實機跑通 3 則，未提交，見末筆。

目前進度（第四十九筆）：LibreChat 與 AnythingLLM 內建 RAG 已用相同 6 題加勘誤探針實測並與本專案並排，見末筆；等使用者決定是否保留自建檢索、補 PDF 頁碼及第二步的平台。compose.yaml 與本筆未提交。

目前進度（第四十八筆）：第四十七筆補記經 PR #8 合併為 cac0f1c，main CI success；網頁介面平台的授權已查證並提出候選比較，等使用者選定實測平台與同意下載映像。本筆尚未提交，見末筆。

目前進度（第四十七筆）：PR #7 已合併為 7ecb211，main CI success；下一步在新對話做網頁介面選型（現成平台＋本專案 RAG 端點）。本筆補記與 brief 修訂尚未提交。

目前進度（第四十六筆）：PR #6 已合併為 877feb4；在 feat/web-search-context 實作外部搜尋前後文與英文維基備援，未提交，見末筆。

目前進度（第四十五筆）：第四十四筆補記經 PR #5 合併為 add04c5；在 feat/sentence-citations 實作逐句引用與字詞核對，未提交，見末筆。

目前進度（第四十四筆）：PR #4 端到端 RAG 已於 2026-11-17 合併為 7c74cbe，PR 與 main 的 CI 均通過；本筆合併補記尚未提交。以下第三十九筆段落為歷史狀態。

目前進度（第三十九筆，取代上段的「CI 待確認」狀態）：實際查證 PR #3 已於 2026-11-16T10:30:32Z 合併為 7376873，PR 與合併後 main 的 hosted CI 均為 success。本機 main 已快轉至 7376873；第三十八、三十九筆補記在新分支 docs/record-pr-3-merge 的工作樹，尚未提交。獨立真人程式審查仍無紀錄，合併不等於品質驗收、部署或結案。MAE 外部補證的可追溯化方案已獲使用者接受並實作（第四十筆），13 條主張待人工審查，全部變更尚未提交。

## 初始化與路徑對照
- 模板來源／採用 commit：problem-def-template `4c73a73`；本 repo 初始 commit `c6f651c`
- 專案目標與 AC 主來源：[brief.md](brief.md)
- 程式：src/ipas_hub/（Python，用 uv 管理，相依套件在 pyproject.toml）。探索二的進入點是 `uv run python -m ipas_hub.explore2`
- 第三輪程式：knowledge.py（雙科版本化索引）、cli.py（index／search／evaluate；ask 為未實測生成草案）、rag.py 與 prompts/answer.txt（後續生成契約）。Dockerfile、compose.yaml 與 .dockerignore 在 repo 根目錄；.github/workflows/ci.yaml、delivery.yaml 為尚未推送執行的 CI／手動交付設定。
- 第三輪設計與證據：[設計](design/rag-prototype.md)、[本輪驗證](validation/2026-11-16-docker-retrieval.md)。來源清單 config/knowledge-base.json；科目 2 勘誤替換在 data/index/subject2-errata-patches.json，不進版控。索引在 data/index/kb/，執行紀錄在 data/runs/，新基準在 data/evaluation/，都不進版控。
- 可執行測試：tests/test_core.py、tests/test_explain.py，用 `uv run pytest` 執行；目前 uv 存取遭拒，可用 `.venv/Scripts/python.exe -m pytest -p no:cacheprovider`
- 原始資料：data/raw/（guide、errata、exam 三個子目錄），已由 .gitignore 的 data/ 規則排除
- 科目 2 教材：data/raw/guide-subject2/（刻意與科目 1 的 guide/ 分開，避免既有探索程式選錯 PDF）；擷取文字與查證腳本只在 data/index/。解析 JSON 的 additional_guides 記檔名、來源識別與雜湊。
- 索引與切塊：data/index/（同樣被排除）。目前有 errata_patches.json（人工從勘誤表整理的替換字串，含教材原文所以不進版控）與 explore2_results.json（探索二的原始輸出）
- 逐選項解析：資料檔 explanations/115-3-subject1.json（主來源），閱讀用 [explanations/115-3-subject1.md](explanations/115-3-subject1.md) 由 `uv run python -m ipas_hub.explain` 產生；兩者都不含題目原文，進版控
- 雙科參照：閱讀用解析開頭提供 50 題索引，引用明列科目、頁碼與支持程度；目前 21 題列有科目 2 依據或相關頁，不能視為 21 題已確認實際命題出處。對照檔重產如與原檔不同會另存 data/review/115-3-subject1-review.generated.md，原筆記保留。
- 複核對照：data/review/115-3-subject1-review.md（含題目原文，不進版控）；判定記在 [validation/2026-11-16-explanation-review.md](validation/2026-11-16-explanation-review.md)
- 探索二結果：[discovery/exploration-2-results.md](discovery/exploration-2-results.md)，進版控，只記題號與頁碼
- 外部下載：PyPI 套件（pypdf、numpy、sentence-transformers 及其相依，含 torch）；Hugging Face 模型 BAAI/bge-m3，存在使用者的 Hugging Face 快取，不在 repo 內
- 探索一紀錄表：[discovery/exploration-1-record.md](discovery/exploration-1-record.md)，進版控，只記題號、答案、頁碼與分類，不含題目或教材原文
- 已建立的決策／設計／實驗／驗證結果：只有上列探索一紀錄表；其餘需要時新增
- 裁剪與 N/A 理由：docs/template-maintenance 已移除（只屬於模板本身）；教學 examples 保留
- 專案負責人與 review／合併方式：使用者本人；合併方式待確認

### 初始化待辦
- [x] 根 README 改寫為本專案介紹，移除模板維護入口（2026-11-16）
- [x] 移除 docs/template-maintenance（2026-11-16）
- [x] .gitignore 加入原始資料與索引的路徑：data/（2026-11-16；已用 git check-ignore 確認 data/raw 與 data/index 被排除）
- [ ] 確認 AI 工具是否自動讀取 AGENTS.md：Claude Code 在 2026-11-16 這次工作階段有自動載入；其他工具未測

## 目前階段與前進判斷

依 [方法論導航](https://github.com/Cheryl33990/problem-def-template/blob/4c73a73/docs/workflow/guide.md#method-map) 判定，按本輪任務更新，不代表整個專案的百分比。

| 任務／本輪範圍 | 目前階段 | 已有最小產出／證據連結與版本 | 未達條件／待確認或風險 | 前進判斷 | 下一個最小動作／負責人 |
|---|---|---|---|---|---|
| iPAS 改寫檢索與生成 | 探索 | `81088e7` 的 [共同重排](../../retrieval-experiments.md#三路共同重排2026-11-19) 與 [受限解析及回退](../../evaluation.md#表格與簽名的受限解析及回退2026-11-19) | 解析覆蓋 6／13，附註脫離欄位時仍誤放 | 可交付本機結果；結束此解析候選 | 候選端到端回歸停止；真實教材引用盲判另列／AI 探索 |
| 引用關鍵主張 | 探索 | D02／D03 校準草案與九段真實教材人工對照 | 真實弱支持僅一段，未有作者標為不支持的案例 | 可交付本批統計，留在探索 | 補多種主張缺口或矛盾的真實回答再盲判／使用者與 AI |
| 第八輪：PDF 頁碼與教材連結（引用定位 v0.6） | 審查與交付（實作完成，待使用者看 diff 與畫面試用） | 分支 feat/pdf-page-links（基於 9814af5），未提交；[設計 v0.6](design/rag-prototype.md)；Windows 98 passed；新索引頁序核對與端點實跑見第五十四筆 | AnythingLLM 畫面上連結是否可點、是否跳到該頁未驗證（瀏覽器自動化工具連不上）；實機只跑 1 則；Docker test 目標未跑 | 可送審；畫面驗證需使用者重啟 serve 後點一次 | 使用者看 diff、重啟 serve 試點連結、同意提交／使用者 |
| 第七輪：網頁介面（現成平台＋本專案 RAG 端點） | 實作（第二步：端點＋AnythingLLM；第一步比較已完成） | brief 第四輪「網頁介面」列；授權查證見第四十八筆、並排實測見第四十九筆 | 實機只跑 3 則；畫面排版未經 AI 檢視（使用者已親自試用）；沒有多輪對話；引用只有章節頁碼；變更未提交、無獨立真人程式審查 | 可送審：使用者已選 AnythingLLM 並試用（第五十、五十二筆）；Windows 92 passed（第五十三筆實跑） | 使用者看 diff 後同意提交與開 PR／使用者；之後 PDF 頁碼與連結、試題下載、pgvector／AI 提案待確認 |
| 第六輪：外部搜尋前後文＋英文維基備援（v0.4） | 已合併（2026-11-17，PR #7 → 7ecb211） | 分支 feat/web-search-context（基於 877feb4）；[設計 v0.4](design/rag-prototype.md)；77 passed（Windows）；同 6 題實跑見第四十六筆 | 6 題結果不代表泛化，第 15 題前後結果不穩；維基 429 限流；中文相關性規則仍放過部分無關頁；Docker 未跑 | 同 6 題由 3 對／1 錯／2 不足變為 6 題皆選出官方答案 | 無（已合併；限制保留於第四十六筆） |
| 第五輪：逐句引用＋字詞核對（生成契約 v0.3） | 已合併（2026-11-17，PR #6 → 877feb4） | 分支 feat/sentence-citations（基於 637944a）；[設計 v0.3](design/rag-prototype.md)；67 passed（Windows）；vLLM 實跑 6 題（第 28 題＋8 題以外 5 題），見第四十五筆 | 字詞核對會漏標（第 15 題掛到 RANSAC 條目未被標出）；檢索／維基搜尋對 LIME 等詞找不到依據，2 題回依據不足；1 題證據在手仍推理錯（第 15 題）；Docker 未跑 | 逐句標示已可用；核對只是輔助提示 | 無（已合併；限制轉入第六輪） |
| 第四輪：端到端 RAG（教材＋維基百科＋vLLM） | 已合併（2026-11-17） | PR #4：ef67cea → 合併提交 7c74cbe；PR CI 與 main CI（run 44004961566）皆 success；57 passed；8 題實跑與使用者試用見第四十一、四十二筆 | 引用只檢查 id、不檢查內容是否支持該句；8 題不代表泛化；向量／混合檢索未做端到端；pgvector 未做；無獨立真人程式審查 | 合併完成，不等於品質驗收或結案 | 新對話接續：先提交本筆補記，再選下一項（建議引用逐句化與內容核對） |
| MAE 外部補證可追溯化 | 停止（2026-11-17 使用者決定刪除） | 登錄檔、evidence.py 與其測試已刪除且從未提交；過程見第三十九、四十筆 | 無 | 停止：外部依據改由 RAG 即時搜尋提供 | 無 |
| 第三輪 PR #3 交付 | 已合併（2026-11-16 實際查證） | b38e031 → 合併提交 7376873；[PR #3](https://github.com/Cheryl33990/ipas-learning-hub/pull/3)；CI run 43849133563（PR）與 43849483100（main）皆 success | 無獨立真人程式審查紀錄；hosted CI 只跑合成測試與容器檢查，未涵蓋真實教材、embeddings 容器、delivery workflow 或 LLM；未部署 | 合併完成，不等於品質驗收或結案 | 提交合併補記（需使用者看 diff 後授權）；原列內容見第三十八筆 |
| 第4／40題外部補證 | 筆記完成、待審 | [補證](validation/2026-11-16-fairness-mode-collapse-evidence.md)：六份第一手來源 | 第4題優先性仍為推論，B／D措辭待修；未整合索引 | 核心定義已有外部支持 | 審查來源範圍與最小修訂建議 |
| 第28題 MAE 外部補證 | 證據筆記完成、待審 | [補證](validation/2026-11-16-mae-external-evidence.md)：五份官方文件與自造算例 | 尚未納入教材索引；非官方考綱查證 | 定義與搭配已有外部支持 | 先審查獨立筆記，再議來源整合或第4／40題補證 |
| 檢索與內容缺口清單 | 整理完成 | [清單](validation/2026-11-16-retrieval-gap-register.md)：三組核心排名缺口、全八題內容限制及評估集合落差 | 不證明全教材不存在；僅28／32所審判讀獲人工確認 | 優先處理已確認的 MAE 補證需求 | 外部補證與排序實驗分別規劃，原結果保留 |
| 題幹單因素實驗 | 探索完成 | [比較](validation/2026-11-16-stem-query.md)：原前20重現、48組檢索及43筆補標 | 新標註為 AI 待審；八題有限 | 三方法皆退步，不採用一律移除選項 | 收斂預處理試驗，整理可用範圍與缺口 |
| 實際內容重疊分析 | 探索完成 | [分析](validation/2026-11-16-content-overlap.md)：2,727 對獨立檢核通過 | 無完全包含；字面重疊不能判定語意冗餘 | 整塊去重無本批改善證據 | 停止為命中調低去重門檻；下一輪選單一查詢因素 |
| 28／32 關鍵判讀對照 | 審查準備完成 | data/evaluation/review-28-32.md：兩題、六塊完整原文與三個確認項；雜湊核對一致 | 使用者已確認兩題所審判讀；MAE 需外部支持；第 28 題獨立資訊損失尚未證明 | 可直接審查，不將片段數減少當作實質退步 | 人工確認見第二十八筆；接續量測實際內容重疊 |
| 同頁去重單因素實驗 | 探索完成，待關鍵判讀審查 | [實驗](validation/2026-11-16-page-dedup.md)：24 組比較與獨立重播通過；只有第 32 題向量新增核心命中 | 第 28 題核心片段流失；AI 判讀未經人工確認，非端到端效能測試 | 不建議採用同頁一塊為預設，保留正式排序 | 確認得失判讀；下一候選只排除實際內容重複，尚未執行 |
| 支持範圍標註版評估 v2 | 審查與交付（AI 標註完成） | [v2 結果](validation/2026-11-16-retrieval-support-v2.md)：8 題、90 筆、24 組／120 個位置；獨立讀回及雜湊驗證通過 | 內容判讀待人工確認；有限候選池、非盲審；不宣稱品質驗收 | 可審查內容；原 v1 各 5／8 保留，未改排序 | 使用者確認關鍵判讀；AI 依意見另版修訂，不開始多因素改善 |
| 第三輪後續：未命中診斷 | 探索（已有結果，待關鍵判讀確認） | [診斷](validation/2026-11-16-retrieval-miss-analysis.md)：來源與切塊核對、24 組前五重現、9 組未命中逐片段判讀；HEAD 5cf7d96 加未提交原型 | AI 支持範圍判讀未經使用者確認；knowledge.py 與主機索引記錄雜湊不同；無逐頁影像目視 | 可進選擇：有證據提出獨立評估 v2；本輪不採用或改排序 | 使用者確認第 4、40、49 題的關鍵判讀與是否採用 v2 提案；AI 備妥原文對照 |
| 第三輪：雙科檢索與 Docker | 實作（可審查原型） | 主機及容器 37 passed；雙科共 266 塊；7 筆勘誤套用；Docker 內建索引／搜尋／評估已跑，見[驗證](validation/2026-11-16-docker-retrieval.md) | 8 題基準三方法各 5／8，未達成任何自定品質門檻；hosted CI 與大型 embeddings 映像未跑；未 commit | 可審查 diff 與證據，不宣稱檢索品質已驗收 | 判讀未命中與預期頁集合完整性，確認檢索下一步；LLM 依使用者選擇延後選型 |
| 探索一：50 題分類 | 探索（已有結果） | [紀錄表](discovery/exploration-1-record.md) 50 題皆有分類與依據或註明找不到：A 1、B 25、C 24 | 依據頁碼與類型是 AI 代填，使用者未複核；A／B 區分不反映使用者體驗 | 可返回定義：結果足以討論第二輪先做什麼，但只來自一份試題 | 抽查幾題邊界題（3、4、24、37、40、41）／使用者，非必要 |
| 探索二：關鍵字與向量檢索比較 | 探索（已有結果） | [結果](discovery/exploration-2-results.md)：26 題前 5 筆命中，BM25 21、向量 24；程式已納入 1fcff63 | 只跑一次、一種設定；標準答案未經人工複核；未獨立 review | 原結果保留，第二輪已開始 | 本輪不重跑，也不以新增科目 2 改寫舊數字 |
| 第二輪：逐選項解析 | 審查與交付（成果與補記皆已合併） | PR #1 af2a9ce、PR #2 5cf7d96；必看 9 題、抽查 5 題皆正確 | 其餘 36 題無逐題判定；候選 AC 未逐項確認採用；獨立程式 review 與來源查證限制保留 | 原成果保留，可作下一輪的參考資料，不當作已完成 RAG | 下一輪另定義流程與測法，不改寫原探索結果 |
| 第二輪補查：跨科教材依據 | 審查與交付（已隨 PR #1 合併） | 50 題雙科索引；21 題列科目 2 引用；使用者確認目前解析通過 | 不是兩科逐頁人工查證；相關頁不認定實際命題來源；科目 2 勘誤未完整套用，外部原文查證限制仍保留 | 整理結果已合併，第一輪結果保持原樣 | 保留來源限制，依後續實際疑問補查 |
| 授權確認 | 探索 | 官方頁尾僅有版權所有聲明；三份 PDF 內的聲明原文見下方 2026-11-16 第二筆紀錄 | 沒有任何授權或轉載條款可依據；著作權法第 9 條是否適用於這些試題未查證；未向主辦單位詢問 | 留在本步：不阻擋自用，仍阻擋公開 | 決定是否寫信詢問主辦單位／使用者 |

階段沿用指南：起始／定義／探索／選擇／設計與測試規劃／實作／審查與交付／收尾。
前進判斷寫「留在本步」「可進入某階段」「返回某階段」或「停止」，附原因；不能只寫已完成。

## 本輪任務
| 任務 | AC 或探索疑問 | 狀態 | 分支／Issue／PR／證據 | 阻礙與下一步 |
|---|---|---|---|---|
| 支持範圍評估 v2 | 原頁碼命中與實際支持範圍分開 | 待審（全批已建立） | [契約](design/retrieval-support-v2.md)、[結果](validation/2026-11-16-retrieval-support-v2.md)；本機 data/evaluation/ | 方法已獲同意；標註仍為 AI 待審；人工只需確認關鍵判讀 |
| 未命中診斷 | 區分排序、內容支持與預期集合限制 | 待審（診斷已產出） | [逐題診斷](validation/2026-11-16-retrieval-miss-analysis.md)；原文及腳本只在 data/diagnostics/2026-11-16-misses/ | 不改原 5／8；先確認關鍵判讀與單一 v2 提案，未選 LLM |
| 第三輪檢索與 Docker | 本輪已確認技術原型邊界，未設品質百分比 | 待審 | 本機分支未提交；設計與驗證文件見上列 | 先審查新 8 題未命中與資料支持範圍；CI 尚待推送後實跑，生成模型下一步才選 |
| 探索一 | 三類題目各幾題？依據在哪一頁？ | 探索已有結果，分類待人工複核 | [紀錄表](discovery/exploration-1-record.md)，已隨 PR #1 合併 | A 1、B 25、C 24；AI 代填，未複核，未改寫歷史結果 |
| 探索二 | 兩種檢索各找回多少依據段落？ | 已完成（探索有結果，非產品驗收） | [結果](discovery/exploration-2-results.md)；程式在 src/ipas_hub，已 commit | 程式未經獨立 review |
| 逐選項解析 | AC-03、AC-04、AC-05（定義採用仍暫定） | 人工審查通過，成果與補記已合併 | PR #1 af2a9ce、PR #2 5cf7d96 | 跨科原始資料只留 data/，其他限制保留 |
| 授權確認 | 能否公開再散布？ | 進行中 | 聲明原文見下方紀錄 | PDF 內沒有授權條款；下一步是否詢問主辦單位待使用者決定 |
| 初始化待辦 | N/A（專案設定） | 已完成三項 | 已隨 PR #1 合併至 main | 第四項只測了 Claude Code；本次 PR 已採 merge commit，未推定未來皆用同一方式 |

任務狀態：待開始／進行中／受阻／待審／已完成。完成需有結果，不因文件 approved 自動完成。

## 每次工作結束追加

### 2026-11-16（版本：c6f651c 加上未提交的 brief、progress 修改）
- 完成事項與證據：從使用者描述釐清問題，寫入 brief；讀取官方學習資源頁，確認考科、教材、勘誤與公告試題清單。
- 未完成、失敗與限制：未下載任何檔案；試題下載連結、是否附答案、教材正式版次均未確認；未查證著作權法適用性。本次修改尚未 commit。
- 已確認決策與待確認事項：已確認第一輪範圍與先做自用版本。待確認科目與試題份別、費用上限、合併方式。
- 階段變動與依據：起始 → 定義 → 探索（範圍經使用者確認，缺基準故轉探索，不先定產品 AC）。
- 下一步與需要的資料：使用者確認科目與試題；完成初始化待辦；開始探索一。

### 2026-11-16 第二筆（版本：分支 chore/init-and-exploration-1-setup，基於 c6f651c，全部未 commit）
- 完成事項與證據：
  - 初始化：改寫根 README；git rm docs/template-maintenance（6 個檔）；.gitignore 加入 data/。git check-ignore 確認 data/raw、data/index 被排除，下載後 git status 沒有出現 data/。
  - 下載（來源為官方學習資源頁上的連結，檔案實際位於 www.ipas.org.tw）：
    | 檔案（data/raw/ 下） | 大小 | SHA-256 |
    |---|---|---|
    | guide/初級-學習指引-科目1_人工智慧基礎概論1141203.pdf | 5,237,777 bytes | 11eec1f79617aee49989e9e2f1c54c7a33dcaedc5f21d375a9dba5a393ca216c |
    | errata/初級-學習指引勘誤表11404.pdf | 193,306 bytes | 6ed5fe70f12a16f97a99621bbaeeabe6a647a2e55b89fa7a7e64e1a30a3cde50 |
    | exam/115年第三次初級_第一科_人工智慧基礎概論_公告試題.pdf | 590,445 bytes | c6d11084c73e9f9b1edff5a802465135d66a6da14cc3d3ed6fe80525b8a0cc3d |
  - 教材版次：封面標「2025 年版」；官方檔名帶 1141203，上傳時間戳 20251222。PDF 內沒有版次頁，也沒有文件屬性可查。共 71 頁，頁尾頁碼 1-1、2-1、3-1 至 3-63、A-1。
  - 試題附官方答案：是。每題左側「答案」欄有一個字母，擷取文字後數到 50 題、題號 1–50 齊全。答案內容未逐題核對。
  - 勘誤：11404 版勘誤表（PDF 建立日期 2025-04-30）的更正沒有併入 1141203 版教材；抽查 3-25、3-27、3-31、3-32 的字串，教材仍是更正前的文字。
  - PDF 內的著作權或使用聲明原文：
    - 學習指引封面：「2025 年版　版權所有 © 經濟部產業發展署」。同頁列「主辦單位 經濟部產業發展署」「執行單位 工業技術研究院」。
    - 學習指引序言：「本手冊為學習指引，旨在提供學習方向與準備參考，並非正式教材或題庫，亦不保證考試通過之責，建議考生依循考試簡章所公告之評鑑主題內容，進行充分準備，以確保應試成效。」署名「經濟部產業人才能力鑑定推動小組」。
    - 試題：沒有著作權或使用聲明。每頁只有頁首「115 年第三次 AI 應用規劃師-初級能力鑑定【公告試題】」、科目、考試日期與頁碼。
    - 勘誤表：沒有著作權或使用聲明。
  - 建立探索一[紀錄表](discovery/exploration-1-record.md)：50 列，只填題號，其餘留白給使用者。
- 未完成、失敗與限制：
  - 探索一的分類一題都還沒做。沒有寫檢索程式，探索二的判準沒有寫（依指示等探索一完成後、執行前才寫）。
  - 聲明的查找方式是對 pdftotext 擷取的文字搜尋「版權、著作權、翻印、轉載、授權、重製、未經」等關鍵字，加上讀封面圖片。內頁若有以圖片呈現的聲明會漏掉；教材內頁沒有逐頁目視。
  - 本機沒有 PDF 轉圖工具（pdftoppm 未安裝），PDF 檢視外掛與瀏覽器外掛都連不上，所以封面是從 PDF 內嵌的 JPEG 直接取出來看的。教材 PDF 內還嵌有另一張圖，內容是科目 2「考前指引」的封面，標「114 年版」；它出現在哪一頁、是否就是封底，沒有確認。
  - 教材有部分文字擷取不出來：目錄的章標題，以及 PDF 第 46、47 頁（頁尾 3-40、3-41）共 240 個無法解碼的字元。對 Ctrl+F 與之後的切塊都有影響，範圍未細查。
  - 勘誤比對只抽查字串，沒有逐條核對六處更正。
  - 「確認 AI 工具是否自動讀取 AGENTS.md」只確認了 Claude Code。
  - 本次所有修改尚未 commit，等使用者看過 diff。
- 已確認決策與待確認事項：沿用第一輪範圍，沒有新增或變更。待確認：科目與試題是否改標已確認；紀錄表進版控是否可接受；是否向主辦單位詢問授權；費用上限；合併方式。
- 階段變動與依據：探索一仍在探索（資料與表格備妥，分類未開始）；探索二仍在定義；授權確認仍在探索（PDF 內聲明已查，沒有可依據的授權條款）。
- 下一步與需要的資料：使用者看 diff 並決定是否 commit；使用者填探索一紀錄表。探索一完成後再寫探索二判準。

### 2026-11-16 第三筆（版本：分支 chore/init-and-exploration-1-setup，本筆與前一筆的修改一起 commit）
- 完成事項與證據：使用者看過回報後回覆「全部接受」。brief 的科目與試題改標已確認；探索一紀錄表留在版控；在工作分支建立 commit。
- 未完成、失敗與限制：未 push、未合併到 main。探索一仍未開始。是否向主辦單位詢問授權，使用者的回覆沒有明說，未寄出任何信。
- 已確認決策與待確認事項：已確認科目與試題、紀錄表進版控、本次變更可 commit。使用者表示之後會將 repo 轉為 public；轉之前需再檢查版控內沒有原始教材、試題或其擷取內容，data/ 下的檔案能否再散布仍未確認。待確認：是否詢問主辦單位、費用上限、合併方式。
- 階段變動與依據：無變動。
- 下一步與需要的資料：使用者填探索一紀錄表；決定分支如何合併。

### 2026-11-16 第四筆（版本：7cc6f06 加上未提交的紀錄表、brief、progress 修改）
- 完成事項與證據：
  - 使用者自行填完 50 題正確答案；與試題 PDF 的官方答案欄逐題比對，50 題一致。
  - 使用者要求 AI 代填其餘欄位。AI 讀完試題與教材的擷取文字，填入依據頁碼、類型、Ctrl+F 與備註。Ctrl+F 欄是用題目上印的詞對教材擷取文字做字串比對算出來的，每個詞命中的頁碼寫在備註。
  - 結果：A 1 題（第 30 題）、B 25 題、C 24 題。
  - 在 brief 寫下探索二判準草案（暫定）。
- 未完成、失敗與限制：
  - 依據頁碼與類型沒有人工複核。B 與 C 的邊界有幾題可以兩判（3、4、24、37、40、41）。
  - A 與 B 的區分改由字串比對決定，不是使用者實際查找的體驗；「命中太多處」沒有客觀門檻。
  - 字串比對的對象是 pdftotext 擷取的文字，不是 PDF 閱讀器的 Ctrl+F。
  - C 類 24 題的依據是否在科目 2 學習指引內，沒有查（科目 2 教材不在本輪邊界內，也沒有下載）。
  - 沒有寫檢索程式；探索二未執行。本次修改尚未 commit。
- 已確認決策與待確認事項：已確認探索一改由 AI 代填（使用者 2026-11-16）。待確認：探索二判準、embedding 模型、費用上限、是否詢問主辦單位、合併方式。
- 階段變動與依據：探索一由「尚未開始」到「已有結果，可返回定義」；探索二由定義進到探索的執行前準備（判準已草擬、未確認）。
- 下一步與需要的資料：使用者確認探索二判準並決定 embedding 模型與費用上限，之後才寫檢索程式。

### 2026-11-16 第五筆（版本：7468599 加上未提交的程式、測試、結果文件與 brief、progress、README 修改）
- 完成事項與證據：
  - 使用者選擇本機開源 embedding 模型，並回覆「可以接續開發」。探索一結果與探索二判準已 commit（7468599）。
  - 建立 Python 專案（uv、pyproject.toml）。寫了文字正規化與斷詞、教材逐頁擷取與切塊、勘誤套用、試題切分、紀錄表讀取、BM25、命中判定，以及探索二的執行程式。
  - 測試：`uv run pytest`，9 個單元測試通過（合成資料，不含真實教材或試題）。另外對真實檔案做了檢查：試題切出 1–50 題、每題四個選項齊全、答案欄與紀錄表一致；教材 66 頁有頁碼、切成 143 塊；6 筆勘誤都套用成功。
  - 執行探索二一次。26 題計分，前 1／3／5 筆命中：BM25 10／20／21，向量（BAAI/bge-m3）13／22／24。逐題結果與未命中原因歸類在[探索二結果](discovery/exploration-2-results.md)。
- 未完成、失敗與限制：
  - 只跑一次、一種切塊設定、一個模型，沒有調參，也沒有重複執行確認結果穩定。
  - 標準答案未經人工複核。未命中的 6 題中有 3 題（34、40、41）與標準答案的頁碼判定有關；依判準沒有事後修改標準答案。
  - 勘誤表第 7 題解析的補充說明沒有套用。
  - 沒有量檢索分數能否分辨 C 類（教材沒有依據）的題目；兩種方法對 C 類一樣回傳 5 筆。
  - 沒有端對端的自動化測試；真實檔案的檢查是手動跑的，沒有寫成測試（原始檔不進版控）。
  - 程式沒有經過 review。本次修改尚未 commit。
- 已確認決策與待確認事項：已確認用本機開源模型。待確認：第二輪範圍、是否詢問主辦單位、合併方式。
- 階段變動與依據：探索二由執行前進到已有結果。第一輪兩個探索的完成條件都有產出，可返回定義討論第二輪；這不是產品驗收。
- 下一步與需要的資料：使用者看探索二結果與 diff，決定是否 commit，以及第二輪先做什麼。

### 2026-11-16 第六筆（版本：分支 chore/init-and-exploration-1-setup，本筆與第五筆的修改一起 commit）
- 完成事項與證據：使用者同意 commit 探索二的程式、測試與結果文件。使用者對第二輪提出看法：教材沒有的題目大多需要人做情境理解；已記為 brief 的 H-05，連同 AI 不完全相同的粗略分法。
- 未完成、失敗與限制：第二輪範圍尚未定義，沒有開始任何第二輪的工作。H-05 未驗證。未 push、未合併。
- 已確認決策與待確認事項：待確認第二輪要解的問題與做法、是否詢問主辦單位、合併方式。
- 階段變動與依據：第一輪兩個探索結束，回到定義，討論第二輪。
- 下一步與需要的資料：使用者回答第二輪的方向問題。

### 2026-11-16 第七筆（版本：1fcff63 加上未提交的解析、程式、測試與 brief、progress 修改）
- 完成事項與證據：
  - 使用者確認第二輪：每題逐選項解析；不用付費 API；對錯由人做最小但關鍵的介入判定。
  - AI 寫完 50 題的逐選項解析（每題一句重點、四個選項的對錯與理由、教材依據頁碼或教材外標示）。
  - 寫了檢查與產生文件的程式。`uv run python -m ipas_hub.explain` 對真實試題與教材檢查通過：題號齊全、答案與官方答案欄一致、每個選項的對錯與答案一致、引用的頁碼都存在且該頁確實有引用的詞。
  - `uv run pytest`：19 個單元測試通過（合成資料）。
  - 建立人工複核紀錄：必看 9 題（3、4、7、15、19、23、38、47、50），抽查 5 題（18、28、32、40、49）。
- 未完成、失敗與限制：
  - 解析內容的正確性沒有任何人看過。程式檢查只管形式、答案一致與引用存在，不管理由對不對。
  - 24 題標為教材外，說明來自 AI 自己的知識，沒有對照任何外部資料查證；第 7 題的手冊、第 19 題的個資法都沒有讀原文。
  - 必看清單是 AI 自己挑的，挑漏了也不會知道；抽查 5 題就是用來量這件事，但 5 題的樣本很小。
  - 解析會提到各選項的內容大意，沒有引用題目原文；這樣放進版控是否合適，轉 public 前要再看一次。
  - 本次修改尚未 commit。
- 已確認決策與待確認事項：已確認第二輪的三項（做什麼、怎麼產生、誰判定）。待確認：複核範圍與候選 AC、是否詢問主辦單位、合併方式。
- 階段變動與依據：第二輪由定義直接到實作；方法只有一個合理選項（AI 在對話中撰寫），理由是使用者排除付費 API。
- 下一步與需要的資料：使用者複核 14 題並填紀錄；依結果修正解析，或擴大複核。

### 2026-11-16 第八筆（版本：分支 chore/init-and-exploration-1-setup，1fcff63 加上既有未提交修改與本次 progress 紀錄）
- 完成事項與證據：依序讀完 AGENTS、guide、brief、progress，並讀人工複核紀錄與 review 規則；以 git status、git log、git diff 確認分支、HEAD 與 brief／progress 的既有修改。指定的解析 JSON、產生的 Markdown、複核紀錄、explain.py 與 test_explain.py 均存在，尚未追蹤；複核 14 題判定皆空白。git ls-files data 無輸出，git check-ignore 確認複核對照檔被排除。
- 未完成、失敗與限制：本次僅接手盤點，未重新執行測試或解析檢查，19 個測試與 50 題檢查通過沿用第七筆的歷史結果；未審定解析內容、未代填人工判定。git 讀取使用者全域 ignore 檔出現權限警告；repo 的 data/ 排除檢查有結果。未 commit、push、合併、公開或呼叫付費 API。
- 已確認決策與待確認事項：沿用使用者本次交接限制。依序待決定：本批是否 commit（須先展示完整 diff 並取得同意）、複核範圍與 AC-03 至 AC-05、是否詢問授權、分支合併方式；本次未替使用者決定。
- 階段變動與依據：開始與結束皆無階段變動。探索一、二已有結果，限制保留；第二輪留在實作待人工複核；授權確認留在探索。上方表格探索一、二的「未 commit」及探索二「決定第二輪」為過期文字，以 git HEAD、本輪任務表與第六、七筆紀錄為準；不修改歷史探索結果。
- 下一步與需要的資料：先逐項確認待決定事項的第一項。人工複核填寫後才依意見修改 JSON、重新檢查與產生文件、回填結果摘要及更新進度；抽查 5 題任一有錯即提議擴大複核，不推定其餘題目正確。

### 2026-11-16 第九筆（版本：1fcff63 加上既有未提交修改與本次 brief、progress 修改）
- 完成事項與證據：使用者表示已填完必看題；本次讀取 validation/2026-11-16-explanation-review.md，磁碟上 14 題判定與意見仍空白，尚無可據以修改 JSON 的意見。說明抽查與必看採相同判定方式，無把握可填不確定。brief H-03 補記使用者提出的跨科教材假設與「教材外」的單科資料邊界。
- 未完成、失敗與限制：使用者填寫位置或儲存狀態待確認；未代填判定、未修改解析、未重跑程式或測試、未取得或查證科目 2 教材。
- 已確認決策與待確認事項：跨科依據仍為待驗證假設，不擴大本輪範圍；commit、AC 與複核範圍、授權詢問、合併方式仍待決定。
- 階段變動與依據：開始與結束皆維持第二輪實作待人工複核；探索一、二既有結果不變，授權仍在探索。
- 下一步與需要的資料：確認必看意見的實際檔案與儲存狀態；使用者對抽查 18、28、32、40、49 填正確／有錯／不確定及必要意見。取得意見後再依交接規則修正與重驗。

### 2026-11-16 第十筆（版本：1fcff63 加上既有未提交修改與本次 progress 紀錄）
- 完成事項與證據：使用者確認填寫位置為 data/review/115-3-subject1-review.md；本次已讀取該檔，磁碟內容僅見既有題目、解析與列入原因，未找到使用者新增的判定或意見，因此尚未轉錄至正式複核紀錄。
- 未完成、失敗與限制：填寫內容的儲存狀態待確認；未把既有解析中的對錯當作人工判定，未修改 JSON、產生文件或執行測試。重新產生對照檔可能覆寫使用者筆記，取得並保存筆記前先不執行產生指令。
- 已確認決策與待確認事項：已確認使用者填寫的檔案路徑，其餘待決定事項不變。
- 階段變動與依據：開始與結束皆維持第二輪實作待人工複核；其他任務階段不變。
- 下一步與需要的資料：使用者儲存對照檔後再讀取；若已儲存，請提供一筆新增註記的內容供定位。取得明確判定與意見後再轉錄與修正。

### 2026-11-16 第十一筆（版本：1fcff63 加上既有未提交修改與本次複核摘要、progress 修改）
- 完成事項與證據：重新讀取對照檔仍未見筆記，接著讀正式複核紀錄發現使用者判定已儲存在該處：必看正確 7 題、不確定 2 題（23、47），抽查 5 題空白。已同步紀錄開頭與結果摘要，保留使用者逐題判定。以 .venv/Scripts/python.exe -m ipas_hub.explain 重新檢查並產生文件：50 題通過、26 題有教材依據、已做頁面比對；以同一 Python 執行 pytest：19 passed。
- 未完成、失敗與限制：uv 執行遭存取拒絕，改用現有虛擬環境。嘗試精準替換解析時唯一性檢查失敗，寫檔前中止，JSON 未修改，前述檢查針對原解析；未宣稱內容正確。pytest 有快取目錄寫入警告。未 commit、push 或合併。
- 已確認決策與待確認事項：使用者已提供必看判定；23、47 仍不確定，未改成正確。其他待決定事項維持。
- 階段變動與依據：開始與結束皆維持第二輪實作待人工複核；已取得部分人工證據，仍未滿足交付條件，其他任務階段不變。
- 下一步與需要的資料：先在對話說明第 23、47 題供使用者確認理解與後續修訂；抽查可填不確定，不要求使用者猜測。抽查任一有錯則提議擴大複核。

### 2026-11-16 第十二筆（版本：1fcff63 加上既有未提交修改與本輪解析、程式、測試、brief、progress、複核紀錄修改）
- 完成事項與證據：
  - 開始盤點仍是第二輪實作待人工複核；使用者表示抽查已填在 data/review/115-3-subject1-review.md。本輪讀取對照檔並與產生器內容比對，未找到新增判定；正式紀錄仍為必看 7 正確、2 不確定，抽查 5 題空白。未將此差異視為使用者未做，亦未代填結果。
  - 使用者指示從原官方頁下載科目 2 教材，授權限補查現有 50 題跨科依據。來源：https://ipd.nat.gov.tw/ipas/certification/AIAP/learning-resources 的科目 2 連結；實際下載位於 www.ipas.org.tw/api/proxy/uploads/certification_resource/bf93f438f7be48d295c1b40a34d79f3d/。檔名、版本識別與 SHA-256 登記在解析 JSON additional_guides；存放 data/raw/guide-subject2/，5,041,118 bytes、62 PDF 頁、57 個可辨識頁碼。SHA-256：142d9dadbbfd35020875a640beaa15f6e7ad86b3fe91920048df59123fd7ea5f。
  - 擷取結果只寫入 data/index/subject2-pages.json，讀取相關完整頁面後，18、32、44 題補科目 2 的概念依據；15、19、42、43、50 題補相關頁並註明未支持的部分。跨科後解析 29 題有概念依據、21 題無直接依據，與探索一分類／探索二分母是不同用途，舊數字保留。
  - 第 23 題補充兩張影像比對與序列建模差異；47 題補充共享參數、MoE 不必按語言分工，以及輕量模型與翻譯方案的限制。保留使用者原「不確定」，未當作已接受修正版。
  - 程式引用新增來源識別，避免相同頁碼跨科混用；缺少引用教材或未知來源會報錯，科目 1 PDF 不再依排序任選。對照檔重產時如與既有內容不同，另存 .generated.md，避免覆寫筆記；本輪重產前已備份至 data/review/115-3-subject1-review-before-cross-subject.md。
  - 本輪測法：引用以正確科目的頁碼與詞核對；合成測試覆蓋同頁碼跨科辨識、未知／未載入來源拒絕、對照檔筆記保留。執行 .venv/Scripts/python.exe -m ipas_hub.explain：檢查通過 50 題、有依據 29 題、頁面內容已比對；.venv/Scripts/python.exe -m pytest -p no:cacheprovider：22 passed。git diff --check 無錯誤；git check-ignore 確認新 PDF、擷取檔與備份被排除；git ls-files data 無輸出。
- 未完成、失敗與限制：
  - 一般沙箱無法連線下載，經工具自動審核核准後成功下載；未呼叫付費 API。uv 先前存取遭拒，本輪用現有虛擬環境，未另安裝依賴。
  - 科目 2 本輪只讀取相關文字頁，未逐頁目視；有些標題擷取不完整。勘誤未完整套用至科目 2，本次新增引用不含已知勘誤頁 3-32。沒有重跑探索二，也沒有改探索一依據頁碼或分類。
  - 引用詞存在及測試通過不代表完整理由正確。第 7 題政府手冊與第 19 題臺灣個資法原文仍未查；科目 2 一般授權原則不是臺灣法的法律依據。未完整查證所有未命中概念，不能斷言兩科均無內容。
  - 尚未取得可讀的抽查判定；本次修改內容未經使用者重驗，未判定抽查無錯或其餘 36 題正確。未 commit、push、合併、公開或驗收結案。
- 已確認決策與待確認事項：已確認補下載科目 2 查證；使用者只審核解析，來源查證交由 AI。候選 AC、複核範圍、commit、授權詢問與合併方式仍待逐項決定。變更後版本不繼承原版人工判定為已通過。
- 階段變動與依據：第二輪開始及結束皆在實作待人工複核與修正後重驗；跨科補查為探索已有部分證據，已回用於解析修訂。第一輪結果與授權確認階段不變。
- 下一步與需要的資料：取得抽查 18、28、32、40、49 的實際判定與意見；若仍有儲存差異，可直接在對話回覆五題判定，由 AI 整理。抽查任一有錯就提議擴大範圍，不自行宣告其餘題目正確；重看 23、47 與本輪修改內容後再記人工結論。

### 2026-11-16 第十三筆（版本：1fcff63 加上既有未提交修改與本輪複核紀錄、brief、progress 更新）
- 完成事項與證據：使用者於對話逐列提供抽查 18、28、32、40、49 題皆正確及兩筆意見；讀取正式複核紀錄時五列已存在且與對話一致，未重複新增。更新開頭、結果摘要、來源說明及 brief／progress 的當前狀態：必看 7 正確、0 有錯、2 不確定；抽查 5 正確、0 有錯、0 不確定，合計 12／0／2。
- 未完成、失敗與限制：23、47 題仍為不確定，補充說明未取得新的人工判定；不推定其餘 36 題正確。此輪無解析修正需求，未修改 JSON 或產生文件，未重跑程式與測試；22 passed 是第十二筆的歷史結果。本輪僅做文件一致性與實際 diff 檢查。
- 已確認決策與待確認事項：確認五題抽查判定與原意見，未觸發抽查有錯即提議擴大範圍的條件；未推定跨科引用均經人工驗證。AC 與複核範圍、commit、授權詢問及合併方式仍待逐項決定。未 commit、push、合併或公開。
- 階段變動與依據：開始為實作待人工複核與重驗；結束仍在實作，抽查已取得人工證據，剩餘不確定題與未確認修訂阻止宣稱驗收通過。探索一、二及授權確認階段不變。
- 下一步與需要的資料：使用者確認 23、47 題補充說明是否解答疑問；若仍不確定，指出卡住處，由 AI 再補充並保留原判定。

### 2026-11-16 第十四筆（版本：1fcff63 加上既有未提交修改與本輪雙科參照整理）
- 完成事項與證據：
  - 開始階段為第二輪實作待不確定題確認；使用者要求兩份教材相互參照，幫助理解題目來源。沿用現有 50 題，不新增試題或檢索實驗。
  - 閱讀用解析新增 50 題雙科教材對照索引，逐題分科列出依據與相關頁；所有逐題引用明列科目與頁碼，不再以 subject2 技術識別作閱讀標示。沒有引用顯示「尚未列入」，不把未找到視為沒有內容，也不宣稱確認命題者實際來源。
  - 閱讀科目 2 相關完整頁後，新增 4、7、13、25、26、33、34、35、38、39、45、46、49 題相關頁，保守註明支持範圍。現行 21 題有科目 2 的依據或相關頁；29 題有概念依據的計數未變，相關頁不當成直接依據。
  - 原 outside 欄位保留，閱讀標示改為「依據限制／補充知識」；舊單科查找說法加註科目 1 邊界。未更動選項判定或官方答案，未改使用者的 12 正確、2 不確定紀錄。brief 補記本次方向並更新 H-03 的新證據，歷史探索結果保持不變。
  - 本輪測法：新增合成測試確認雙科同頁碼與依據／相關頁分欄呈現；重跑來源驗證、現有測試與產生器，並人工檢視產生文件開頭的 50 列索引。最初檢查發現 39 題科目 2 引用誤植 3-20，修正為實際有該詞的 3-21 後重驗。
  - 最終執行 .venv/Scripts/python.exe -m ipas_hub.explain：50 題檢查通過、有教材依據 29 題、頁面內容比對已做。執行 .venv/Scripts/python.exe -m pytest -p no:cacheprovider：23 passed。git diff --check 通過；git diff --exit-code HEAD -- 探索一紀錄表與探索二結果無差異。
- 未完成、失敗與限制：新增引用未經使用者人工重驗，程式只檢查來源頁與詞存在，不證明整段理由正確。未做兩科逐頁目視，也未宣稱所有未列入引用的題目均已完整排除兩科內容。科目 2 勘誤未完整套用，本次新增引用不涉及已知 3-32 勘誤。第 7 題政府手冊及第 19 題臺灣法原文仍未查；第 23、47 題仍不確定。未重跑探索二、未 commit、push、合併或公開。
- 已確認決策與待確認事項：確認在現有 50 題中採雙科相互參照的方向，來源與支持範圍由 AI 補查。這不是採用候選 AC 或認定命題來源；AC／複核範圍、commit、授權詢問與合併方式仍待逐項決定。
- 階段變動與依據：結束仍為第二輪實作待審查與不確定題確認；雙科整理已有可閱讀索引與程式證據，可供學習及後續審查，不代表內容驗收。探索一、二與授權確認階段不變。
- 下一步與需要的資料：使用者可從解析開頭的雙科索引對照閱讀；含題目原文的新版對照在 data/review/115-3-subject1-review.generated.md，原檔未覆寫。23、47 補充說明待使用者確認，未列依據或僅有相關頁的部分由 AI 依實際疑問繼續查證。

### 2026-11-16 第十五筆（版本：1fcff63 加上既有未提交修改與本輪人工確認紀錄）
- 完成事項與證據：使用者表示已看目前解析文件與審查紀錄，明確回覆「通過!!!!」。記為接受第十四筆後的雙科參照解析與補充說明；本輪讀取時第 23 題欄位為「確定」、第 47 題仍為「不確定」，依本次整體確認統一為正確，保留原意見與歷史判定。結果摘要為必看 9／0／0、抽查 5／0／0，合計 14／0／0；brief 與當前階段表同步。
- 未完成、失敗與限制：本輪只更新文件，未改解析 JSON 或程式、未重產文件或重跑測試。50 題檢查與 23 passed 沿用第十四筆，不冒充當次重跑；本輪驗證為文件一致性與 diff 檢查。其餘 36 題仍無逐題人工判定，外部原文、授權及科目 2 勘誤限制不因本次通過而視為解決。
- 已確認決策與待確認事項：已確認目前解析及審查紀錄通過，23、47 補充說明已接受。候選 AC 與複核範圍未逐項確認採用，保留定義狀態。commit 須先展示 diff 並另獲使用者同意；未 commit、push、合併或公開，未將內容接受當作專案結案。
- 階段變動與依據：開始為實作待不確定題確認，結束進入審查與交付，人工內容審查通過、尚未提交。跨科整理結果一併接受；探索一、二結果與授權確認階段不變。
- 下一步與需要的資料：準備本批完整 diff 供使用者檢視，再逐項決定 commit、候選 AC 與複核範圍、授權詢問與分支合併方式；本輪不自行執行 git 寫入操作。

### 2026-11-16 第十六筆（版本：1fcff63 加上本次待提交的 8 個檔案）
- 完成事項與證據：使用者提出可以提交並開 PR，並要求說明下一階段。依先前「commit 之前先看 diff，同意才 commit」的明確順序，先完成提交前檢查與完整 diff 預覽，尚未執行 git 寫入或遠端寫入。同步 README 的第二輪狀態與解析入口；準備本次 8 檔相對 HEAD 的 diff、整個分支相對 main 的 PR diff，以及 PR 說明草稿，存放在已排除的 data/review/ 下。
- 驗證與證據：本輪執行 .venv/Scripts/python.exe -m ipas_hub.explain：50 題檢查通過、有教材依據 29 題；.venv/Scripts/python.exe -m pytest -p no:cacheprovider：23 passed；git diff --check 通過。原始 data/ 不列入提交。GitHub connector 確認 Cheryl33990/ipas-learning-hub 為 private、預設分支 main，沒有本分支的既有 open PR。PR 會包含先前初始化與探索 commit，不能描述成只有第二輪變更。
- 未完成、失敗與限制：本輪未 commit、推送或建立 PR，原因是尚未展示本次完整 diff 後取得最後確認；不是程式檢查失敗。gh auth status 回報本機 CLI token 無效，GitHub connector 的讀取則成功，後續優先採可用 connector，必要時再驗證 git 推送管道；未要求使用者重登入。人工審查通過的範圍與未查證限制維持第十五筆。
- 已確認決策與待確認事項：使用者已提出提交與開 PR 的方向；開 PR 所需的工作分支發布屬本次請求範圍，正式執行仍以本次 diff 確認為前提。採專案 review 規則先建 Draft PR，base main、head chore/init-and-exploration-1-setup；不合併、不公開、不呼叫付費 API。候選 AC 與複核範圍、授權詢問、合併方式仍待逐項決定。
- 階段變動與依據：開始與結束皆為審查與交付，內容已接受，提交與 PR 的具體預覽已準備，發布步驟待使用者看過 diff 確認；合併、公開、驗收定義與結案分開。
- 下一步與需要的資料：使用者確認 data/review/ 下兩份 diff 後，提交本次 8 檔、發布工作分支並建立 Draft PR。其後先做 PR diff／證據審查與合併決定；下一輪建議再定義最小自用查題閱讀流程，未獲確認前不新增介面或其他科目試題。對外分享仍需另外處理教材與試題授權。

### 2026-11-16 第十七筆（版本：已推送 commit 4d52df6496ee29e5067b5571ad6e6b214b44245e，本筆 progress 更新尚未提交）
- 完成事項與證據：使用者對兩份完整 diff 與 commit／推送／Draft PR 的確認問題回覆「同意」。先以預覽 manifest 核對 HEAD 與 8 個檔案 SHA-256 全部一致，暫存後核對 staged 檔案清單、git diff --cached --check 與 data/ 無已追蹤檔案；建立 commit 4d52df6（feat: add reviewed explanations with cross-subject references），8 檔、2283 行新增、6 行刪除。已推送 origin/chore/init-and-exploration-1-setup 並設定 upstream。
- PR 與遠端確認：透過 GitHub connector 建立 https://github.com/Cheryl33990/ipas-learning-hub/pull/1，標題「建立 iPAS 備考探索與雙科參照逐選項解析」，Draft、open、base main、head chore/init-and-exploration-1-setup。重新讀取 PR 確認遠端 head SHA 為 4d52df6，4 個 commit、29 個變更檔案、尚未合併；repo 仍 private。GitHub 回報 mergeable=true 只表示目前沒有文字衝突，不代表審查或驗收通過。PR 觸發的 workflow_runs 查詢為空，未宣稱 CI 通過。
- 未完成、失敗與限制：沙箱預設 git add 因 .git/index.lock 權限被拒，經工具自動審核核准後成功 add、commit 與 push；未出現自動審核拒絕。一般沙箱 git ls-remote 因網路限制失敗，改以 connector 的 PR head SHA 驗證遠端。23 個測試與 50 題檢查證據沿用第十六筆，本輪未重跑，批准後程式與解析無變動。本筆 progress 是例行結果紀錄，留在本機，不在已批准的 8 檔 diff 之外另行 commit。其餘 36 題人工判定、外部原文、授權與勘誤限制維持原紀錄。
- 已確認決策與待確認事項：提交、推送與開 Draft PR 已取得授權並完成；未合併、部署或公開。候選 AC／複核範圍採用、是否詢問授權與合併方式仍待逐項決定；不因 PR 已建立而自動接受這些定義或宣稱專案結案。
- 階段變動與依據：開始為審查與交付、待發布；結束為審查與交付、分支與 Draft PR 已發布。人工內容接受、Git 提交、PR 建立、合併與對外公開分開記錄，探索一、二結果不變。
- 下一步與需要的資料：先依 review 規則檢查 PR 實際 diff 與證據、處理發現，再由使用者決定合併方式。之後建議另開一輪定義最小自用查題閱讀流程（按題號看解析與雙科依據），確認範圍與成功條件後才實作。未自行擴充介面或其他試題。這筆本機進度紀錄於下一次經確認的文件提交納入。

### 2026-11-16 第十八筆（版本：main 合併 commit af2a9ceae12d8dcb172a0cffe68a0b1876961186 加上本機 progress 補記）
- 完成事項與證據：使用者表示已先合併 PR #1，並發現 progress 尚未提交。GitHub connector 確認 PR #1 為 closed、merged=true，合併 commit af2a9ce，合併時間 2026-11-16 16:05:30（Asia/Taipei）。本機 origin/main 同為 af2a9ce，父 commit 是原 main c6f651c 與工作成果 4d52df6，為 merge commit。git diff --exit-code origin/main HEAD 在切分支前通過，證明合併結果與已發布成果的檔案內容完全一致，缺漏僅為本機提交後新增的 progress 紀錄。
- 保全與處理：先將原未提交 progress 備份在已排除的 data/review/progress-before-pr1-merge-record.md；從 origin/main 建立 docs/record-pr-1-merge，工作目錄修改保留。同步進度開頭、階段與任務表，保留第十七筆當時事實，再追加本筆合併狀態。不回滾合併、不改寫 commit、不刪除原分支，也不直接提交至 main。
- 驗證與限制：本輪僅文件補記，檢查實際 diff、合併 commit／父 commit、內容一致與 git diff --check；沒有程式變更，未重跑測試。23 passed 與 50 題檢查仍是第十六筆的歷史證據，不將合併視為補做獨立程式 review、逐題人工驗證、授權確認或專案結案。
- 已確認決策與待確認事項：合併是使用者已執行的操作，依遠端事實記錄，不再要求重新批准該次合併。本分支僅更新 progress，仍遵守新 commit 前先展示 diff 並取得同意；本輪未 commit、推送或建立新的 PR。未變更候選 AC、既有探索結果或公開設定。
- 階段變動與依據：開始為審查與交付、發現遠端已合併；結束為審查與交付、已合併且文件補記備妥。原始成果沒有遺失，不需要撤銷 PR #1。下一輪功能尚未開始。
- 下一步與需要的資料：使用者檢視 data/review/2026-11-16-progress-merge-followup.patch；確認後只提交 progress、推送 docs/record-pr-1-merge 並開文件 PR，補齊提交與合併紀錄。之後再討論下一輪最小自用查題閱讀流程，不自行開始實作。

### 2026-11-16 第十九筆（版本：af2a9ce 加上 docs/record-pr-1-merge 的 progress 補記）
- 完成事項與證據：使用者對已展示的單檔補記 diff 回覆「OK」，同意提交、推送與另開文件 PR。核對本分支基於 af2a9ce，工作目錄僅 progress 修改；保留第十七、十八筆提交與合併事實，更新當前摘要的授權狀態。本輪紀錄與補記一併納入提交，不在完成後另產生未提交紀錄。
- 驗證與限制：本輪只檢查文件 diff、一致性與 git diff --check，沒有程式或解析變更，不重跑應用測試。原 23 個測試及 50 題檢查的版本與限制沿用第十六筆；沒有把文件提交當作新的內容驗證。
- 已確認決策與待確認事項：本文件分支的 commit、推送與建立 Draft PR 已授權；不自動合併文件 PR，不改寫 PR #1 的歷史或公開設定。接續發布的 commit SHA、PR 編號與最終狀態以 Git／GitHub 的實際結果為準，不在本筆預填成功結果。
- 階段變動與依據：開始與結束皆為審查與交付的合併後文件收尾；本次補記已具備明確 diff 與使用者同意，可發布供審查。整個專案未結案，下一輪功能尚未開始。
- 下一步與需要的資料：完成本分支 commit、推送與文件 PR，於 PR 說明及對話回報實際結果；文件 PR 由使用者決定是否合併。之後再確認最小自用查題閱讀流程的範圍與成功條件。

### 2026-11-16 第二十筆（版本：main 5cf7d964f656ea34bbb5658b4df49c99ac4f1d0b 加上本輪 brief、progress 規劃）
- 完成事項與證據：使用者表示已合併 PR #2，並確認長期目標是「RAG 系統，結合知識庫跟 LLM，讓解題跟搜尋更容易」。GitHub connector 確認 PR #2 merged=true，merge commit 5cf7d96，本機 main 起始亦為同一版本且乾淨。已建立 docs/rag-next-iteration-plan，只更新 brief 與 progress，區分已確認目標及待確認的下一輪範圍。
- 現有能力與缺口：既有程式可擷取、套用勘誤、切塊與比較 BM25／BAAI/bge-m3，但探索程式只讀科目 1、每次執行重新編碼，沒有一般查詢或生成回答流程。雙科引用目前主要是解析的人工整理，尚未形成雙科自動檢索與 LLM 回答。PATH 未找到 ollama、lmstudio、lms 指令，僅代表指令查找未命中，不推定其他模型服務不存在。
- 候選方向與測法：建議先完成雙科可追溯檢索，接著以少量案例接本機 LLM 產生帶引用回答，再加簡單自用介面。測試分開看找回依據、回答是否被依據支持、證據不足是否明說與本機延遲；先量基準，不設定虛構百分比。測試時不把完整解析或官方答案混入教材索引，避免答案洩漏；舊解析只作具限制的參考。原探索一、二結果不變。
- 來源與驗證限制：參閱 RAG 原始論文摘要 https://arxiv.org/abs/2005.11401 確認檢索片段結合生成的流程；本輪為專案規劃，不選定框架或模型、不安裝相依、不下載模型、不呼叫付費 API、不重跑測試或探索二。只做文件一致性與 diff 檢查。未將建議方案或候選測法寫成已採用 AC。
- 已確認決策與待確認事項：已確認長期 RAG 方向；既有費用、資料與公開限制沿用。首要使用流程待使用者選擇貼題解題或自由概念查詢；LLM 環境、資源邊界、下一輪正式範圍與成功條件未定。未 commit、推送或開新 PR。
- 階段變動與依據：開始為前輪合併後待定下一輪；結束為下一輪定義，已有現況、候選方案與測法，等待最小流程確認。第二輪內容與補記均已合併，不推定整個專案結案。
- 下一步與需要的資料：建議優先貼題解題，沿用現有題目與教材依據，讓少量案例跑完整的查找—生成—引用流程。由使用者確認第一個流程後，再制定可執行的本輪範圍、探索邊界與測法；尚未開始實作。

### 2026-11-16 第二十一筆（版本：5cf7d96 加上 docs/rag-next-iteration-plan 的未提交原型）
- 完成事項與證據：
  - 使用者接受上一輪規劃，新增整體 Docker 控管、CI/CD 與 MLOps 概念；本輪中再明確選「先完成檢索，下一步再選 LLM」。開始先在 brief 記操作邊界與測法，依此完成雙科索引／查詢／評估 CLI，不交付網頁介面或真實生成回答。
  - 新索引只讀來源清單的兩份教材；PDF 雜湊與所有勘誤都需核對，科目 1 六筆、科目 2 一筆套用成功，合計 123 個有頁碼頁面、266 塊。來源、勘誤、切塊、程式檔案／commit、uv.lock、embedding revision／向量雜湊寫入版本化 manifest；查詢及評估寫 data/runs/，原文不進版控。大型 sentence-transformers 相依改成 embeddings extra，uv lock --offline 成功，既有探索二使用方式在 README 同步。
  - 新增 Dockerfile（Python、uv digest 固定）、allowlist .dockerignore、Compose 應用與可選 llm profile；原始 PDF 掛唯讀、不包入映像。CI 跑合成測試、Compose config、容器測試與斷網啟動；delivery 是手動交付檢查，不推 Registry 或部署，不冒充完整生產 CD。
  - 依使用者提供 Docker Desktop 捷徑，發現在一般沙箱與正常使用者環境顯示的路徑不同；改用經工具審核的使用者環境成功找到並使用 Docker Desktop 4.83.0／Engine 29.6.2／Compose 5.3.1。未更動既有其他專案容器或服務。
  - 本機 Python 3.14.7 執行 pytest：37 passed。首次 Docker 測試為 36 passed、1 failed（容器無 git 指令）；修正版本回報的 fallback 後重跑 Docker test stage，Linux Python 3.12.16：37 passed。Compose config、runtime build、斷網 --help、容器雙科建索引／搜尋／八題評估均實測成功。runtime 約 98.4 MB，ID 與逐項證據見 validation/2026-11-16-docker-retrieval.md；檢查映像無 PDF、Git 或 tests，prompt 有包入。
  - 新基準由既有解析 basis 選 8 題（3、4、18、23、28、32、40、49），題目原文只存 data/evaluation/；索引不含答案或解析。以同一主機向量索引比較前 5 筆，BM25 5／8、向量 5／8、混合 5／8，各方法未命中題目不同。向量僅使用本機快取 BAAI/bge-m3 snapshot 5617a9f61b028005a4858fdac845db406aefb181，未重新下載。原探索一、二結果不變。
- 未完成、失敗與限制：
  - 37 個合成測試包含假生成器，不代表實際 LLM 已執行；生成 adapter 與 prompt 僅草案，本輪未啟動 llm profile、未下載生成模型。Docker embeddings 大型映像未建置或實測；主機向量通過不替代此項。
  - Hosted GitHub CI 與 delivery workflow 尚未觸發；本機對應步驟成功不等於遠端 CI 綠燈。未推送映像、部署、呼叫付費 API、commit、push 或新建 PR。
  - 8 題的預期頁來自既有參考，並非新做逐頁獨立複核，頁集合可能不完整；第 4 題有相關頁但未符合原預期集合，仍照規則記未命中，不補到通過。尚無語意支持判定或向量拒答閾值，不能把 5／8 當產品驗收。既有外部原文與授權限制保留；本輪未更動已接受解析。
  - 最初硬體與 Docker 路徑查詢在沙箱失敗，已用不同使用者環境補查 Docker；未把找不到 PATH 視為未安裝。舊資料索引可能出現在 data/index/kb/，各版本保留，不自動覆寫或刪除。
- 已確認決策與待確認事項：已確認 Docker 控管及先檢索後選 LLM；CI／交付不使用真實原文、不對外發布。生成模型／平台、品質門檻與後續介面範圍仍待決定。既有其他專案已有 vLLM 等映像，只讀清單，未擅自沿用或重啟。本輪工作維持未提交，commit 仍須先展示 diff 並獲使用者同意。
- 階段變動與依據：開始由定義進設計與測法規劃；結束為檢索／Docker 原型實作可送審，有真實雙科與容器證據、亦保留失敗與未跑項。生成與介面仍在後續規劃，不宣稱 RAG 系統或 CI/CD／MLOps 全部完成。
- 下一步與需要的資料：先審查未命中題目的檢索片段與預期頁完整性、固定本輪基準；再決定檢索改善或 LLM 選型。使用者若要提交，先看本輪完整 diff，再 commit／PR；推送後才能驗證 hosted CI。所有新執行紀錄與原始案例只在 data/。

### 2026-11-16 第二十二筆（版本：5cf7d96 加上既有未提交原型與本輪確認紀錄）
- 完成事項與證據：使用者回覆「當前的內容 OK」，記為接受目前雙科檢索、Docker 與 CI／交付設定原型；更新 progress 開頭及驗證文件的確認來源。
- 未完成、失敗與限制：本輪只有確認紀錄變更，未改程式或資料、未重跑測試；37 passed 與三種檢索各 5／8 沿用第二十一筆的實測，沒有當作本輪重跑或正式品質驗收。hosted CI、Docker embeddings 與真實 LLM 未跑項保留。
- 已確認決策與待確認事項：目前原型內容已接受；未收到另行 commit／推送／PR 指示，故維持未提交，不自行部署或公開。LLM 選型仍留下一步，檢索品質門檻未定。
- 階段變動與依據：開始為原型實作可送審；結束為審查與交付、使用者已接受目前原型，提交與後續品質工作分開記錄。
- 下一步與需要的資料：若使用者要保存這批成果，沿用已展示的完整 diff，確認提交與開 PR 後才發布；功能方面接續判讀未命中與預期頁完整性，再決定檢索改善及 LLM 選型。

### 2026-11-16 第二十三筆（版本：5cf7d96 加上既有未提交原型與本輪交接紀錄）
- 完成事項與證據：使用者要求另開對話分析檢索未命中；重新核對 git status、HEAD 與本輪驗證文件，整理可直接貼入新對話的交接 prompt，包含來源檔案、索引版本、8 題基準與 5 題未命中聯集。
- 未完成、失敗與限制：本輪只整理交接，未分析未命中原因、改程式、重建索引、改案例或重跑測試。37 passed 與三方法各 5／8 是第二十一筆的歷史實測；不能宣稱目前重跑。未 commit、推送或開 PR。
- 已確認決策與待確認事項：接續任務為未命中診斷，先保留原基準，區分檢索排序、切塊／擷取與預期頁集合問題；不得事後補預期頁或改 k 將原結果改成通過。若需修訂評估集或檢索方案，先提出理由、影響與新版本比較方式，再確認採用；LLM 仍延後選型。
- 階段變動與依據：開始與結束皆為第三輪原型已接受、未提交；接續工作進入探索／診斷，不因交接而視為品質驗收或新增發布授權。
- 下一步與需要的資料：新對話依序讀 AGENTS、guide、brief、progress（本筆最新）、設計與驗證，盤點未提交修改後分析 4、18、32、40、49 題。原文及片段證據只留 data/，進版控文件只放題號、頁碼、方法、排名與自寫判讀。最終給逐題原因、證據限制與下一個最小改善提案。

### 2026-11-16 第二十四筆（版本：5cf7d96 加上既有未提交原型與本輪診斷文件）
- 開始階段與最小動作：依指定順序讀取規則、brief、progress 第二十三筆、設計與前輪驗證；以 git status、diff、未追蹤檔清單核對分支與 HEAD，既有 5 個修改檔、13 個未追蹤檔均在。先更新階段表為探索／診斷，再固定來源與原案例，未重新釐清大目標。
- 完成事項與證據：
  - [未命中診斷](validation/2026-11-16-retrieval-miss-analysis.md) 保存 5 題、9 個題號×方法的預期頁支持範圍、前五逐片段判讀、預期片段實際排名與融合算式。原文、腳本、完整排名及來源雜湊只在 data/diagnostics/2026-11-16-misses/；review.md 已整理原題、現行解析、完整預期頁及檢索片段，供最小人工介入。
  - 依 config 的來源雜湊重讀 PDF，套用科目 1 六筆、科目 2 一筆勘誤；123 頁切出的 266 塊與主機索引逐字及順序一致。8 題 query 與題幹＋選項、expected 與 basis 逐筆一致。索引 payload、vectors、uv.lock 核對成功。
  - 主機索引固定 19a8fa4bc06d4f90c6fa53b77dac71a063afcae279ed91522f291e1d603d3108；依 index_id／method／k 明確選三份歷史 run，未混用 Docker 或舊索引。離線 BAAI/bge-m3 原 revision、CPU 重現，24 組前五來源頁序列與命中值全部相同，三方法仍各 5／8；用正式 search 核對前 20 片段順序，額外完整排名只定位預期片段，原 k=5 不變。
  - 第 4 題三方法皆找回未列 expected 的跨科公平性片段；第 18 題 BM25 概念塊在第 7，有重複情境詞加分證據；第 32 題向量第 6，前兩名同頁重疊；第 40 題為 16／6／7，原預期頁僅列術語、模型上下文在前頁；第 49 題融合將兩路各自命中片段降為第 7／12，且前五仍有概念支持。內容支持與因果解釋皆標 AI 判讀，不冒充人工確認。
- 限制與修正：
  - 主機索引記錄的 knowledge.py 雜湊與現檔不同，現檔與 Docker 索引記錄相同；其餘 11 個 Python 檔相符。歷史 fallback 修正是可能背景，沒有舊程式全文可證明只改那段。歷史 evaluate 未存 query 雜湊或片段 ID，本輪只能證明目前重現的前五頁序列相同，不能反推歷史每個位元相同。
  - 索引未另載入公告試題／答案或本專案解析，但教材自帶的練習題與解答確實被切入，且有進前五。補充此邊界，不把「只索引教材」說成完全沒有題目或解答；本輪未移除頁面。
  - 本輪讀完整相關文字頁，未找到 pdftoppm、未做影像目視，不能排除圖像／特殊字型遺漏；沒有為此安裝工具。未重跑 pytest、Docker、CI 或 LLM，37 passed 仍是歷史。未做查詢消融、去重或融合調整實驗。
  - 初次診斷腳本因缺一個括號而語法失敗，修正後完成上述核對與重現；後續只增 --output 防覆寫介面並做語法檢查，沒有宣稱重新跑完整檢索。首次本機對照的 PowerShell 管線使自寫中文標頭損失，改由 UTF-8 檔案腳本重產並讀回確認；原資料不受影響。
- 自查與保全：依 review 規則檢查新增文件、progress 差異、連結與數值，git diff --check 通過；git check-ignore 確認診斷原文與腳本被排除，git ls-files data 無輸出。診斷執行結束時輸入雜湊全未變；後續只更新本輪 progress 與新增文件／data 診斷產物。原程式、解析、案例、索引、run 與探索一／二結果保留。這是 AI 作者自查，不是獨立真人批准。
- 已確認決策與待確認事項：沿用本輪只診斷、先完成檢索後選 LLM 的授權。提出一個最小改善：另建支持範圍標註版評估 v2，先分清核心概念／背景／不足支持，原 v1 5／8 及所有原結果保留；方案與預期頁修訂均未採用。待使用者確認第 4、40、49 題的關鍵判讀與 v2 方案，不要求自行找資料或重寫解析。
- 結束階段與前進判斷：探索已有可審查診斷，證據足以提出評估改善選擇；未達條件為關鍵人工判讀及新方案接受。原型內容接受、診斷交付、品質驗收、提交與發布分開記錄。未 commit、push、開 PR、合併、公開或改動其他服務。
- 下一步：若採用 v2，AI 先按固定標註規則補齊全 8 題（含其餘 3 題，避免只修未命中），新檔記 parent 雜湊與理由，再獨立呈現支持範圍；不覆寫原案例或把分數提升當檢索進步。排序改善另開單因素比較，仍不開始 LLM 選型。

### 2026-11-16 第二十五筆（版本：5cf7d96 加上既有未提交成果與獨立 v2）
- 開始階段與授權：使用者同意建立獨立支持範圍評估 v2；核對原分支、HEAD、既有檔案後，階段表先記設計與標註執行中。先寫[分類與驗證契約](design/retrieval-support-v2.md)，沒有把同意方法當作全部 AI 判讀已通過。
- 實際工作與產出：補讀原命中的 3、23、28 題完整預期頁、三方法前五及其他題尚未判讀的命中片段。沿用前輪凍結結果，對全 8 題三方法前五聯集、原預期頁全部塊及前輪補查候選，建立 90 筆題號×片段標註；三方法共 24 組／120 個前五位置均覆蓋。每筆記分類、理由、支持／未支持範圍、正文或教材練習題／解答性質、原文雜湊及 pending 人工狀態。原 query 與 expected 只作 parent 對照，不改寫。
- 檔案與來源版本：data/evaluation/rag-retrieval-support-v2.json 為新主來源；同前綴 results.json、review.md、receipt.json 保存計數、全八題原文對照及輸出雜湊。build_support_v2.py 建立，verify_support_v2.py 獨立讀回；均只存 data/。parent SHA-256 為 197e8aa3e7e5725ba720ea1a3b34b790e5034cb92e26ef85ffb5b9b3572eca86，主機 index_id 仍為 19a8fa4bc06d4f90c6fa53b77dac71a063afcae279ed91522f291e1d603d3108。完整版本、數值與限制見[v2 結果](validation/2026-11-16-retrieval-support-v2.md)。
- 實際結果：原 v1 三方法各 5／8 不變。依本批 AI 核心判準，前五含核心片段的題數為 BM25 5、向量 4、混合 6；這是不同評估視角，不是排序提升。第 3 題概述頁與方法依據的差別也納入，沒有只替未命中題放寬標準。24 組集合均另記尚不足直接完整支持現行解析及具體缺口，不把核心片段當完整解題驗收。
- 驗證與限制：執行兩支腳本成功；讀回驗證題號、池覆蓋、無重複、片段雜湊、前五序列、同片段跨方法分類、每組合計五筆、原 v1 命中及舊輸入雜湊保全。未知片段維持 unjudged。依 review 規則檢查文件與差異，git diff --check、相對連結及 data 排除檢查通過，git ls-files data 無輸出。沒有重跑檢索模型、pytest、Docker、CI 或 LLM；37 passed 仍是歷史。有限標註池、非盲審、AI 自查、文字擷取與舊索引程式雜湊差異限制維持。
- 結束階段與前進判斷：審查與交付，v2 資料及結果已可審查；未達條件為關鍵內容人工確認，不能宣稱正式品質驗收。原案例、原結果、索引、程式、解析、探索一／二及前輪診斷未改；只有 brief／progress 同步與新增 v2 文件、data 產物。未 commit、push、PR、合併、公開或操作其他服務。
- 下一步：使用者只需確認第 4 題部分支持、第 40 題未有完整現象定義、第 49 題未中原頁仍有核心支持，並留意新增第 3 題判準的區分。AI 已備妥原文與理由；如有不同意見，另版記修訂與理由，保留 v1／v2.0。內容確認後再另提單因素排序比較，不自行啟動 LLM 選型。


### 2026-11-16 第二十六筆（版本：5cf7d96 加既有未提交成果與同頁上限實驗）
- 開始階段與授權：使用者同意接續建議；先記探索執行中，固定 v2 與各方法原前 20 候選，只在 data/ 做離線同來源同頁保留第一塊的比較。沒有把概括同意視為逐筆標註批准或正式排序採用。
- 實際產出：[實驗報告](validation/2026-11-16-page-dedup.md)；data/evaluation/experiment_page_dedup.py、page-dedup-experiment.json、verify_page_dedup.py。輸出記原案例、v2、診斷排名 SHA-256，來源索引為 19a8fa4bc06d4f90c6fa53b77dac71a063afcae279ed91522f291e1d603d3108。新增十筆 AI 標註只隨實驗保存，未改原九十筆。
- 結果：八題三方法共 24 組中 12 組輸出改變；核心題數 BM25 5→5、向量 4→5、混合 6→6。向量唯一新增為第 32 題原第六名進入第五位；第 28 題向量及混合各損失一個核心片段，其他組亦有背景支持減少。不能宣稱整體品質提升，不採用同頁上限為預設。原 v1 與 v2、索引及生產程式均保留。
- 實際驗證：建立腳本完成；獨立重播 24 組順序、標註套用、計數與摘要，原輸入雜湊未變；再次執行 verify_support_v2.py 通過。後處理微量測中位數取五塊約 0.068 微秒、同頁上限約 0.586 微秒，非端到端延遲。未重跑模型、pytest、Docker、CI 或 LLM，歷史 37 passed 不冒充本輪通過。
- 結束階段與限制：探索已完成可供審查；AI 自查不等於人工驗收。新舊標註待關鍵確認，有限八題、非盲審、教材練習題被索引及未逐頁影像複核限制保留。未 commit、push、開 PR、合併、公開或操作其他服務。
- 下一步：先確認第 28 題獨立支持被移除及第 32 題新增核心支持的判讀，原文對照已在 data/。下一最小候選是依實際內容重疊排除冗餘，而非同頁一律刪除；先量測再固定單一規則比較，尚未選門檻或執行。不改預期頁來追求通過，不開始 LLM 選型。


### 2026-11-16 第二十七筆（版本：5cf7d96 加既有未提交成果；關鍵判讀審查準備）
- 授權與開始階段：使用者要求整理第 28、32 題精簡對照；先記審查準備執行中，僅整理既有證據。
- 產出：data/evaluation/review-28-32.md，含兩題完整查詢、三方法實驗前後片段 ID、六個關鍵完整片段、AI 判讀與三個確認項；原文只放 data/。六塊文字 SHA-256 與原 v2 標註一致。
- 重要補充：重新並讀第 28 題保留與移除的核心片段，發現核心概念高度重疊；現有證據僅確認核心標註數下降，尚未證明必要的獨立資訊流失。第 28 題被移除片段開頭截斷，其 core 分類亦列入待審。不覆寫原實驗或原標註。第 32 題新片段明列核心關係，仍待人工確認。
- 結束階段：審查材料完成，內容判讀仍 pending；AI 意見不是使用者批准。未改排序、評估集或執行新實驗，未跑應用測試；本輪驗證為片段雜湊、對照位置與文件檢查。
- 下一步：使用者可直接回覆 28-A、28-B、32-A；修訂時另存版本，之後才固定實際內容去重規則做單因素比較。未 commit、push 或開 PR。


### 2026-11-16 第二十八筆（版本：5cf7d96 加既有未提交成果；兩題人工確認）
- 開始與實際步驟：收到使用者針對第 28、32 題的審查回覆，進入審查紀錄同步；核對目前進度及工作樹，另存原話與受審資料雜湊，不修改原標註。
- 結果：[人工確認](validation/2026-11-16-support-review-28-32.md)；data/evaluation/review-28-32-human.json 保存使用者原話及三份輸入 SHA-256。使用者認為兩題找到部分的判定皆正確，並確認第 28 題 MAE 未提及、需外部支持。相對超綱為使用者意見，未冒充官方考綱查證。
- 結束與限制：兩題所審支持判讀已獲人工確認；不擴張為全批 v2 通過或同頁上限採用。第 28 題必要獨立資訊流失仍未證明，MAE 外部依據尚未取得。未改排序、模型、案例或歷史結果；未執行新檢索實驗或應用測試。
- 下一步：量測實際內容重疊後固定單一去重規則，沿用全八題做離線比較；完整解析支持仍須另外補足 MAE 等缺口。未 commit、push、開 PR 或公開。


### 2026-11-16 第二十九筆（版本：5cf7d96 加既有未提交成果；實際內容重疊）
- 開始階段：使用者授權實際內容重疊分析；延續已讀規則與第 28、32 題人工確認，先記探索執行中。固定八題三方法前 20 候選，未調排序。
- 實際產出：[重疊分析](validation/2026-11-16-content-overlap.md)；data/evaluation/analyze_content_overlap.py、content-overlap-analysis.json、content-overlap-verification.json。來源診斷 SHA-256 f6cca96f29d53d61fa9e1d9f96c898b073432268a2458b4003f0df3d2d07aa04，主機索引與前輪一致。
- 結果：150 塊、4,560 次成對比較、2,727 個不同片段對；47 對同來源同頁，完全相同及完整包含均為零。第 28 題兩個概念接近核心塊最長共同文字僅 18 字；第 32 題同頁兩塊重疊 99 字，仍各有其餘內容。原前五最高短塊覆蓋率約 42.2%。人工查看最高五對的未重疊尾端由 AI 執行，並非使用者新審查。
- 驗證：獨立以子字串集合核對 2,727 對最大長度、24 組各 190 對及來源雜湊；未改原輸入、未重跑模型或應用測試。原始文字與輸出只在 data/。
- 結束與前進判斷：分析完成；只刪同來源同頁被高排名片段全文包含的低排名塊，是可測的保守單一規則，但本批零觸發，不預期提高命中。未套用正式流程，不為分數降低門檻。字面不同不等於語意不同，必要資訊流失不能由未重疊字數推定。
- 下一步：結束整塊文字去重作為主要改善方向；若繼續改善檢索排名，另選單一查詢因素驗證。上下文拼接與 MAE 外部證據另議，不同時改多項。未 commit、push、開 PR、公開或選 LLM。


### 2026-11-16 第三十筆（版本：5cf7d96 加既有未提交成果；題幹查詢實驗）
- 開始與授權：使用者同意單一查詢因素實驗；先記探索執行中，唯一變因是截去第一個選項標記及其後文字。固定八題、主機索引、三方法、k=5 與 v2 判準。
- 執行：本機快取 BAAI/bge-m3 固定 revision、CPU 離線；先重現原查詢全部 24 組前20，再測題幹。data/evaluation/experiment_stem_query.py 及 stem-query/ 下 queries.json、results.json 保存原文、48組結果與輸入雜湊；evaluation-annotated.json 為補標後結果，annotate.py 保存43筆 AI 新標註分類，人工狀態 pending。evaluation.json／review.md 為補標前待判階段，保留不覆寫。
- 結果：[報告](validation/2026-11-16-stem-query.md)。頁碼命中 BM25 5→3、向量5→4、混合5→4；核心題數5→3、4→2、6→4，皆以八題為分母。第18題混合核心塊降至6；第28題向量兩核心塊降至18、13；第32題 BM25 降至7；第49題三方法失去前五核心支持。未有新增核心命中。
- 驗證：另行讀回核對八組查詢截取、48組排名唯一連續、片段原文與索引一致、頁碼命中、核心存在計數及43筆文字雜湊；來源雜湊未變。收據 verification.json。未跑 pytest、Docker、CI、LLM，未宣稱端到端延遲改善。
- 結束：探索完成，不採用一律去除選項；新增標註尚未人工確認，原28／32的人工批准未擴張。保留原正式查詢與全部歷史結果。下一步建議整理教材可支持範圍與排序／內容缺口，避免持續在同八題選規則；獨立案例與外部依據另議。未 commit、push、開 PR 或公開。


### 2026-11-16 第三十一筆（版本：5cf7d96 加既有成果；缺口清單）
- 開始階段：使用者要求整理教材依據存在但排名不足與教材內容不足；先記整理中，以原完整查詢及原 v2 為基準，未混用題幹實驗排名。
- 完成：[八題缺口清單](validation/2026-11-16-retrieval-gap-register.md)。直接核對資料中的核心塊與三方法排名：第3題向量16、第18題 BM25 7、第32題向量6；另分第4／40題已查核心內容不足、第49題混合原頁集合落差。全八題完整解析限制逐項記錄，情境推論不一概當成教材遺漏。
- 證據與限制：來源為既有 diagnostic.json、v2 標註及28／32人工審查；未新增片段分類或宣稱其他題人工通過。沒有全書不存在性查證，MAE 相對超綱仍為使用者意見，非官方考綱結論。未搜尋外部來源、重跑模型、pytest或Docker。
- 結束與下一步：清單完成可審查，優先建議小範圍 MAE 外部補證，再處理第4／40題核心缺口；排序改善與獨立案例另議。原查詢、索引、v1／v2、探索結果與解析保留，未 commit、push、PR 或發布。


### 2026-11-16 第三十二筆（版本：5cf7d96 加既有成果；MAE 外部補證）
- 開始階段：使用者同意接續 MAE 小範圍外部補證；先記探索執行中，依官方框架技術文件查定義與適用邊界。
- 產出：[獨立補證筆記](validation/2026-11-16-mae-external-evidence.md)；data/evaluation/mae-external-sources.json 保存五份來源網址、查閱日期、顯示版本與短摘記，未保存整頁快照。來源為 scikit-learn 的 MAE、Accuracy、Confusion matrix、LinearRegression 及 Keras 迴歸損失文件。
- 結果：外部證據支持 MAE 定義、連續預測用途及分類指標的差異；綜合推論可說明平方誤差訓練的線性迴歸可用 MAE 評估。沒有推論 MAE 唯一最佳，也未將本題全部選項排除理由標為查證完成。
- 驗證：實際開啟五份官方頁面核對；自造數值的 MAE 以標準 Python 計算為2。未安裝相依、重跑檢索、模型、pytest或Docker；未查官方考綱。外部補證由 AI 判讀待審，不冒充使用者批准。
- 結束與下一步：MAE 缺口更新為外部來源已備妥、待審與整合；原教材索引仍不含此證據，原 v1／v2 成績不變。下一步可審查來源筆記，再議外部知識的獨立索引版本或第4／40題補證。未改原解析、標準答案、語料或排序，未 commit、push、PR 或發布。


### 2026-11-16 第三十三筆（版本：5cf7d96 加既有成果；第4／40題外部補證）
- 開始：使用者同意延續補證；先記探索執行中，核對兩題原查詢與解析，再查第一手技術文件。
- 產出：[外部證據筆記](validation/2026-11-16-fairness-mode-collapse-evidence.md)；data/evaluation/fairness-mode-collapse-sources.json 保存六份來源網址、版本／更新資訊、短摘記及原解析雜湊。來源為 Fairlearn FAQ／指標／前處理、Google GAN問題／詞彙表及 MathWorks GAN診斷。
- 結果：第4題代理特徵機制與公平性評估已有直接支持；具體措施優先性仍是題目推論。原解析 B 把資料改善說成必然加重代理效果、D 把結果群體標籤等同訓練敏感欄位，均列最小措辭修訂建議，未直接改寫。第40題模式崩潰現象定義與其餘三概念比較已有外部來源；不把各故障視為互斥。
- 驗證與限制：已開啟六份官方技術頁相關段落；原解析 SHA-256 與 v2 所記一致；未保存整頁快照。AI 補證待審，不冒充人工接受；未作法規／官方考綱查證或實際模型診斷，未重跑檢索、pytest或Docker。
- 結束與下一步：筆記完成；外部證據可供審查但尚未納入索引。先審查第4題B／D修訂及兩題支持邊界，再另版修訂解析或規劃外部來源整合。原 v1／v2、索引、標準答案、解析保留，未 commit、push、PR 或公開。


### 2026-11-16 第三十四筆（版本：5cf7d96 加既有成果；交付收斂）
- 授權與階段：使用者要求繼續直到需本人介入，沿用上一輪建議做交付整理、實測及試用準備；目前為審查與交付準備，不代替使用者批准內容或提交。
- 產出：[交付與試用入口](validation/2026-11-16-handoff-readiness.md)、README入口、三組本機完整片段與查詢檔。第10題不在八題基準但已在50題解析，明列非獨立泛化測試。data/review/prepare_trial.py 保存建立步驟，trial結果未填人工評分。
- 本輪驗證：Windows 37 passed；Docker test建置快取後，另啟斷網容器實跑37 passed；Compose config及runtime斷網help成功。Docker沙箱不可見，核准使用正常環境CLI後成功。未跑embeddings容器、hosted CI或LLM，不影響其他服務。
- 整理：保留歷史檔案，以最新入口解決舊待辦混淆；保存所有變更的完整diff與雜湊清單於data/review/handoff-trial/。data排除、連結及diff空白檢查；尚未完成獨立程式review或人工品質驗收。
- 結束與下一步：等待使用者對三組試用回覆有幫助／部分／無幫助及理由。收到後處理必要修正、審查最終diff，再請提交授權。原第4題解析修訂建議、外部筆記內容仍待審；未改解析或入庫。未stage、commit、push或開PR。


### 2026-11-16 第三十五筆（版本：5cf7d96 加既有成果；試用第1組回饋）
- 開始與回饋：使用者表示部分有幫助，但未清楚列出 Z-score 概念及公式，認為超出教材範圍。依內容對應第1組第10題；其餘兩組尚未評分。
- 實際核對：讀取原試用五塊及既有完整頁擷取；第一名 S1:3-40:0 已有概述及公式符號，第四名同頁另一塊亦有公式符號，但分數結構已攤平，閱讀困難。因此保留使用者部分有幫助的評分，另記 AI 判讀為公式呈現／解釋不足，不當成教材全無依據。尚未 PDF 影像目視確認原版式。
- 證據：data/review/handoff-trial/feedback-01.json 保存原意、試用結果雜湊、對應假設及核對結論。未修改原檢索結果、索引、解析或使用者意見。此次文件修改已晚於 manifest-final.json，該 manifest／diff 為上一輪快照，提交前必須重產。
- 結束與下一步：第1組已有人工可用性回饋；新增公式可讀性問題待查。優先對照原 PDF，確認是否需公式擷取或閱讀呈現修正；第2／3組仍待使用者回覆。未以此宣告整體驗收或超綱，未提交發布。


### 2026-11-16 第三十六筆（版本：5cf7d96 加既有成果；第1組試用接受）
- 開始與確認：使用者釐清先前未注意到已取回的內容，回覆這樣的測試 OK。依本段對話記第1組試用接受，不代填其他組結果。
- 產出：data/review/handoff-trial/feedback-01-confirmed.json 保存原話、確認範圍及前一回饋雜湊；feedback-01.json 與原結果保留。
- 結束：第1組使用者可用性確認完成；公式扁平化仍為已觀察到的呈現限制，不宣稱已修正。第2／3組尚未明確回覆；提交授權仍未取得。
- 下一步：請使用者確認其餘兩組可用性；之後完成最終diff審查、重產差異與manifest，再請commit／push／Draft PR授權。本輪僅記錄審查，不重跑應用測試或改程式。


### 2026-11-16 第三十七筆（版本：5cf7d96 加既有成果；試用回覆完成與提交準備）
- 使用者確認第2組概念查詢有幫助；第3組回傳MSE仍不足以支持MAE。原話保存在data/review/handoff-trial/feedback-02-03.json，不將限制確認視為完整解題通過。
- 完成作者自查：重讀新增程式、prompt、合成測試、Docker／workflow與相依diff，保留公式排版、外部補證未入庫、hosted CI與LLM未實測等限制。沒有新增程式變更，沿用第三十四筆本輪Windows／Docker各37 passed，不虛構再次測試。
- 交付入口補記三組結果與自查範圍；PR正文草稿、包含未追蹤檔案的最終diff及29檔SHA-256清單保存data/review/handoff-trial/。舊快照保留。data無已追蹤內容；diff空白檢查通過。
- 結束階段：已具備Draft PR候選內容，非獨立真人批准。下一步請使用者審閱full-working-tree-final.patch及pr-body.md，授權commit／push／Draft PR；尚未stage或對外寫入，不含合併與公開。


### 2026-11-16 第三十八筆（版本：b38e031；Draft PR 交付）

- 開始：使用者明確同意最終清單的 commit、push 與 Draft PR；進入審查交付階段，授權不含合併、部署或公開。
- 實際步驟：核對 manifest-for-approval.json 的分支、HEAD 與 29 檔 SHA-256；只 stage 清單檔案，核對 staged 路徑並通過 diff --cached --check。提交 b38e0315bb8a555d651ebed9098425cbd32d356f，推送 docs/rag-next-iteration-plan，建立 Draft PR #3，base 為 main／5cf7d96。
- 結果：GitHub 回傳 Draft=true、merged=false、29 changed files，遠端 PR head 與本機提交一致。資料未納入提交；原案例、索引及評估結果保留。本輪未重跑測試，沿用第三十四筆對同一程式內容實跑的 Windows／Docker 各 37 passed。
- 限制與下一步：首次查詢此提交的 PR workflow runs 為空；再次查詢已取得 CI run 43849133563，狀態 in_progress，尚不能宣稱 hosted CI 通過或失敗。下一步確認 CI 結果，再完成獨立程式審查。MAE 依據不足、公式呈現及其他既有待辦仍保留，不代表整體品質驗收。未合併、未部署。
- 本筆與目前階段摘要為提交後的本機補記，尚未提交；已批准的 29 檔快照保持原樣，不追加未展示的提交。


### 2026-11-16 第三十九筆（版本：main 7376873；PR #3 合併查證與交接收尾）

- 開始：接手時在 docs/rag-next-iteration-plan（b38e031），工作樹僅 progress.md 有第三十八筆補記未提交，無未追蹤檔案。階段為審查與交付，待確認合併與 CI。
- 使用者告知：已合併 PR #3。
- 本輪實際查證（gh 與 git fetch）：PR #3 狀態 MERGED，mergedAt 2026-11-16T10:30:32Z，合併者為 repo 擁有者帳號，合併提交 7376873d61d61af6d3ab04ab41355b38bf25dfaa，父提交為 5cf7d96 與 b38e031；b38e031 與 7376873 的檔案樹無差異。CI run 43849133563（pull_request，b38e031）completed／success，工作 test-and-container 於 10:28:57Z 完成；合併後 main 的 CI run 43849483100（push，7376873）completed／success。第三十八筆記的 in_progress 是當時狀態，原文保留。
- 同步方式：先把 progress.md 與其 diff 備份到工作階段暫存目錄；以 fetch 將本機 main 由 5cf7d96 快轉到 7376873；再從 origin/main 建立 docs/record-pr-3-merge 並帶著未提交修改切換。未使用 reset、clean、強制切換或 stash；切換前後 progress.md 的 SHA-256 相同，無衝突。原分支 docs/rag-next-iteration-plan 本機與遠端都保留。
- 歷史驗證（非本輪）：Windows／Docker 各 37 passed 為第三十四筆實跑。本輪未跑 pytest、Docker、檢索或模型；hosted CI 的 success 是 GitHub 回報的結果，範圍限 ci.yaml 的合成測試與容器檢查。delivery workflow、embeddings 容器、真實 LLM 仍未實測。
- 本輪唯讀檢查：讀 MAE 補證筆記、config/knowledge-base.json、knowledge.py 的 build_index，及本機 mae-external-sources.json 的欄位。現況：五份來源只記 stable 網址、顯示版本與短摘記，full_snapshot_saved 為 false，無內容雜湊，人工審查狀態為待審；build_index 只接受帶雜湊的 PDF 與勘誤檔，外部來源無法也不應直接放進現行來源清單。
- 提出的最小後續工作（未執行，待使用者決定）：為 MAE 建立獨立的外部補證登錄與檢查程式，不入索引。內容為五份來源各記版本化網址、查閱日期、本機快照雜湊與授權標示；逐條主張記支持類型（直接支持／推論／不支持）、對應來源與題號、人工審查狀態。測法：合成測試覆蓋缺版本、缺雜湊、缺審查狀態、來源識別與教材相同、直接支持卻無出處等失敗情境；真實資料檢查每條直接支持的短摘記確實出現在對應快照；隔離檢查確認來源清單、主機索引識別與 v1／v2 評估檔雜湊不變。完成條件：檢查程式對 MAE 登錄通過、既有 37 項測試仍通過、使用者逐條審過主張並留下判定、教材限定基準數字不變。納入檢索須另建索引版本與評估，屬下一個決定。
- 限制：本輪沒有新增來源、下載頁面、重建索引、改評估集或解析；第 4 題措辭修訂、第 4／40 題補證整合、公式呈現、v2 其餘 AI 標註的人工審查都維持未完成。AI 自查不是獨立真人審查。
- 結束階段：PR #3 交付為已合併；MAE 可追溯化在選擇階段等使用者決定。本筆與第三十八筆補記均未 commit、push 或開 PR。


### 2026-11-16 第四十筆（版本：main 7376873 加未提交變更；MAE 外部補證登錄）

- 開始與授權：使用者回覆「接受方案」。依第三十九筆方案執行，並把當時列出的兩個建議一併視為接受：公開文件頁面快照存 data/、進版控的登錄檔不放外部原文。提交、推送與 PR 不在此授權內。階段由選擇進入設計與實作。
- 先定測法：合成測試覆蓋缺版本、缺或錯雜湊、缺授權標示、日期格式、非 https、kind 非 external、id 不以 ext- 開頭或與教材來源相同、快照路徑不在 data/、來源重複、缺審查狀態、支持類型錯誤、直接支持無來源或引用未登錄來源、推論缺推導依據、登錄檔夾帶原文、非 pending 卻無人工審查者或記為 AI、快照被改動、摘記缺漏或不在快照可見文字內、版本字樣不在快照內。先確認測試因模組不存在而失敗，再實作。
- 產出（進版控候選，均未提交）：config/external-evidence.json，5 個來源、13 條主張（直接支持 7、推論 3、來源不支持的限制 3），人工審查狀態全為 pending；src/ipas_hub/evidence.py 檢查程式，`python -m ipas_hub.evidence` 執行，加 `--structure-only` 可不讀 data/；tests/test_evidence.py 共 25 個測試案例。MAE 補證筆記與缺口清單各加一段後續補記，原文未改。
- 產出（只在 data/）：data/external/mae/snapshots/ 五份頁面快照，下載自 scikit-learn 1.9 版本化網址與 keras.io，HTTP 200，使用一般用戶端名稱，未帶任何個人或專案資訊；data/external/mae/excerpts.json 為 7 條直接支持的原文摘記；data/review/mae-evidence/review.md 為 13 條主張的人工審查對照。
- 本輪實跑結果：Windows Python 3.14.7 全套 62 passed（原 37 加新 25）；沙箱無法寫入系統暫存目錄時有 7 個 PermissionError，改指定可寫暫存目錄後全數通過，與程式無關。Docker test 目標建置成功，另以斷網容器實跑 62 passed。真實資料檢查通過：5 個快照雜湊相符、版本字樣存在、7 條直接支持的摘記都在對應快照的可見文字中。另做一次反向確認：把一句摘記改成頁面沒有的句子，檢查以失敗結束，還原後通過。
- 隔離檢查：config/knowledge-base.json 與 knowledge.py 無差異，教材來源仍只有 subject1、subject2；data/index/kb/ 的三個索引目錄未動，主機索引 19a8fa4b… 仍在；評估檔與解析未修改；未重建索引、未跑檢索或模型。git ls-files data 為空。
- 限制：檢查程式只證明可追溯，不證明主張正確；13 條主張與支持類型是 AI 判讀，未經人工審查。Keras 沒有版本化網址，僅以查閱日期與快照雜湊鎖定，快照頁面也未見授權標示，記為未查證；scikit-learn 只核對到頁尾的 BSD License 字樣，條款全文未讀。快照是 HTML 原始檔，未含頁面另外載入的資源。外部補證不進檢索，查詢時仍找不到 MAE 依據；第 28 題教材限定缺口不變。hosted CI 未跑過新測試；README 未更新這個指令。
- 結束階段：實作完成，進入審查與交付，等待兩件事：使用者逐條審 13 條主張；使用者看 diff 後決定是否提交。之後若要讓檢索用到外部補證，須另建索引版本與評估，尚未規劃。


### 2026-11-17 第四十一筆（版本：main 7376873 加未提交變更；端到端 RAG）

- 開始與方向：使用者指出近期偏重八題內部判定，RAG 本身未前進。確認：vLLM 容器＋Qwen 7–8B；外部搜尋先用維基百科、介面可換（日後可接 OpenAI API）；向量儲存先沿用現有檔案式索引跑通，pgvector 列下一步；優先串接電腦既有模型，不下載。已記入 brief 第四輪。MAE 外部補證登錄暫緩，config/external-evidence.json 與 evidence.py 留在工作樹未提交，待使用者決定保留或刪除。
- 既有資源（唯讀查證）：本機已有 vllm/vllm-openai:v0.26.0 映像；另一專案的 volume dev_infra_qwen_trial_cache 存有 Qwen/Qwen3-VL-8B-Instruct-FP8（revision 9cdc6310…，2 個權重檔 9.86 GiB，張量無缺漏，視覺部分 1.07 GiB）。只以唯讀掛載使用，未修改該 volume，也未啟動該專案的服務。GPU 為 RTX 5070 Ti 16 GB，桌面程式約佔 5.4 GB。
- 啟動除錯：第一次啟動失敗，根因是 vLLM 偵測到 WSL2 時預設關閉 pinned memory，而此版需要 UVA；核心 6.18 符合條件，設 VLLM_WSL2_ENABLE_PIN_MEMORY=1 後成功。設定：只載入文字模型、上下文 6144、KV cache fp8、顯存使用率 0.62、enforce-eager。實測權重 9.12 GiB、KV cache 可放 6,608 個 token，啟動約 125–130 秒。
- 實作（未提交）：src/ipas_hub/llm.py（OpenAI 相容介面，預設拒絕遠端端點，金鑰只讀環境變數）；src/ipas_hub/websearch.py（搜尋介面、維基百科 zh-TW、網址固定 oldid、429 重試一次）；rag.py v0.2（搜尋詞規劃、輪流取外部結果、由程式標教材／外部、引用錯誤修正一次後仍錯即拒絕）；prompts/answer.txt 改寫、新增 prompts/web_queries.txt；cli.py 的 ask 改用新流程並加 --format text；compose.yaml 以 vllm 服務取代 ollama，映像以 digest 固定，模型 volume 由 .env 的 LLM_MODEL_VOLUME 指定。README 與設計文件新增 v0.2 契約，v0.1 描述保留並標註已取代。
- 測試：先寫合成測試（假 LLM、假搜尋，不連網）。Windows 82 passed；Docker test 目標建置內 82 passed，另以斷網容器實跑 82 passed；compose config 通過。
- 實機結果（主機 CLI＋容器 vLLM，BM25 k=5，主機索引 19a8fa4b…）：8 題基準全部跑完，最終選項與官方答案 8/8 一致，每題 7–19 秒，約 2,000–4,100 tokens。依據類型：只用教材 4 題、教材＋外部 4 題（含第 18 題重跑）。第 28 題取得維基百科「平均絕對誤差」條目並引用。另以 Compose 的 app 容器呼叫 vllm 服務跑第 28 題，成功。輸出與摘要只在 data/evaluation/e2e/ 與 data/runs/。
- 實跑發現與處理：第一次第 28 題模型寫出不存在的 id（subject1:3-3-3:1）被拒絕，因此加入一次修正重試；外部結果上限被前兩個搜尋詞佔滿，改為輪流取；第 18 題維基百科回 429，加入等待後重試，重跑成功。
- 限制：8 題都在既有 50 題解析範圍內，模型也可能本來就會答，答案一致只代表流程跑得通，不代表品質或泛化；選項由 AI 讀答案判定，未經人工確認。引用只檢查 id 存在：第 28 題首次執行曾把 MAE 掛在沒有 MAE 的教材塊上；最新一次則把引用全放在答案末尾，看不出哪句來自哪個來源；外部搜尋會帶回無關條目（如第 4 題的 Anthropic、第 40 題的社會崩潰），這次模型沒有引用它們。hosted CI 未跑新測試；未用向量或混合檢索做端到端；pgvector 未做。vLLM 已停止以釋放顯存。未 commit、push 或開 PR。
- 結束階段：第四輪在實作，已有可審查原型與實跑證據。下一步：使用者試用 ask 並回饋；決定是否提交，以及下一項改進（引用逐句化與語意檢查、pgvector、或用 8 題以外的題目測試）。


### 2026-11-17 第四十二筆（版本：同第四十一筆，未提交；使用者試用）

- 使用者依設定步驟自行以 Compose 試用，回覆：「我剛剛試用了 成果我非常滿意 都有答對且解析完整」。
- data/runs/ 對應 6 筆執行紀錄（AI 讀紀錄整理，未逐題核對內容）：4 道情境考題與 1 個 Transformer 概念問題皆為 supported，其中 4 筆用教材＋維基百科、1 筆只用教材；「台北今天天氣如何」回 insufficient、未呼叫生成，符合預期。5 筆需生成者約 8.8–20.9 秒，均無修正重試、無搜尋錯誤。
- 記為使用者可用性試用接受。答案正確與解析完整是使用者判斷；是否逐一核對引用內容，使用者未提及，因此引用語意正確性仍列為未驗證，不視為品質驗收或結案。
- 下一步：等待使用者決定是否提交（需先看完整 diff）及 MAE 登錄檔去留；之後再選下一項改進。


### 2026-11-17 第四十三筆（版本：提交前工作樹；提交授權與 MAE 登錄刪除）

- 使用者回覆：「我覺得先提交與 PR merge／MAE登錄檔刪除／下一步我想開另一個對話接續」。授權本批 commit、push、開 PR 及 CI 通過後合併。
- 刪除未提交的 config/external-evidence.json、src/ipas_hub/evidence.py、tests/test_evidence.py；兩份 validation 文件中描述該登錄的補記一併還原。本機 data/external/mae/ 的快照與 data/review/mae-evidence/ 不進版控，保留未動。原 MAE 補證筆記（已在 main）不改。
- 提交前驗證：Windows 57 passed（原 37＋RAG 新增 20）；Docker test 目標與斷網容器結果見本筆末行；git diff --check 通過、data/ 無已追蹤檔案。
- 實際結果：Docker test 目標建置內 57 passed，斷網容器實跑 57 passed，compose config 通過。分支由 docs/record-pr-3-merge 更名為 feat/end-to-end-rag，以符合內容。


### 2026-11-17 第四十四筆（版本：main 7c74cbe；PR #4 合併）

- 依使用者授權：提交 ef67cea（13 檔，739 行新增、81 行刪除），推送 feat/end-to-end-rag，建立 PR #4（https://github.com/Cheryl33990/ipas-learning-hub/pull/4）。提交前完整 diff 存於 data/review/pr4-full.patch，並掃描無個人資訊、題目原文或金鑰。
- 實際查證：PR CI（run 44004865608，test-and-container）pass；以 merge commit 合併，mergedAt 2026-11-17T02:42:34Z，合併提交 7c74cbea3c7e3296ca5326cfe1959ed96f4742b8；合併後 main 的 CI（run 44004961566）completed／success；ef67cea 與 7c74cbe 檔案樹相同。本機 main 已快轉並切回 main；feat/end-to-end-rag 本機與遠端分支保留。
- 本筆與階段表更新為合併後的本機補記，尚未提交。
- 下一步：使用者將開新對話接續；建議先把本筆補記以小 PR 提交，再選下一項改進。


### 2026-11-17 第四十五筆（版本：637944a 加未提交變更；逐句引用與字詞核對）

- 接手核對：PR #4 為 MERGED、合併提交 7c74cbe，PR 與 main CI 皆 success；本機 main 與 origin 一致。Windows 重跑 57 passed（本輪實跑，非沿用）。
- 使用者看過 diff 後同意：第四十四筆補記提交為 637944a，推送 docs/record-pr-4-merge，開 [PR #5](https://github.com/Cheryl33990/ipas-learning-hub/pull/5)，CI（run 44005526281）pass；使用者同意後以 merge commit 合併，mergedAt 2026-11-17T03:00:22Z，合併提交 add04c59c09fd87c2610497c124f56d9c3a13a89。
- 使用者同意 AI 建議的下一步「引用逐句標示＋簡單內容核對」；pgvector、網頁介面延後，候選 4（8 題以外題目）併入本項實跑。契約見設計文件的生成契約 v0.3。
- 實作（未提交，分支 feat/sentence-citations）：模型改回傳 segments（每句 text＋citations）；程式產生 [教材n]／[外部n] 標記並清除模型自寫的 id；同頁多片段標第幾段；字詞核對標出句中英文詞／數字不在所引片段、或中文二元組重疊低於 0.1 的句子（只標 ⚠，不拒絕）；insufficient 且無 segments 時接受並由程式補說明；修正後仍不合格的錯誤訊息列出具體原因。prompt、README 同步更新。
- 測試：先改寫／新增合成測試再實作；Windows 67 passed。Docker test 目標與 hosted CI 本輪未跑。
- 實機（主機 CLI＋容器 vLLM，BM25 k=5，索引 19a8fa4b…，最終程式版本重跑一次）：第 28 題＋8 題以外的第 7、15、22、36、45 題。輸出只在 data/evaluation/e2e-v03/。
  - 答對 3 題（28、22、36）；答錯 1 題（15：官方 C 為 k-匿名化，模型選差分隱私，且最後未寫選項字母。使用者說明錯因：題目要避免以間接識別資訊交叉比對後重新識別特定個人，正是 k-匿名化針對的情境。維基「K-匿名性」條目已取回並被引用，屬模型推理錯誤，不是檢索缺漏）；2 題回依據不足（7、45），模型未編造答案。第 45 題問 LIME，維基搜尋取回「青檸」與 Lime 消歧義頁，教材前 5 塊也不含 LIME。
  - 逐句：supported 的 4 題共 22 句、17 句帶引用；不再出現引用全堆在末句。第 36 題只有第一句帶引用，其餘選項分析未引用。
  - 字詞核對：第 28 題標出 2 句（K-means、SVC 不在所引教材片段），屬合理提示。重疊門檻先試 0.3：首次實跑 17 句帶引用，重疊在 0.14–0.58，合理改寫與掛錯的句子分不開，標出過半，因此暫定改為 0.1，主要依英文詞缺漏。漏標：第 15 題「隨機抽樣」句掛到維基「隨機抽樣一致」（RANSAC），未被標出。
  - 每題 3–16 秒；無修正重試。AI 依官方答案判讀對錯，引用內容未經人工逐句核對。vLLM 已停止。
- 限制：6 題樣本小，只說明行為，不當品質比例；字詞比對不是語意驗證；外部搜尋的詞歧義（Lime／青檸）與教材檢索漏召回是 2 題依據不足的原因，第 15 題則是證據在手仍推理錯誤；本輪皆未處理。
- 使用者回覆：接受本批提交與開 PR、同意合併 PR #5；本輪不自行試用。
- 結束階段：第五輪實作完成並提交開 PR（合併另行確認）。下一步：之後候選為搜尋詞消歧義（如在搜尋詞加領域詞）、網頁介面、pgvector。


### 2026-11-17 第四十六筆（版本：877feb4 加未提交變更；外部搜尋前後文與英文維基備援）

- 使用者同意合併 PR #6：CI（run 44007121622）pass，以 merge commit 合併，mergedAt 2026-11-17T03:05:46Z，合併提交 877feb4。
- 使用者提出以前後文判斷同名詞，並接受引進英文來源。實作見設計文件「外部搜尋 v0.4」：中英概念詞＋必要時的領域詞、相關性與消歧義頁過濾、取含概念詞的段落、中文無結果或出錯時改查英文維基、請求間隔與逐詞失敗隔離；字詞核對對無中文的片段不算重疊。
- 未採用 bge-m3 篩選：本機實測載入約 19 秒、計算約 3 秒；第 7、15、22、28、45 題的外部條目相似度，無關條目 0.33–0.39，有用條目 0.52–0.72，掛錯的 RANSAC 0.54，無法單靠分數區分。
- 測試：先寫合成測試；Windows 77 passed。Docker 與 hosted CI 本輪未跑。
- 實機（主機 CLI＋容器 vLLM，BM25 k=5，索引 19a8fa4b…）：同第四十五筆 6 題，輸出在 data/evaluation/e2e-v04/。過程中改了四次：(1) 第一次加入領域詞時，搜尋過嚴，第 7 題變為依據不足，且多詞請求觸發 429，第 22、36 題沒有外部結果；(2) 英文詞改完整字比對（ChromiumOS 因 timeline 被當成 LIME），並在英文加領域詞查不到時改用概念詞重查，中文出錯時改查英文；(3) 有領域詞時要求導言或段落含領域詞（排除 Chromium OS Lime）；(4) 第 45 題最後一次先遇 429，等待 90 秒單題重跑成功。第 45 題的 v0.3 輸出被這次誤寫入後移到 v0.4 目錄，v0.3 的結果只留在 data/evaluation/e2e-v03/summary.json。
- 最終結果（28、22、15、7、36 為最終程式前一版的整批執行，45 為單題重跑；核對結果以最終程式對已存輸出重算）：6 題最後一句的選項都與官方答案一致（AI 判讀，未經人工逐題核對）。
  - 第 7 題：中文無相關條目，改查英文維基 Human-in-the-loop，選 B（v0.3 為依據不足）。
  - 第 36 題：中文無相關條目，英文取到 Feature Importance 與 Random forest 中講打亂特徵值的段落，選 C。
  - 第 45 題：取到英文維基 Explainable artificial intelligence 中的 LIME 段落，選 D（v0.3 為依據不足）。
  - 第 15 題：選 C（v0.3 選 A）。證據相同類型、結果不同，表示模型在此題不穩定，不視為已修正。
  - 字詞核對共標出 3 句：第 28 題 K-means、SVC 兩句（合理提示），第 15 題一句重疊 0.09。
- 限制：只有 6 題，而且搜尋規則是看著這 6 題調整的，結果偏樂觀，不代表泛化；中文相關性規則仍放過「匿名者（黑客組織）」；連續實跑容易遇到 429。使用者同意後，User-Agent 加上 repo 網址作為聯絡方式（AI 評估：維基媒體只在內部記錄 IP 與 User-Agent，不公開；不含密碼或金鑰；repo 為私人）。是否因此減少 429 尚未驗證。
- 使用者同意本批提交與開 PR。
- 結束階段：提交並開 PR，合併另行確認。


### 2026-11-17 第四十七筆（版本：main 7ecb211；PR #7 合併）

- 使用者同意提交與開 PR，並同意 User-Agent 附 repo 網址：提交 c0f88cb，開 [PR #7](https://github.com/Cheryl33990/ipas-learning-hub/pull/7)，PR CI（run 44009954603）pass。
- 使用者同意合併：以 merge commit 合併，mergedAt 2026-11-17T03:26:28Z，合併提交 7ecb211fff079168b33c903317cefdd0d659c61d；合併後 main CI（run 44010228232）success。本機 main 已快轉。
- 本筆為合併後本機補記，尚未提交。
- 使用者決定（已記入 brief 第四輪）：網頁介面採現成開源 LLM 平台當介面、背後接本專案 RAG；平台須可商用、無使用人數限制，選型時與平台內建 RAG 以相同題目並排比較，判斷自建部分的實際效益。pgvector 目前不需要，保留給日後其他主題或大量文件。
- AI 回顧（供參考，未經使用者確認）：勘誤、教材頁碼、來源區分、中英維基備援與依據不足處理是平台內建 RAG 不易提供的部分；多輪 8 題人工判定、支持範圍 v2、同頁上限實驗與 MAE 登錄偏研究性質，對好用貢獻小。從未以相同題目比較平台內建 RAG，自建是否較好尚無證據。
- 使用者指出：引用直接給 PDF 第幾頁最好用，教材章節頁碼（如 3-36）不算亮點。查證：索引只存章節頁碼，未存 PDF 頁序（guide.read_pages 未保留）。使用者決定先不補，併入下一輪：並排比較以「引用能否對回 PDF 頁碼」為首要項目，比較後再決定是否保留自建檢索及補 PDF 頁碼（兩者並列，並可連到 檔案.pdf#page=N）。
- 下一步：使用者將開新對話進行網頁介面選型；建議先以小 PR 提交本筆補記與 brief 修訂。


### 2026-11-17 第四十八筆（版本：main cac0f1c；平台授權查證與候選比較）

- 接手核對：PR #5–#7 皆 MERGED，本機與 origin main 同為 7ecb211，main CI（run 44010228232）success。本輪未跑 pytest、vLLM 或任何題目。
- 使用者同意後：第四十七筆補記與 brief 修訂提交為 8ffe2d5，開 [PR #8](https://github.com/Cheryl33990/ipas-learning-hub/pull/8)，PR CI（run 44025786830）pass，以 merge commit 合併，mergedAt 2026-11-17T05:41:47Z，合併提交 cac0f1c；合併後 main CI（run 44025899215）success。
- 授權查證（2026-11-17，以 GitHub API 讀各 repo 預設分支的 LICENSE 原文）：
  - 通過：AnythingLLM v1.19.0（MIT）、LibreChat v0.8.8（MIT）、RAGFlow v1.0.0（Apache-2.0）、Kotaemon v0.12.0（Apache-2.0，最後 commit 2026-05-30）。Onyx v5.1.3 為 ee 目錄企業授權、其餘 MIT。
  - 不通過：Open WebUI v0.13.3（第 4 條：30 天內使用者超過 50 人不得移除或更改品牌）、Dify 1.19.0（多租戶需授權、不得移除 LOGO）、LobeHub v2.3.3（衍生作品需商業授權）、FastGPT v4.17.4（多租戶 SaaS 需授權、不得移除 LOGO）。Chainlit repo 已封存，排除。
- 功能（只讀原始碼與 README，未實跑）：AnythingLLM 匯入 PDF 時把各頁合併、不保留頁碼；LibreChat 檔案引用帶 pages 並顯示頁碼，原始碼找不到 `#page=` 連結，且檔案檢索是 agent 工具，需要 tool calling；Open WebUI 的引用視窗會連到 `檔案#page=N`（授權不通過，僅供參考做法）；RAGFlow 官方建議 4 核／16 GB RAM／50 GB 磁碟；所有平台的內建 RAG 都需要嵌入模型。
- 環境查證：compose.yaml 的 vLLM 未開 tool calling，max-model-len 為 6144；本機 Hugging Face 快取有 models--BAAI--bge-m3。
- 映像壓縮後大小（docker manifest inspect，尚未下載）：LibreChat 0.99 GB、其 RAG API lite 0.59 GB、mongo 8.0.20 0.31 GB、meilisearch v1.35.1 0.11 GB、pgvector 0.8.0-pg15 0.16 GB；AnythingLLM 1.19 GB。
- 使用者決定：嵌入模型用本機已快取的 bge-m3，不下載新模型。
- AI 建議（待使用者確認）：實測 LibreChat 與 AnythingLLM，兩者是分開實測、並排比較的兩個候選，不是合併使用；最後只留一個當介面。
- 結束階段：選擇（第一步）。下一步：使用者選定實測平台並同意映像下載與 vLLM 開 tool calling。


### 2026-11-17 第四十九筆（版本：分支 chore/platform-compare，cac0f1c 加未提交變更；平台內建 RAG 並排實測）

- 使用者同意：實測 LibreChat 與 AnythingLLM、下載六個映像、替 vLLM 加 tool calling。compose.yaml 的 vllm 新增 `--enable-auto-tool-choice`、`--tool-call-parser=hermes`（未提交）。
- 環境：vLLM（Qwen3-VL-8B-Instruct-FP8）與本專案相同；嵌入用本機快取 bge-m3，以臨時腳本包成只綁 127.0.0.1 的 /v1/embeddings（CPU，不下載）。臨時腳本、平台設定與全部輸出只在 data/evaluation/platform-compare/ 與 data/platforms/librechat/，不進版控。
- 平台版本與設定：AnythingLLM `mintplexlabs/anythingllm:latest`（預設工作區設定：topN 4、相似度門檻 0.25、chat 模式）；LibreChat `librechat:latest`＋rag-api lite＋mongo＋pgvector（未啟用 meilisearch），agent 只開 file_search，temperature 0。兩者皆用預設切塊，未調參。映像解壓後大小：AnythingLLM 5.15 GB、LibreChat 4.3 GB、rag-api 2.52 GB、mongo 1.28 GB。記憶體約 AnythingLLM 0.64 GB、LibreChat 四個容器合計約 0.84 GB。
- 題目：與第四十五、四十六筆相同的 6 題（28、7、15、22、36、45），各跑一次；另加一題勘誤探針（平均差定義，科目 1 頁 3-25）。本專案 6 題沿用 data/evaluation/e2e-v04/out/ 的既有輸出，本輪只重跑勘誤探針（--web none）。
- 結果（AI 依官方答案與字串比對判讀，未經人工逐題核對）：
  1. PDF 頁碼：LibreChat 每個來源帶 PDF 頁序（如 3-36 回報第 42 頁，已用 pypdf 核對相符）；介面上是否能點開到該頁只讀過原始碼（顯示頁碼、無 `#page=`），未在畫面驗證。AnythingLLM 來源只有檔名，無頁碼。本專案只有章節頁碼。
  2. 選項：AnythingLLM 6／6 與官方一致，但 5 題只回一行選項、沒有理由。LibreChat 4／6 一致（7、22、36、45）；第 28、15 題把問題改寫成檢索詞後寫成概念說明，沒有選出選項。本專案 v0.4 為 6／6（既有結果）。
  3. 教材與外部來源：兩個平台都沒有外部來源，也沒有行內引用標記（LibreChat 的回答 0 個引用錨點）；本專案逐句標 [教材n]／[外部n]。
  4. 依據不足：兩個平台取回的片段多半不含題目關鍵詞（MAE、Human-in-the-loop、LIME、Permutation、半監督、k-匿名皆 0 個片段命中），仍直接作答且未說明依據不足；LibreChat 第 15 題還寫「ipas-subject1.pdf 提到 k-匿名化技術」，但取回片段沒有這個詞。本專案對同樣缺口改查維基並標為外部。
  5. 勘誤：AnythingLLM 回答勘誤前的舊定義（片段為舊文字）；LibreChat 取回舊文字片段，回答只有「根據教材內容，」即中斷（原因未查）；本專案回答勘誤後文字並標 3-25。
  - 耗時：AnythingLLM 1–10 秒；LibreChat 3–21 秒；本專案 3–22 秒（既有紀錄）。
- 限制：只有 6 題加 1 題探針、各跑一次；平台用預設設定，未嘗試調整提示詞、切塊或 topN；以 API 呼叫，未檢視實際畫面；經 Git Bash 上傳造成 AnythingLLM 中文檔名亂碼，屬操作問題，不是平台缺陷；選項一致不代表理由正確。
- 驗證：compose config 通過；Windows 77 passed（本輪實跑）；勘誤探針確認加上 tool calling 參數後 ask 仍可正常執行。Docker test 目標與 hosted CI 本輪未跑。
- 收尾：vLLM 與嵌入端點已停止；兩個平台的容器仍在執行，供使用者檢視。
- AI 建議（待使用者決定）：保留自建檢索；補 PDF 頁序（與章節頁碼並列，可連到 檔案.pdf#page=N）；第二步的介面建議 LibreChat。
- 結束階段：選擇（第一步比較完成，等使用者決定）。


### 2026-11-17 第五十筆（版本：分支 chore/platform-compare；使用者決定與清理）

- 使用者決定：第二步的介面用 AnythingLLM；沒選上的平台移除以釋放記憶體與容量；同意提交 compose.yaml 與 progress 變更並開 PR（合併另行確認）。
- 使用者指出官方學習資源頁還有其他素材當時未下載，現在可以擴充，用來改善「樣本小」的限制。要下載哪些檔案尚未確認。
- 清理：LibreChat 的四個容器、四個資料卷、網路與五個映像（librechat、rag-api lite、mongo、meilisearch、pgvector）已移除；本機設定目錄 data/platforms/librechat 已刪除。實測輸出保留在 data/evaluation/platform-compare/。AnythingLLM 容器與資料卷保留。
- 未決：是否補 PDF 頁碼，使用者尚未明確回覆。


### 2026-11-17 第五十一筆（版本：分支 feat/rag-chat-endpoint，基於 chore/platform-compare；聊天介面端點）

- PR：第四十八至五十筆與 compose 的 tool calling 參數已提交為 [PR #9](https://github.com/Cheryl33990/ipas-learning-hub/pull/9)，PR CI（run 44033195042）pass，尚未合併（待使用者同意）。
- 官方學習資源頁（2026-11-17 讀取）：初級公告試題共 8 份（114 年第四梯次、115 年第一、二、三次，各兩科），本機只有 115 年第三次第一科；另有中級教材 3 份、中級試題 6 份、中級勘誤表。頁面未顯示試題的下載網址。尚未下載任何檔案，待使用者確認範圍。
- 第二步實作（未提交）：依使用者選定的 AnythingLLM，新增 src/ipas_hub/server.py 與 `serve` 指令、cli.answer_text、tests/test_server.py；compose.yaml 新增 `ui` 服務（映像以 digest 固定）；設計文件新增「聊天介面端點 v0.5」；README 新增聊天介面一節。先寫合成測試再實作。
- 測試：Windows 92 passed（原 77＋新增 15，本輪實跑）；`docker compose --profile llm --profile ui config -q` 通過。Docker test 目標與 hosted CI 本輪未跑。
- 實機（主機 serve＋容器 vLLM＋容器 AnythingLLM，經 AnythingLLM 的 API 提問，輸出在 data/evaluation/ui-endpoint/）：
  - vLLM 尚未就緒時直接呼叫端點：回覆「⚠ 無法產生有依據的解答」與原因，沒有冒充解答。
  - 第 28 題 15.8 秒、第 45 題 10.6 秒、勘誤探針 3.6 秒，皆回傳與 CLI 相同格式的文字（狀態、逐句標記、⚠、依據清單）；平台自身來源數為 0，表示平台沒有另外做檢索。第 28 題選 C、第 45 題選 D，與官方一致；勘誤探針為勘誤後文字。
- 限制：只跑 3 則；維基 429、格式不合格兩種失敗只有合成測試，未在實機重現；聊天畫面的實際排版未檢視（瀏覽器自動化工具本輪連不上）；沒有多輪對話；引用仍只有章節頁碼。
- 收尾：vLLM 與 serve 已停止；`ui` 容器仍在執行。原先以 docker run 建立的實測用 AnythingLLM 容器與資料卷已移除，改由 compose 管理。
- 未決：PR #9 合併；本批變更的提交；是否補 PDF 頁碼；要下載哪些官方試題。
- 結束階段：實作（第二步），待使用者試用與審查 diff。


### 2026-11-17 第五十二筆（版本：main 222013a 加 feat/rag-chat-endpoint 未提交變更；使用者試用與下一輪決定）

- 使用者同意合併 PR #9：以 merge commit 合併，mergedAt 2026-11-17T06:58:51Z，合併提交 222013a；本機 main 已更新。
- 使用者試用 AnythingLLM＋本專案端點後決定：
  1. 補上 PDF 頁碼，並希望引用能連到教材的該頁。
  2. 下載官方學習資源頁的其他試題。
  3. 加入 PostgreSQL＋pgvector 向量資料庫，讓他人可以重現本專案。這修訂了 brief 第四輪「向量儲存（修訂）」列的「目前不需要」。
- 第五十一筆的第二步變更（端點、ui 服務、測試、設計 v0.5、README）仍未提交；使用者沒有另外表示提交授權。
- 下一步：使用者將開新對話接續，先處理第二步變更的提交，再做 PDF 頁碼、試題下載與 pgvector。


### 2026-11-17 第五十三筆（版本：main 222013a 加 feat/rag-chat-endpoint 未提交變更；新對話接手核對與提案）

- 接手核對（本輪實際查證）：PR #9 為 MERGED，本機與 origin main 同為 222013a，main CI（run 44035189553）success。本機在 feat/rag-chat-endpoint（55901b3，已含於 main），未提交變更為 6 個修改檔與 2 個新檔，與交接所述一致。
- 本輪實跑：Windows 92 passed（.venv，pytest -p no:cacheprovider）；`docker compose --profile llm --profile ui config -q` 通過。vLLM、AnythingLLM、任何題目、Docker test 目標與 hosted CI 本輪未跑；第五十一筆的實機結果是上一輪的。
- 本筆變更：只更新 progress（開頭進度、階段表第七輪列、本筆），程式與其他文件未動。
- 已向使用者提出（皆待確認，尚未實作）：
  1. 第二步變更提交與開 PR。
  2. PDF 頁碼：索引每塊加 PDF 頁序，引用顯示「3-36（PDF 第 42 頁）」；`serve` 同一個埠以唯讀方式提供索引所列教材 PDF，依據清單改為帶 `#page=N` 的 Markdown 連結。
  3. 試題下載：先找出下載網址並列出檔名、來源與大小，確認後才下載。
  4. pgvector：檢索包成可替換的儲存介面，檔案索引保留；BM25 維持在程式內、預設方法不變。
- 使用者回覆（2026-11-17）：「我都同意，而 D 的部分按照你的建議」。即同意第二步變更提交與開 PR（合併另行確認）；同意 PDF 由 `serve` 同埠提供、依據清單改 Markdown 連結；pgvector 的重現路徑採「Postgres 存片段、預設 BM25、不需下載嵌入模型，向量檢索為選用」。
- 結束階段：第二步為審查與交付（已獲提交與開 PR 授權）；PDF 頁碼進入實作；試題下載與 pgvector 依序進行，下載範圍與映像仍須先列出再確認。


### 2026-11-17 第五十四筆（版本：分支 feat/pdf-page-links，9814af5 加未提交變更；PDF 頁碼與教材連結）

- 第二步交付：提交 9814af5 並推送 feat/rag-chat-endpoint，開 [PR #10](https://github.com/Cheryl33990/ipas-learning-hub/pull/10)；PR CI（run 44037657582）pass。尚未合併，合併前需使用者同意。
- 實作（未提交，先寫合成測試）：guide.py 的 Page／Chunk 加 `pdf_page`，`read_pages()` 記 PDF 頁序；knowledge.py 把 `pdf_page` 寫入片段、`pdf` 路徑寫入來源；rag.py 的 sources 帶來源識別與 PDF 頁，`render_text` 顯示「（PDF 第 N 頁）」並可輸出 Markdown 連結；server.py 新增唯讀的 `/files/<名稱>` 允許清單；cli.py 新增 `source_files`、`textbook_link` 與 `serve --link-base`。送給模型的 evidence 未變。設計文件新增 v0.6，README 與 brief 同步。
- 測試：Windows 98 passed（原 92＋新增 6，本輪實跑）。Docker test 目標與 hosted CI 未跑。
- 新索引（舊的三個目錄未動）：BM25 版 data/index/kb/8e487281…、含 bge-m3 向量版 a0ff519f…（本機快取，建置 72 秒）。兩者由未提交的工作樹建立，提交後 code_version 會不同，必要時重建。
- 核對（本輪實跑）：新索引 266 塊的 id 與文字與原 19a8fa4b… 完全相同，全部帶 `pdf_page`；科目 1 的 3-36 = PDF 第 42 頁、3-25 = 第 31 頁，與上一輪 pypdf 核對一致；科目 1 片段涵蓋 PDF 第 5–70 頁、科目 2 第 5–61 頁。
- 實機（另開 8101 埠的 serve、`--web none`，既有 vLLM；輸出在 data/evaluation/pdf-links/）：勘誤探針 3.8 秒，依據為「[教材1] [教材 初級科目 1 人工智慧基礎概論 3-25（PDF 第 31 頁）](http://127.0.0.1:8101/files/subject1.pdf#page=31)」；`/files/subject1.pdf` 回 200、application/pdf，下載內容的 SHA-256 與設定檔相同；`/files/../../.env` 回 404。
- 未驗證：AnythingLLM 畫面是否把依據渲染成可點的連結、瀏覽器是否跳到該頁（Chrome 擴充功能本輪未連線）；經 AnythingLLM 的完整來回本輪未跑，因為 8100 埠是使用者自己啟動的舊版 serve，未去動它。維基搜尋的題目本輪未跑。
- 收尾：我啟動的 8101 serve 已停止。vLLM、`ui` 容器與 8100 的 serve 在本輪開始前就在執行，未更動；vLLM 仍佔用顯存，用完需 stop。
- 下一步：使用者看 diff；以新索引重啟 serve 後在畫面點一次連結；同意後提交並開 PR。之後進行試題下載（先列檔名、網址、大小）。
- 結束階段：審查與交付（PDF 頁碼，待提交授權與畫面驗證）。
- 補記（同日，使用者畫面驗證）：使用者第一次重啟 serve 時仍用舊索引 19a8fa4b…，`/files/` 回 404（舊索引沒有 PDF 頁序與教材路徑，屬預期行為）；改用新索引 8e487281… 重啟後，使用者回覆「都可以點!!! OK 沒有問題」，即 AnythingLLM 畫面的教材連結可點並開到教材頁。這是使用者親自操作的結果，AI 未檢視畫面。使用者同意提交並開 PR（合併另行確認），並指示接續試題下載。


### 2026-11-17 第五十五筆（版本：分支 feat/pdf-page-links，135e1a1 加本筆未提交；試題下載範圍探查）

- PDF 頁碼交付：提交 135e1a1 並推送，開 [PR #11](https://github.com/Cheryl33990/ipas-learning-hub/pull/11)（疊在 PR #10 之上）；提交前 Windows 98 passed。PR #10、#11 皆未合併，合併前需使用者同意。
- 官方學習資源頁探查（2026-11-17，只讀頁面 HTML 並對各檔送 HEAD 查大小，未下載任何檔案內容）：頁面原始碼內含 21 個資源檔網址，全部在 `https://www.ipas.org.tw/api/proxy/uploads/certification_resource/bf93f438f7be48d295c1b40a34d79f3d/` 之下，HEAD 皆回 200，合計約 36.3 MB。上一輪「頁面未顯示試題下載網址」的說法更正為：網址在頁面原始碼內。
  - 初級試題 8 份（0.38–0.59 MB）：114 年第四梯次、115 年第一、二、三次，各兩科。115 年第三次第一科大小 590,445 bytes，與本機既有檔相同（未比對雜湊）。
  - 中級試題 6 份（0.40–1.60 MB）：114 年第二梯次、115 年第一次，各三科。
  - 中級學習指引 3 份（4.5、6.4、4.7 MB）與中級勘誤表 1 份（0.38 MB）。
  - 初級學習指引 2 份與初級勘誤表 1 份：本機已有，大小與本機檔相同。
- AI 建議的下載範圍（待使用者確認）：初級其餘 7 份試題，合計約 3.3 MB，存 data/raw/exam/；中級教材、試題與勘誤先不下載，因知識庫目前只有初級兩科。
- 結束階段：試題下載為定義（待使用者確認範圍）。


### 2026-11-17 第五十六筆（版本：分支 chore/more-exams，main 7371408 加未提交的 progress、brief；合併、下載與新題試跑）

- 合併（使用者同意「照順序合併」）：PR #10 以 merge commit 合併為 37770a3（2026-11-17T07:49:04Z），PR #11 合併為 7371408（07:49:13Z）；合併後 main CI（run 44041640929）success。本機 main 已更新。合併不等於驗收或結案；兩個 PR 皆無獨立真人程式審查。
- 下載（使用者確認範圍：初級其餘試題，加上中級試題、教材、勘誤）：17 份、合計 25.18 MB，全部來自第五十五筆所列網址，下載後檢查為 PDF 且大小與 HEAD 相同。放在新子目錄，未動既有的 exam/、guide/（既有探索程式假設這兩個目錄各只有一份 PDF）：
  - data/raw/exam-beginner/ 7 份（3.34 MB）、data/raw/exam-intermediate/ 6 份（5.82 MB）、data/raw/guide-intermediate/ 3 份（15.64 MB）、data/raw/errata-intermediate/ 1 份（0.38 MB）。
  - 清單（檔名、來源網址、大小、SHA-256、時間）在 data/raw/download-manifest-2026-11-17.json。全部不進版控（已用 git check-ignore 確認）。
- 現有切題程式（exam.py）對新試題的結果（只看題數，未逐題核對內容）：初級 7 份中 6 份切出 50 題，114 年第四梯次第一科切出 49 題（缺第 4 題，原因未查）。中級 6 份切出 39–50 題，有缺題，現有規則不完全適用；中級教材與勘誤尚未開檔檢查，也未納入知識庫。
- 新題試跑（檢查搜尋規則是否過度貼合原本 6 題）：
  - 做法：固定亂數種子 20261117，初級 7 份新試題各抽 1 題再加抽 1 題，共 8 題（科目 1 三題、科目 2 五題），都是先前沒跑過的題目；`ask` 預設設定（BM25、k=5、維基百科），索引 8e487281…，vLLM Qwen3-VL-8B-FP8，各跑一次，題間隔 6 秒。題目與輸出在 data/evaluation/new-exams/。
  - 結果（AI 讀回答後與官方答案比對，未經人工核對，理由是否正確未判定）：8 題選出的選項皆與官方答案一致；全部回 supported，依據為只用教材 4 題、教材＋外部 2 題、只用外部 2 題；耗時 8.7–17.8 秒；沒有執行錯誤，沒有遇到維基 429。
  - 觀察到的問題：
    1. 8 題中 5 題沒有明寫「答案：X」，其中 2 題只講概念、沒提選項代號，需對照題目才知道選哪個。
    2. 外部來源掛錯一例：「Chunking」配到英文維基的心理學條目（Chunking (psychology)），不是文件切塊；回答的結論與官方一致，但引用不支持該句的技術內容，字詞核對只標出其中一句。
    3. 字詞核對的誤標：8 題共 7 句被標 ⚠，多數是句中的英文詞（SOP、LLM、KPI、MVP、API）來自題目本身而不在教材片段內。
    4. 2 題完全靠外部資料（MCP、Chunking），教材檢索前五筆沒有相關內容。
  - 限制：8 題、各一次；選項一致不代表理由正確；沒有與調整前的規則對照，只能說「未見明顯變差」，不能量化泛化能力。
- 結束階段：試題下載為收尾（待使用者確認）；pgvector 為設計與測試規劃（細部設計待提）。


### 2026-11-17 第五十七筆（版本：分支 chore/more-exams，main 7371408 加未提交變更；答案選項與核對註記）

- 使用者決定：先修第五十六筆的問題 1（沒寫答案選項）與 3（⚠ 誤標）再做 pgvector；progress 連同修改一起提交並開 PR；同意下載 pgvector 映像與 psycopg 套件。
- 問題 3 的做法調整（AI 判斷，與第五十六筆的原提議不同）：原提議「略過題目裡出現過的詞」。用既有輸出檢查後發現，第 28 題被標的 K-means、SVC，以及當初掛錯的 MAE 都在題目內；新題第 4 題被標的「AI」也是真的掛錯（引到心理學條目）。略過會藏掉這些，因此改為保留標記、註明「題目中的詞」。
- 實作（先寫測試）：prompt 要求最後一句為「答案：X」；rag.py 新增 has_options、answer_choice，缺答案選項併入唯一一次修正，仍缺則註記不拒絕；check_segment 新增 question_terms；_strip_ids 也清除圓括號內的 id。設計見 v0.3.1。
- 測試：Windows 105 passed（原 98＋新增 7，本輪實跑）。Docker test 目標未跑。
- 實機（同 8 題重跑一次，vLLM 與索引同第五十六筆，輸出在 data/evaluation/new-exams/out-v2/）：
  - 8 題都寫了「答案：X」，answer_choice 皆與官方答案一致；沒有觸發修正（只靠 prompt）。耗時 7.0–17.2 秒。
  - ⚠ 共 11 句，其中 5 句只因題目用詞並已註明。第 5 題的 5 句中 3 句是模型把 id 寫在圓括號內造成；修正 _strip_ids 後用同一份輸出離線重算為 2 句（都是題目用詞）。依此推算目前為 8 句、7 句已註明題目用詞，但這是離線重算，未重跑模型。
  - 引用來源與第一次不同（例如第 1、6 題改為教材＋維基），顯示同題重跑結果會變動。
- 限制：8 題、各一次；選項一致不代表理由正確；Chunking 掛到心理學條目的問題未處理，仍在。
- 結束階段：審查與交付（待提交與開 PR，使用者已授權）；pgvector 進入設計與測試規劃。


### 2026-11-17 第五十八筆（版本：分支 feat/pgvector，基於 chore/more-exams f6f61a5，未提交；pgvector 準備）

- 交付：第五十五至五十七筆與答案選項修正提交為 f6f61a5，開 [PR #12](https://github.com/Cheryl33990/ipas-learning-hub/pull/12)，PR CI（run 44043609321）pass；未合併，合併前需使用者同意。
- 下載（使用者同意）：映像 `pgvector/pgvector:0.8.6-pg17`，digest `sha256:cf134a767f474095eeba57e0117be8e568e011a63f33fbf252f14c9b760f8e6f`，解壓後 158 MB（未選 5 天前發布的 0.8.7）；Python 套件 psycopg 3.3.9（含 psycopg-binary、tzdata），以 `uv add --optional pg` 加入 pyproject 的選用相依 `pg` 並更新 uv.lock。sentence-transformers 仍在。
- 本機 5432、5433 埠目前無服務；本機另有其他專案的 postgres:17.10 映像，未啟動、未使用。
- 細部設計已提給使用者，待確認後實作。
- 結束階段：設計與測試規劃（pgvector）。


### 2026-11-17 第五十九筆（版本：分支 feat/pgvector，f6f61a5 加未提交變更；三種檢索方法端到端比較）

- 使用者討論與決定：使用者過去用全文檢索的經驗是「找到關鍵字，但不一定回答到問題」，希望用向量檢索處理語意相近、用詞不同的情況。AI 說明關鍵字與向量各自的長處、為何 BM25 計算留在程式內、為何先建檔案索引再載入資料庫後，使用者同意三點：(1) 用 Postgres 時預設混合檢索，重現步驟包含下載 bge-m3（本機快取實際 4.3 GB，更正先前「約 2 GB」）；(2) 檔案索引為版本來源，另提供一次做完的 `index --to-pg`；(3) 先做三種方法比較再實作。這取代第五十三筆使用者所選的「預設 BM25、不需下載模型」。
- 比較做法：14 題（第五十六筆的新題 8 題＋第四十五、四十六筆的舊題 6 題）×（bm25、vector、hybrid），k=5，共 42 次完整回答。同一份含向量索引 a0ff519f…、同一個 vLLM（Qwen3-VL-8B-FP8）、`--web none`（關閉維基，只看教材檢索的差別），各跑一次。程式在同一個程序內載入索引與 bge-m3 一次。輸出在 data/evaluation/method-compare/。
- 結果（答案選項由程式讀「答案：X」後比對官方答案；理由是否正確未判定）：

| 方法 | 選項與官方一致 | 選錯 | 依據不足 | ⚠ 句數 | 檢索耗時中位數 | 模型耗時中位數 |
|---|---|---|---|---|---|---|
| BM25 | 10／14 | 舊 15 | 新 04、舊 7、舊 45 | 9 | 3.9 毫秒 | 5.9 秒 |
| 向量 | 10／14 | 新 08、舊 15 | 舊 7、舊 45 | 13 | 222 毫秒 | 6.6 秒 |
| 混合 | 11／14 | 舊 15 | 新 04、舊 45 | 12 | 211 毫秒 | 6.0 秒 |

- 判讀：
  1. 三者差距只有一題，樣本小、各跑一次，不足以說哪個方法較好；混合沒有比另外兩者差，與使用者的方向一致。
  2. 向量檢索找回了 BM25 找不到的頁：新 04（Chunking，BM25 前五沒有相關頁、向量找到 3-49）與舊 7（混合找到 3-7、3-49）。向量單獨使用時新 08 選錯，混合沒有。
  3. 舊 15 三種方法都選 A（官方 C），舊 45 三種都依據不足：這兩題教材本身沒有足夠內容（先前紀錄已知），開外部搜尋時才會補上。
  4. 混合與向量每題多約 0.2 秒算查詢向量（CPU）；載入索引與 bge-m3 共 5.7 秒（模型檔已在系統快取，冷啟動可能較久）。
- 限制：14 題、各一次、關閉外部搜尋，所以不等於實際使用（實際使用預設開維基）；選項一致不代表理由正確。
- 結論：依使用者決定，pgvector 路徑預設混合檢索；BM25 保留給沒有模型的人。檔案索引的 CLI 預設暫不改（仍為 bm25），避免影響既有用法，於 pgvector 交付時一併詢問。
- 結束階段：pgvector 進入實作。


### 2026-11-17 第六十筆（版本：分支 feat/pgvector，基於 f6f61a5，未提交；PostgreSQL＋pgvector）

- 依使用者確認的設計實作（見[設計 v0.7](design/rag-prototype.md)），先寫測試：
  - 新增 src/ipas_hub/pgstore.py（資料表、資料列互轉、載入、讀回驗證、資料庫向量近鄰）；KnowledgeBase 的向量來源可替換（記憶體或資料庫）並新增 attach_encoder。
  - cli：`--store file|pg`、依儲存決定預設方法（file 為 bm25、pg 為 hybrid）、`pg-load`、`index --to-pg`；pg 未指定 --index 時取最近載入且含向量的索引。
  - knowledge：設定檔的來源可不指定勘誤檔，索引記錄 `errata: not_applied`；新增 config/knowledge-base.no-errata.json。原因：勘誤替換檔含教材原文、不在 repo，他人重現時沒有，原程式會直接無法建索引。
  - compose 新增 `db` 服務（映像以 digest 固定、127.0.0.1:5433、volume pg-data、密碼取 .env 的 PG_PASSWORD）；app 服務加 PG_DSN／PGPASSWORD；Dockerfile 一律安裝 pg 選用相依；CI 加 pgvector service container 與 PG_TEST_DSN，Compose 驗證加 ui、db profile。
  - README 新增「從零重現」一節；brief 更新向量儲存列。
- 本機設定：AI 在 repo 根目錄 .env（不進版控，已確認被忽略）新增隨機產生的 PG_PASSWORD（32 字元，只用於本機 db 容器，未在對話中顯示）。
- 測試（本輪實跑）：Windows 118 passed（含 3 個需資料庫的測試，連本機 db 容器執行）；沒有 PG_TEST_DSN 時這 3 個略過。`docker compose --profile llm --profile ui --profile db config -q` 通過；Docker test 階段（含 pg 選用相依，容器內跑合成測試，資料庫測試略過）本機建置成功。
- 實機：
  - 啟動 db 容器（healthy）；pg-load 兩個新索引：含向量 a0ff519f… 0.44 秒、BM25 版 8e487281… 0.16 秒；重複載入回 already_loaded。
  - 從資料庫讀回並驗證 266 塊 0.07 秒。14 題 × 3 方法的前 5 筆，資料庫與檔案索引完全相同（42／42）；檢索耗時中位數兩者相近（約 0.16 秒，主要是 CPU 算查詢向量）。
  - `serve --store pg`（預設 hybrid、開維基）6 秒就緒，自動選到含向量的索引；新 04 題 6.3 秒回答，選 B 與官方一致，教材 PDF 連結回 200。這題的外部依據是維基「速讀」條目，與 Chunking 的技術意義不符，屬外部搜尋的既有問題，與資料庫無關。
  - 以無勘誤設定檔建索引 db777a29…，兩科都記為 not_applied；README 的 PowerShell 讀密碼與 `search --store pg` 指令照寫可用。
- 未驗證：README 步驟由一個全新環境從頭執行（含 hf download）未做；AnythingLLM 畫面經 `--store pg` 的操作未做（端點 API 已測）；hosted CI 的 service container 與耗時待 PR 實跑。
- 收尾：我啟動的 8101 serve 已停止；db 容器保持執行（供使用者試用）；vLLM、ui 與使用者的 8100 serve 未更動。
- 結束階段：實作完成、待審查（未提交）。


### 2026-11-17 第六十一筆（版本：分支 feat/pgvector，main 96d91cb；預設方法改為混合與交付）

- 使用者指示：先合併 PR #12，再提交 feat/pgvector 並開 PR，預設方法改成混合。
- 合併：PR #12 以 merge commit 合併為 96d91cb（2026-11-17T08:33:19Z）；本機 main 已更新。
- 預設方法（先寫測試）：`--store file` 與 `pg` 都預設 hybrid。為了不讓沒有向量的索引（例如 BM25 版 8e487281…、Docker 預設映像建的索引）直接失敗，未指定 --method 時改用 bm25 並在 stderr 提醒；明確指定 vector／hybrid 仍報錯。pgstore 新增 has_vectors。
- 影響：使用者目前 8100 的 serve 若用 8e487281…（無向量），重啟後會退回 BM25 並提醒；要用混合須改指 a0ff519f…（含向量），或改用 `--store pg`。
- 測試（本輪實跑）：有資料庫時 121 passed；沒有 PG_TEST_DSN 時 117 passed、4 skipped。一個資料庫測試起初失敗，原因是本機資料庫 public schema 已有真實資料表、測試 schema 建表前查到它；改為建表後才判斷（CI 的資料庫是空的，不受影響）。
- 實機（只檢索、不呼叫 LLM）：檔案索引含向量 → hybrid；檔案索引無向量 → bm25 並印提醒；`--store pg` 預設 → hybrid；`--store pg` 指定無向量索引 → bm25 並印提醒。四者第一筆皆為 3-25。
- 結束階段：審查與交付（PR 待使用者同意合併）。
- 交付：提交 3dd706c 並推送 feat/pgvector，開 [PR #13](https://github.com/Cheryl33990/ipas-learning-hub/pull/13)；PR CI（run 44048061078）success。CI 主機上 121 passed（4 個資料庫測試在 service container 實際執行，未略過），容器內 117 passed、4 skipped（容器內沒有資料庫，屬預期）。整個 job 57 秒，PR #9 時為 31 秒，多約 26 秒。本筆補記在提交後寫入，尚未提交。


### 2026-11-17 第六十二筆（版本：main a8b085f；分支 docs/repro-verification 未提交；重現驗證）

- 使用者同意提交與合併並開始驗證：progress 補記提交為 PR #13 的第二個 commit 後合併，合併提交 a8b085f（2026-11-17T08:45:23Z）。補記 commit 推送後、其 PR CI 開始前即合併（只改文件）；合併後 main CI（run 44049450895）success。
- 全新環境重現（照 README「從零重現」逐步執行，AI 操作）：
  - 做法：在暫存目錄以 `gh repo clone` 取得 main a8b085f（沒有 data/、.env），用全新的 uv 環境；沒有勘誤替換檔，模擬他人重現。偏離 README 兩處：資料庫埠改 5434（避免與使用者 5433 的資料庫衝突）、serve 埠改 8102（使用者 8100 在用）；LLM 共用已在執行的 vLLM，未另起一份。
  - 步驟 1：從官方網址下載兩份初級學習指引，SHA-256 與 config/knowledge-base.json 完全相同（科目 1 5,237,777 bytes、科目 2 5,041,118 bytes）。先前只比對過大小，這次才實際比對雜湊。
  - 步驟 3：`uv sync --extra pg --extra embeddings` 6 秒（套件已在 uv 快取）；`hf download BAAI/bge-m3` 31 秒。
  - 步驟 5：db 容器啟動；`index --config config/knowledge-base.no-errata.json --embedding-model BAAI/bge-m3 --to-pg` 95 秒，產生並載入 1a470628…（含向量）。與使用者的勘誤版索引 a0ff519f… 比對：266 塊 id 相同、PDF 頁相同，只有 12 塊文字不同，全在勘誤頁（科目 1 的 3-25、3-26、3-27、3-30、3-31，科目 2 的 3-32）。
  - 步驟 6：`serve --store pg` 7 秒就緒；README 的 `ask --store pg --format text` 12 秒回答勘誤探針（無勘誤，依更正前文字，屬預期）；經端點問新 04、舊 28 題，分別選 B、C，與官方一致，舊 28 題帶 3 個教材連結；`/files/subject1.pdf` 回 200。
  - 證據（執行紀錄與無勘誤索引）複製到 data/evaluation/repro-2026-11-17/；副本、其資料庫容器與 volume 已刪除。
- 發現的問題與修正（未提交）：
  1. README 的 `hf download BAAI/bge-m3` 會下載整個 repo（4.6 GB），其中 ONNX 版本（onnx/model.onnx_data，2.27 GB）與圖片本專案用不到。改為加 `--exclude "onnx/*" --exclude "imgs/*" --exclude "*.jpg"`，依 Hugging Face 檔案清單計算約 2.3 GB；磁碟需求改為約 4 GB。第五十九筆所記「4.3 GB」是使用者原本快取的大小（含兩份相同權重），不是新使用者需要的下載量。
  2. README 補一行：5433 被占用時設 PG_PORT 並同步改 PG_DSN 的 port。
- 對使用者環境的影響：這次照 README 執行時，`hf download` 在使用者的 Hugging Face 快取新增了 bge-m3 的 ONNX 版本與圖片等檔案（約 2.3 GB，快取由 4.3 GB 變 6.4 GB），事先未徵求同意；模型版本未變（snapshot 5617a9f…，與索引記錄相同）。這些檔案本專案用不到，刪除與否待使用者決定。
- 未驗證：AnythingLLM 畫面經 `--store pg` 的操作；README 修正後的 `--exclude` 指令未在無快取的環境實際下載（只用 dry-run 與檔案清單核對）。
- 結束階段：重現驗證完成；README 修正待提交。


### 2026-11-17 第六十三筆（版本：分支 docs/repro-verification，main a8b085f 加未提交變更；刪除多餘模型檔、說明頁與排版）

- 使用者試用：`serve --store pg` 經 AnythingLLM 回答一題中級試題（詞性標註），選出 D；但回覆說「教材未涵蓋」。原因：知識庫只有初級兩科，中級三份教材已下載、尚未納入。畫面上逐句回答與 [外部1] 標記全部併成一段。使用者在瀏覽器開 8100/v1 看到「找不到此路徑」，以為服務有問題。
- 使用者決定：刪除多下載的模型檔；修正一起提交、開 PR 並合併；同意資料夾結構調整並把中級教材納入知識庫（先不套用中級勘誤，再整理勘誤後重建）。
- 刪除：bge-m3 快照 5617a9f… 中今天由 `hf download` 新增、本專案用不到的檔案（onnx/、imgs/、long.jpg、colbert_linear.pt、sparse_linear.pt、.gitattributes），共 2.29 GB；刪前確認這些檔案都是今天寫入。快取回到 4.3 GB。
- 刪除後發現的問題：huggingface_hub 2.4.0 會依 `hf download` 記下的檔案清單（trees/5617a9f….json）檢查快照是否完整，缺檔就拒絕離線載入，連帶使 README 的 `--exclude` 做法對新使用者同樣會失敗。修正：knowledge.local_encoder 載入時傳入 ignore_patterns（EMBEDDING_IGNORE：onnx、openvino、圖片、*.pt、.gitattributes），與 README 的 `--exclude` 一致；README 補 `--exclude "*.pt"`。修正後以目前已刪檔的快取實際載入成功（revision 5617a9f…，與索引相同）。
- 排版：`render_text(markdown=True)` 每句與每個 ⚠ 各自成段（段間空一行），依據清單維持清單；CLI 的純文字輸出不變。
- 說明頁：瀏覽器開端點的 `/` 或 `/v1` 時回 200 與一頁簡短說明（這是 API 端點、請從聊天介面使用），不再回 404。
- 測試（本輪實跑）：Windows 120 passed、4 skipped（未設 PG_TEST_DSN）。新增測試：載入時忽略不需下載的檔案、Markdown 分段、說明頁。
- 未驗證：新的分段排版在 AnythingLLM 畫面的效果（需重啟 serve 後由使用者檢視）；`--exclude` 加上 ignore_patterns 在完全沒有快取的環境實際下載後載入（只以已刪檔的本機快取驗證）。
- 結束階段：審查與交付（使用者已同意提交、開 PR 並合併）；接著進行資料夾調整與中級教材納入。


### 2026-11-17 第六十四筆（版本：分支 chore/data-layout-intermediate，main 127f204 加未提交變更；資料夾精簡與中級教材納入）

- 交付：第六十三筆的修正提交為 9bdf371，開 [PR #14](https://github.com/Cheryl33990/ipas-learning-hub/pull/14)，PR CI pass，以 merge commit 合併為 127f204（2026-11-17T09:13:34Z）。
- 資料夾（使用者同意）：data/raw 改為 beginner／intermediate 下各分 guides、errata、exams，檔名用官方原名。先前被改過名的 4 份（初級兩份教材、初級勘誤表、115 年第三次第一科試題）比對官方檔大小一致後改回原名（兩份教材另有雜湊比對）。22 個檔案只移動不刪除；舊的空資料夾移除；data/raw/manifest.json 記 21 份官方檔的網址、大小、SHA-256，取代舊的下載清單。勘誤替換檔移到 data/index/errata/（beginner-subject1.json、beginner-subject2.json）。
- 程式與文件：config 兩份改新路徑並加入中級三科；explore2.py、explain.py 改為明確的檔案路徑（原本假設資料夾只有一份 PDF）；docs/internal/project/explanations/115-3-subject1.json 的科目 2 路徑；README 的下載步驟改為從設定檔讀官方檔名組網址（以 HEAD 確認五個網址皆 200），其餘舊路徑一併更新。`explain` 以新路徑重新產生解析，內容與原本相同。
- 頁首規則可設定（先寫測試）：設定檔的教材可加 running_head（正規表示式）。中級三科的頁首是「圖示字元＋第幾章＋章名」，原本會出現在每頁開頭、讓同章各頁都因章名被關鍵字命中；設定後移除。未設定的教材沿用原規則。設定檔以 `\uf07d` 跳脫表示圖示字元（工具曾把跳脫寫成實際字元，已改正並檢查 src、tests、config、docs 皆無實際圖示字元）。
- 中級勘誤（使用者同意由 AI 整理）：依官方勘誤表 1150410 整理 24 筆替換字串，存 data/index/errata/intermediate-subject1.json（19 筆）、intermediate-subject3.json（5 筆），每筆確認只命中指定頁。無法套用：三科「職能基準」頁（無頁尾頁碼、不進知識庫）、科目 1 的 3-80 標題（PDF 擷取不到）。官方更正文字的兩處錯字（「這這在許多行業」「事項：：」）未套用，於替換檔註明。中級科目 2 因此沒有可套用的勘誤，索引記 not_applied。替換字串是 AI 整理，未經人工逐條核對。
- 新索引 ce5090f4…（五科、含勘誤與 bge-m3 向量，建置 5.6 分鐘）：1,389 塊（初級 266、中級 1,123）；初級 266 塊與 a0ff519f… 的 id、文字、PDF 頁完全相同；中級片段開頭已無章名頁首；勘誤套用頁如上。已載入本機資料庫（1.7 秒），成為「最近載入且含向量」的索引。
- 測試（本輪實跑）：Windows 125 passed（連本機資料庫）。
- 中級題目實跑（固定亂數，三科各 2 題，共 6 題；`--store pg` 預設混合、開維基；輸出在 data/evaluation/intermediate-trial/）：5 題引用了中級教材（2 題只用教材、3 題教材＋維基），1 題依據不足；4 題選出官方答案、1 題選錯（第一科第 19 題選 C，官方 B）。耗時 8.4–12.7 秒。限制：6 題都剛好抽自 114 年第二梯次；各跑一次；理由正確性未判定。
- 對使用者環境：8100 的 serve 需重啟才會改用新索引（`--store pg` 未指定 --index 時取最近載入且含向量的索引，即 ce5090f4…）。
- 結束階段：實作完成、待使用者審查與同意提交。

### 2026-11-17 第六十五筆（接手 AI review：資料夾與中級教材）

- 起始階段：審查與交付；使用者詢問這批變更能否提交、開 PR、合併。檢查基底 127f204 加工作樹 13 檔 diff，非獨立真人批准。
- 修正 README：Windows PowerShell 讀中文 JSON 補 `-Encoding UTF8`，避免解碼錯誤；原兩科／兩份替換檔的操作說明更新為五科／四份替換檔。
- 本輪實跑（本機 .venv、受審工作樹）：`python -m pytest -q`：121 passed、4 skipped（未設 PG_TEST_DSN），另有 pytest cache 寫入警告。不視為本輪資料庫測試通過。
- 真實教材回歸：五份 PDF 的 SHA-256 與設定一致；依目前頁首、勘誤與切塊規則重算，比對頁碼、文字與 PDF 頁，1,389 片段均與 ce5090f4… 一致。各科片段數 143／123／376／339／408；替換數 6／1／19／0／5，每筆各只命中一頁。初級 266 個完整片段物件與 a0ff519f… 完全一致。未下載或重算向量、未寫資料庫。
- `python -m ipas_hub.explain` 通過 50 題檢查，生成 Markdown 與版控無內容差異；`git diff --check` 通過。檢視程式、設定、測試與文件 diff，未混入 data 原文或模型。
- 限制：本輪未重新呼叫 LLM、未驗證 8100／AnythingLLM 畫面、未人工複核勘誤語意；既有 6 題試跑只作歷史探索證據。gh auth status 回報本機登入無效，本輪未操作遠端。
- 結束階段／前進判斷：可提交並開 PR；新 PR 的 CI（含資料庫與容器）通過後，再依負責人決定合併。PR #14 的 CI 不當成本批結果。尚未提交、開 PR、合併、部署或驗收。回復方式為回復本批程式與設定並還原本機 PDF 路徑；舊索引仍保留，需相容路徑才能開啟教材。

### 2026-11-17 第六十六筆（提交、PR 與合併）

- 使用者明確要求「請幫我提交、開PR、合併」。起始為審查與交付，沿用前筆驗證及 AI review，程式未再修改。
- 提交 e9bdd9e4ffd6069af5ff87a06f3b9bf693af3347：13 檔、+162／−40。推送 chore/data-layout-intermediate，建立 Draft PR #15；重新產生的 Markdown 無內容差異，未納入提交。
- 本批 [CI run 44057346093](https://github.com/Cheryl33990/ipas-learning-hub/actions/runs/44057346093) success：125 passed（含 PostgreSQL／pgvector），Docker 121 passed、4 skipped（容器無測試資料庫）；Compose、原始資料未追蹤及 runtime 啟動檢查均通過。
- CI 通過後轉 ready，依使用者授權以 merge commit 合併；預期 head SHA 鎖定 e9bdd9e，GitHub 確認 merged，合併版本 c4bd89df3fb6ae341f1a0f18ca0b159c5510cdf7（2026-11-17 17:39 台北時間）。本機 main 已同步；PR 說明已更新 CI 與合併證據。
- 環境：沙箱內 .git 為唯讀，透過核准的提權命令完成 commit／push／fetch／快轉；Git 遠端與 GitHub connector 正常，前筆 gh auth status 不代表這兩條路徑不可用。
- 結束階段：本輪提交、PR、合併完成。未重啟 8100，未部署或進行新一輪品質驗收；下一步仍為重啟 serve 後試用中級題目及排版。本筆為合併後本機補記，尚未提交；雲端交付結果已寫入 PR #15。

### 2026-11-17 第六十七筆（新手交接與品質／速度證據盤點）

- 起始階段：探索與文件設計。使用者確認已看到資料庫向量；這是資料可檢視的確認，不推定為 RAG 品質或新手安裝驗收。目標為評估專案完整度、提供完全新手及 AI 架設文件、釐清混合搜尋證據。
- 變更前測法：以實際 compose、CLI、pgstore、knowledge 程式核對命令／欄位；比對歷史驗證來源、檢查新文件本機連結與 diff。純文件工作不新增應用測試或重跑 GPU 模型。
- 新文件：`docs/setup.md`（安裝、教材雜湊、無勘誤重現、模型／資料庫、搜尋、UI、每日啟停、DBeaver 與排錯）、`docs/internal/project/ai_setup.md`（操作任務與逐步證據；AGENTS 仍為唯一共同規則）、`docs/evaluation.md`（完整度、歷史數字、宣稱界線與暫定評估方案）。README 加入口並修正首頁「尚無介面／未納入中級」的過時說法。
- 判斷：目前具備自用／展示原型流程與 CI，不能宣稱新手獨立安裝、五科混合搜尋品質優勢或多人產品已驗收。歷史 14 題單次比較為混合 11／14、BM25 與向量各 10／14，均為舊初級索引、web none；差一題不證明穩定優勢。未把舊 211 ms 檢索中位數當現行五科完整回答速度。
- 限制：新手手冊中以 helper 容器下載生成模型到新 volume 為候選命令，未在乾淨環境執行；既有重現共用了 vLLM，不能冒充從零端到端。安裝工具／Hugging Face CLI／AnythingLLM 連線欄位參考官方文件，查閱日期 2026-11-17。新評估資料尚未選題或人工標註，方案未提升為已確認 AC。
- 本輪實際檢查：README 與三份新文件的相對連結均存在、程式碼圍欄成對；`git diff --check` 通過，`python -m ipas_hub.cli evaluate --help` 與評估文件參數一致。未跑新下載、索引、資料庫寫入、LLM 或新手畫面操作。
- 收尾：文件審查中，未提交、開 PR 或合併。下一步由新使用者照手冊實測，優先驗證從零模型準備與 UI 來回；品質工作先確認現行五科保留測試集與人工判準，再公平比較 BM25／向量／混合。保留前筆合併補記，之後隨同一批文件提交，無需單開補記 PR。

### 2026-11-17 第六十八筆（產品方向：通用教材與知識補強）

- 起始／結束階段：定義。使用者確認希望教材可自行擴充且不限 iPAS、教材不足時以模型知識或 web search 補強，並成為可供參考且有優秀產品呈現的完整 side project。方向主來源更新至 brief；形式、預設政策與驗收尚未確認。
- 現況核對：資料庫欄位與來源設定已有通用基礎，但 guide.parse_page 依章節頁碼辨識，無這種頁碼的頁面會略過，不能宣稱一般 PDF 已可直接使用。rag.answer 在完全沒有 evidence 時直接回報不足；現有 supported 輸出要求引用，模型知識補充需新契約與測試，不能只改文案。
- 候選順序：一般文字 PDF 匯入與 PDF 頁引用 → 三類來源的回答與不足補強 → 乾淨環境／AI 架設與非 iPAS 示範 → 混合搜尋及端到端品質證據 → 專案展示與產品整理。OCR、其他文件格式、外搜供應者與多人管理仍待定，不一次擴充。
- 本輪只修 brief／progress；依已讀程式核對限制，未改程式、測試、檢索排序、索引或歷史結果，未提交發布。完成條件為保存使用者方向、未知與候選下一步；不把方向確認視為重大架構或新 AC 已批准。

### 2026-11-17 第六十九筆（通用文件與隔離的第一批規劃）

- 使用者補充：不限教材，也包含內部文件與法條等文字型 PDF；測試需要分割，避免混在一起；同意上一輪順序並詢問下一步。起始定義、結束設計待展開，方向記 brief。
- 查核：pgstore.read_index／nearest 依 index_id 篩選，並非所有已存索引都一起搜；但未指定 index 時會選全域最近符合條件索引，新測試索引可能改變預設選擇。資料庫單元測試已有 UUID schema 隔離，但真實文件評估仍需獨立資料邊界與固定 index_id。
- 第一批候選測法：一般 PDF 無 iPAS 章節頁碼仍可引用；A／B 庫相似文字互不召回；新增 B 不影響已選 A；未知庫回報錯誤；既有 iPAS 解析結果保持；評估答案不進文件語料。庫名／索引版本關係與舊 CLI 相容策略待設計，未直接改 schema。
- 只更新 brief／progress 並檢查 diff；未搬文件、建向量、下載法規或執行外搜。掃描 PDF、複雜圖表、法條更新、跨組織權限不是本輪已交付能力。下一步先完成通用匯入與隔離設計，再按已確認邊界實作。

### 2026-11-17 第七十筆（勞基法官方 PDF、一般文件與知識庫隔離）

- 使用者指定官方 URL 並明確要求接續加入勞基法。開始階段為設計與測試規劃，先寫 design/document_knowledge_bases.md 再改程式；新工作分支 feat/document-knowledge-bases，基底 main c4bd89d，保留先前未提交文件。
- 官方來源：LawAll.aspx?PCode=N0030001；頁面實際 PDF 入口為 FilesType.aspx?DataId=N0030001&md=m。下載原檔 302,061 bytes、19 頁，頁面與 PDF 皆標示民國113年07月31日修正；SHA-256 153819d3816fa033cfe2dadf2b4d246a512ce74976fc0ee23aa8223d75a67b9d。原文與取得 manifest 僅在 data/raw/labor-law；設定 config/knowledge-base.labor-law.json 只記來源、版本與識別，不收原文。
- 實作：guide 的 parser=pdf 收一般非空文字頁、預設仍為 ipas；來源保存 parser／URL／取得日。knowledge_base 寫入 manifest，歷史缺欄位索引解讀為 ipas，不改原索引。CLI --kb 限定資料庫庫名或核對 file／明確 index；多庫省略範圍拒絕；混合方法仍優先選同庫含向量版本。沿用現有 JSON manifest 無新資料表。一般來源顯示文件標記、版本與 PDF 頁；內部 source_type 沿用既有 textbook 契約，不改生成 JSON。
- 本輪實跑：132 passed（本機 pg，含 7 個資料庫測試、CLI 分庫與相似文字向量隔離），0 skipped。最初 pytest 預設暫存目錄權限造成 14 setup errors；第一次改 basetemp 漏建父目錄仍失敗；補建 data/test-tmp 並使用新 UUID 目錄後發現 2 個 FakeKB 缺 knowledge_base，更新測試替身後通過；再新增 CLI 實際路由測試，最後 132 項全通過。未將中途失敗寫成通過。
- 真實索引：6f1226f8141db00bb31356bbb69991263284768b0be4ca0f2a1564f5d27abadb；bge-m3、51 塊、1,024 維，CPU 建置約 21–25 秒（只作本機觀察，不當服務速度指標）。已載入 pg；索引 code_sha256 與目前所有正式程式檔一致。四題開發管線題（工時／出勤紀錄／特休／服務證明書）Top-5 都含預期 PDF 頁7／8／10／5，回傳僅屬 labor-law。沒有建立或採用保留品質測試集，不能宣稱4/4為泛化準確率。
- iPAS 回歸：指定 ce5090f4… 資料庫／檔案對「詞性標註」BM25 結果一致，既有索引保留。新增 law 後未選庫呼叫會明確拒絕，不用全域最新。原8100、vLLM、UI未重啟或改設定。
- LLM／HTTP：沿用已運作的 qwen3-vl-8b-fp8、--web none，工時1題 supported、引用PDF第7頁、字詞警告0；法律正確性未人工驗收。臨時測試 HTTP 回答含文件標記與 #page 連結，PDF HTTP 內容與原始檔相同；測試伺服器已停止，未佔用8100或8101。AnythingLLM畫面／工作區設定未操作，labor_law_setup.md 提供8101獨立端點與工作區設定指引。
- 證據：data/evaluation/labor-law/{verify_pipeline.py,pipeline_cases.json,pipeline_report.json,answer.json}；測試題／答案不進索引或版控。新文件連結與 code fences 已檢查、git diff --check 通過。未跑本批 hosted CI 或 Docker build；本機測試不冒充它們。
- AI review：查實際程式 diff、既有相容、無原文版控、選庫限制與證據。限制為400字／步長300的頁內切塊可能斷開跨頁條文，尚無條號metadata／OCR／法規自動更新；邏輯庫隔離不等於多人權限隔離。結束為可審查與試用，未提交／PR／合併。下一步使用者依案例建立獨立工作區試用，並針對條文切塊及引用品質提出下一批改善；原 iPAS serve 下次重啟要加 --kb ipas。

### 2026-11-17 第七十一筆（直接啟動與AnythingLLM工作區接線）

- 使用者要求直接執行並提供AnythingLLM可點選測試連結。起始為操作驗證；確認3001與vLLM存活，但8100／8101原本都沒有服務。先啟動8101單庫供接線，後因目前AnythingLLM架構修訂方案。
- 讀目前容器endpoints/workspaces.js、models/workspace.js與chat.js：workspace可更新chatProvider／chatModel，Generic OpenAI base URL為全域。前筆指引「每工作區不同URL」在此版本不可用；沒有默默改全域讓iPAS換庫。補設計document_knowledge_bases.md、設定config/rag-routes.json與CLI serve --routes；server以請求model選明列callback、缺／未知model拒絕，檔案連結依模型加前綴。嵌入模型版本相同的庫共用encoder，版本／維度不同拒絕共享。
- 共用8100已啟動（本輪exec session 47229），model rag→ipas／ce5090f4…／web wikipedia，model labor-law→labor-law／6f1226f8…／web none；未修改舊索引，索引的code_sha仍是建索引時版本。本輪先前8101程序PID82668核對命令後停止，避免重複載入；vLLM／ui／db沿用保持運作。
- 實際工作區：沿用使用者已建立的「勞基法」（id2、slug d4b98ca9-b52c-45ef-8b48-fad9c0991f6a），經本機API設chatProvider=generic-openai、chatModel=labor-law、chatMode=chat。原rag工作區(id1)的provider／model／mode／prompt前後一致，未變全域設定或上傳文件。設定前備份僅存data/evaluation/labor-law/workspace_before.json，不建立新的API key。
- 驗證：138 passed（含本機pg；串流／非串流模型隔離、未知模型400、同名PDF隔離、路由設定驗證與外搜政策）。經AnythingLLM實際stream-chat兩題，出勤紀錄回答五年、引用PDF8頁；data/runs確認labor-law與web none。工時題引用PDF7頁但變形工時補充概括過度，未被字詞警告抓出，保留失敗內容，非法律品質驗收。檢索與回答範圍無iPAS混入。
- 本機勞基法工作區頁面回傳 HTTP 200，共用 `/v1/models` 列出 rag 與 labor-law，法規 PDF 回傳位元組完全相同，iPAS PDF 也可讀。瀏覽器無法連線，未目視確認。已核對工作區 API 往返與 PDF 端點。
- 證據：data/evaluation/labor-law/{enable_workspace.py,check_enabled.py,workspace_enabled.json,workspace_verified.json,workspace_chat.sse,workspace_records_chat.sse}；正式操作文件labor_law_setup.md已修正。結束為使用者可點連結試用，本機服務保持執行；未提交／PR／合併或對外發布。後續以條文完整切塊與語意支持檢查處理實測內容缺陷，不因路由啟用而宣稱答案正確。

### 2026-11-17 第七十二筆（使用者試用確認與向量設定說明）

- 使用者回報勞基法工作區能回答自己的問題，問機器學習不提供回應並表示OK；記為當次使用者試用確認，不宣稱所有越界題均拒答或法律品質已驗收。
- 使用者截圖詢問向量計數0是否使用pgvector。核對compose：AnythingLLM內建VECTOR_DB=lancedb，文件未上傳到該工作區；Generic OpenAI呼叫自建8100，依model選庫，再由程式執行BM25＋pgvector向量檢索。工作區內建向量設定不控制自建RAG。
- 本輪唯讀SQL：ipas當前索引ce5090f4…有1,389個片段與1,389個向量；labor-law的6f1226f8…有51個片段與51個向量，皆1,024維。CLI預設k=5；兩種排名各取前20、RRF常數60。UI的4段／0.25門檻不是這些參數。
- 起始與結束階段：操作說明／試用證據補記。未改UI、檢索、模型、資料或服務；未提交發布。後續若要在畫面顯示實際索引狀態與調整自建RAG參數，需另設本專案狀態介面，不能以修改AnythingLLM向量設定冒充完成。

### 2026-11-17 第七十三筆（本批提交與合併授權、交付前收尾）

- 使用者明確表示本次進展可提交、開PR與merge；起始為審查與交付。範圍包括第六十七至七十二筆的文件、一般PDF與分庫功能、勞基法設定及工作區路由；一併納入第六十六筆既有合併補記，不另開文件PR。
- 受審分支feat/document-knowledge-bases、基底c4bd89d。重新閱讀實際程式／測試diff及新設定／文件，AI review結論可送審，無新阻擋問題；非獨立真人批准。頁內切塊與工時補充語意缺陷沿用，不把使用者此次試用確認提升為全面法律／品質驗收。
- 本輪實跑：`.venv/Scripts/python.exe -m pytest -q -p no:cacheprovider --basetemp=<data/test-tmp/新UUID>`，設定本機PG_TEST_DSN，138 passed、0 skipped（3.55秒）。正式程式未因交付再修改；原始資料不進Git，git diff --check通過，CI將另檢查pg、Compose、容器與runtime。
- 交付程序：本筆隨功能一起commit／push，建立同一Draft PR，確認受審head CI成功後轉ready，以既有merge commit慣例合併；使用者已授權。最終commit、PR、CI run與merge SHA直接寫入GitHub該PR及本輪回覆，避免為合併後補記反覆開PR。
- 限制與回復：新手從零生成模型下載仍未完整實測、hosted CI不跑真實PDF或LLM、已知變形工時補充概括過度。若回復程式到舊版，要固定原iPAS index_id，舊版不理解新分庫路由；目前本機索引／PDF／工作區設定與服務保持，合併不自動重啟或公開上線。
