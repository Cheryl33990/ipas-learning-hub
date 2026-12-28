<!--
title: 進度與接手
status: draft
updated: 2026-12-02
-->

# 進度與接手

本檔只記**目前狀態與下一步**。2026-11-16～11-27 的逐筆工作紀錄（第一～七十三筆與 Phase 1.5～2 各段）已自 main 移除，完整保留在 [commit `3ffbe99` 的 progress.md](https://github.com/Cheryl33990/ipas-learning-hub/blob/3ffbe99/docs/internal/project/progress.md)，另有 tag `archive/dev-history-2026-11`（已推送到 GitHub）。

## 目前狀態（2026-12-02）

- `main` = `66c3579`，PR #1～#63 均已合併。功能範圍見 [根 README](../../../README.zh-TW.md)，目標與範圍見 [brief](brief.md)。
- 進行中：依賴安全警報處理（見文末，2026-12-28）。
- 評估主數字：631 題（2026-12-02）；248／243 題為歷史結果。
- 已交付：本機 RAG 管線（解析、勘誤、版本化索引、BM25＋向量＋RRF、引用核對與修正、逐句支持度檢查、維基補充、知識庫路由）、OpenAI 相容 `/v1`、`/api/kb`、`/api/chat` 串流、pgvector 儲存、Vite＋React 工作台（文件、PDF／片段、檢索除錯、聊天、評估儀表板、共用 Design System）、CI（Python、前端、Playwright Chromium＋Firefox、容器）。
- 最近一次完整測試（PR #54，2026-11-27）：pytest 235 passed／8 skipped；Vitest 53 passed；Playwright 150 passed。

## 實際位置

| 項目 | 位置 |
|---|---|
| Python 管線與 API | `src/ipas_hub/`；測試 `tests/`（`uv run pytest`） |
| 網頁工作台 | `web/src/`；e2e `web/e2e/`；API 型別由 `web/openapi.json` 產生 |
| iPAS 範例與評估摘要 | `examples/ipas/`（評估檔用途見 [examples/ipas/README](../../../examples/ipas/README.md#評估資料-eval)） |
| 公開文件 | `docs/`（入口 [docs/README](../../README.md)） |
| 決策 | [ADR-001 FastAPI 與 Vite＋React](decisions/ADR-001-fastapi-and-vite-react.md) |
| 原始教材、索引、執行紀錄、含原文的審查稿 | `data/`（不進版控） |
| 協作流程與範本 | 範本 repo `problem-def-template` `4c73a73` |

## 未完成與待決定

| 項目 | 狀態 | 下一步／負責人 |
|---|---|---|
| 評估研究頁「每區塊一句結論」 | 未做，結論文字需作者確認 | 作者提供或確認文字 |
| 後端提供已建置前端、Docker 打包前端 | 未做，範圍待確認 | 作者決定是否列入下一階段 |
| 未自動測試的 UI 行為 | 跟隨系統主題、剪貼簿、檢索與文件 API 錯誤狀態；真實索引、Safari、實機、螢幕閱讀器未測 | 視需要補測 |
| 評估數字在 README、interview、evaluation 重複 | 本輪 README 已只留主數字；evaluation 為主來源 | 之後改數字時只改 evaluation，再同步 README |
| 教材再散布授權 | PDF 內無授權條款，僅散布網址與雜湊；未詢問主辦單位 | 作者決定是否詢問 |
| 本機與遠端已合併分支、`docs/assets/demo.gif` | 2026-11-27 已處理：GIF 由 4.6MB 壓到 0.89MB（原尺寸、128 色共用色盤、影格與時間不變）；已合併分支已刪除，未合併的 `docs/progress-next` 保留 | — |

## 面試導向整理（2026-11-27，PR 55 已合併）

- 使用者指示：以面試官角度審查，並開分支整理開發留存。
- 移除：`docs/internal/project/` 的 design、validation、discovery、explanations，以及 `web/prototypes/`。公開文件中指向它們的連結改為 `3ffbe99` 的 permalink；THIRD_PARTY_NOTICES 註明解析檔位置。
- 精簡：本檔與 [brief](brief.md) 只留現況；README 中英文的「為什麼」與評估段改成單一主數字，限制改條列；[interview](../../design-decisions.md)（現名 design-decisions.md） 改為作者口吻的設計取捨，移除 AI 自評段落。
- 保留：`examples/ipas/eval/` 全部 JSON（儀表板與程式讀取；歷史檔在 examples README 標示）、ADR-001、勞基法案例、ai_setup。
- 驗證：見本輪 commit 說明（pytest、前端 lint／typecheck／test、Markdown 連結檢查）。
- 結果：以 [PR 55](https://github.com/Cheryl33990/ipas-learning-hub/pull/55) 合併；archive tag 已推送到遠端。

## 履歷素材（2026-12-02）

> 已被下方 631 題段落取代：`web-evaluation-248.png` 已刪除，README 改用 `web-evaluation-631.png`，數字改為 631 題版本。以下保留當時紀錄。

- 階段：展示素材準備。目標：補拍 248 題評估總覽供 104 履歷使用。
- 最小產出：已擷取 web/dist 的評估總覽至 docs/assets/web-evaluation-248.png，並確認畫面包含 248 題、三種答題正確率和信賴區間。
- 限制：使用既有前端建置與歷史評估資料，未重跑實驗。下一步：由作者選用於履歷。
- 104 上傳版：docs/assets/ipas-evaluation-104.png，已驗證為 704 × 396。
- 依使用者回饋調整 104 上傳版：完整原圖等比例縮放，左右補邊，保留頂部導覽列；尺寸仍為 704 × 396。
- README「What it looks like」補上評估總覽截圖（docs/assets/web-evaluation-248.png，1440 寬原圖），註明讀取 examples/ipas/eval/ 的真實 248 題結果；原兩張合成資料截圖的說明改為「These two screenshots」。README.zh-TW.md 同步加入同一張圖與說明（「下方兩張截圖」）。數字已與 README 評估表（82.3%／87.9%／+5.65 pp）核對一致。
- 合併：PR 57（https://github.com/Cheryl33990/ipas-learning-hub/pull/57）於 2026-12-02 以 merge commit 44e21ee 併入 main；必要檢查 test-and-container 通過後才合併，未使用 admin 繞過。來源分支 chore/compress-demo-gif 已刪除（遠端與本機）。未部署；README 顯示效果待作者在 GitHub 上目視確認。

## 本輪：擴充保留題評估至 631 題（2026-12-02，分支 `eval/heldout-631`）

- 起因：作者詢問 248 題的來源。盤點後發現文件對開發用題的描述不準確，且原保留題有漏剔。
- 盤點方法：本機 14 份公告試題（各 50 題，共 700 題）逐題取題幹片段，比對 `data/` 下所有開發紀錄（排除原始資料、索引、模型與正式評估後的檢討檔），再以檔案修改時間對照正式評估開始時間 2026-11-18 12:10。腳本放在 session scratchpad，未進版控。題目引用教材原文造成的命中已人工排除。只找得到有留下檔案的使用；未存檔的對話查詢無法偵測。
- 盤點結果：
  - 開發用 62 題：115 年第三次初級科目 1 整卷（逐題解析、8 題開發集、端到端測試），另 12 題零星試跑（114-4 初級 s1 #11、s2 #2 #24；115-1 初級 s1 #15、s2 #13；115-3 初級 s2 #14；114-2 中級 s1 #4 #19、s2 #26 #30、s3 #28 #44）。
  - 原 248 題中已剔除 2 題（b115-2-s1 #22、b115-2-s2 #20），但另有 5 題在 11-17 已手動查詢過、未剔除：b115-2-s1 #9 #15 #19 #23、i115-1-s1 #1。
  - 其餘 388 題沒有使用紀錄。[evaluation](../../evaluation.md) 原寫「114 年各梯次開發期間大量使用」不正確，114 年只用過 9 題，待結果出來後一併更正。
- 作者決定（2026-12-02 對話確認）：以 631 題（700 − 115-3 初級 s1 整卷 50 − 其餘卷已用 19 題）為新的保留測試集，用目前版本三種方法全部重跑；**事先承諾不論結果高低都改以 631 題為正式數字**，248／243 題結果保留為歷史紀錄。
- 產出：`examples/ipas/eval/heldout-631.json`（13 卷、路徑與 SHA-256、各卷排除題號）；`load_cases` 載入驗證為 631 題。
- 測法：沿用 `exam_eval`（官方答案自動比對、成對 bootstrap、可續跑），輸出 `data/evaluation/heldout-631-2026-12/`；與 11-18 同一模型 qwen3-vl-8b-fp8、k=5、外搜關閉。索引與 prompt 雜湊以本次 meta.json 為準。
- 執行：vLLM 第一次啟動因 GPU 記憶體被其他程式占用（剩 0.47 GiB）而失敗，作者關閉該程式後重啟成功。1 題試跑（`data/evaluation/heldout-631-trial/`）通過後，2026-12-02 15:00 開始正式執行，1,893 筆全數完成，exit 0。索引 `ce5090f4…`、prompt `b9e2e2a7…` 與 11-18 相同；程式 `5cf95a2`（未修改程式碼，只新增 manifest）。
- 結果（`data/evaluation/heldout-631-2026-12/`，不進版控）：BM25 512／631（81.1%）、向量 531（84.2%）、混合 544（86.2%）。混合對 BM25 改善 50、退步 18，+5.07 個百分點，95% CI +2.54～+7.61；向量對 BM25 +3.01，CI +0.00～+5.86（2,000 次重抽中 55 次 ≤0，區間含 0）。錯誤 13 筆，12 筆為修正後仍引用不存在的 id，1 筆回覆被截斷。初級 338 題：81.4／85.8／87.6%；中級 293 題：80.9／82.3／84.6%。
- 一致性核對：與 11-18 正式結果重疊且題目文字未變的 660 筆，判定相同 652 筆（98.8%）。
- 作者看過結果後同意改用 631 題（2026-12-02 對話）。
- 補查：388 題中有 3 題（b115-1-s1 #27、i114-2-s2 #4、#40）命中開發檔案。逐一檢查 JSON 欄位，命中只出現在教材片段（`chunks/text`、`hits/text` 等），題幹前 60 字不在任何開發檔案中，所以判定為題目引用教材原文，保留在測試集。
- 補充分析（同一 `summarize()`）：只看新加入的 388 題，混合對 BM25 +4.12（95% CI +1.03～+6.96）；初級 338 題 +6.21（+2.66～+9.76）；中級 293 題 +3.75（+0.00～+7.51）。
- 文件與資料變更：
  - 新增 `examples/ipas/eval/heldout-summary-2026-12-02.json`：由本機 summary.json 複製，記來源 SHA-256 與 composition（13 卷，243 題沿用、388 題新加入、69 題開發排除）。
  - [evaluation](../../evaluation.md) 新增 631 題段落（題目盤點、兩項更正、結果、分組區間、限制）；11-18 段落標為歷史，原文不改；「現在能支持哪些說法」與對外描述改用 631 題。
  - 中英 README、[interview](../../design-decisions.md)（現名 design-decisions.md）、architecture、EVIDENCE、[brief](brief.md)、examples README 改用 631 題，並保留 248／243 為歷史。
  - 評估頁：資料集新增 `631` 並設為預設，248／243 標為歷史仍可切換；版控彙總檔名依版本顯示；研究頁先列 631 題，再列歷史結果。
  - 截圖：`docs/assets/web-evaluation-631.png`（1440×900，淺色，Vite＋Playwright 擷取）取代 `web-evaluation-248.png`（已刪除，git 歷史可取回）；`ipas-evaluation-104.png` 依原規格重做（704×396、補邊色與左邊界與舊版相同）。
- 驗證（2026-12-02）：pytest 235 passed／8 skipped（Git Bash 下 pytest 暫存目錄無寫入權限，改 `--basetemp=data/test-tmp/pytest-631`）；Vitest 55 passed（新增 631 題數字與 composition 檢查，以及路由往返）；typecheck、ESLint、Ruff 通過；Playwright 150 passed（Chromium＋Firefox）；改動的 9 份 Markdown 相對連結與錨點 0 失效；`git diff --check` 通過。Vitest 在 Git Bash 下會因路徑大小寫載入兩份模組而全數失敗，PowerShell 正常，與本次改動無關。
- 提交：作者同意後 commit `cb06c24`，push 並開 [PR 59](https://github.com/Cheryl33990/ipas-learning-hub/pull/59)。未合併、未部署。
- 合併：PR 59 於 2026-12-02 依作者指示以 merge commit `6313603` 併入 main。合併前 CI 的 e2e、test-and-container、web 三項都通過，PR 狀態為 CLEAN，沒有使用 admin 繞過。來源分支 `eval/heldout-631` 的遠端與本機都已刪除。透過 GitHub API 確認 main 的 README 指向 `web-evaluation-631.png`，且該檔存在。未部署。
- 104 履歷圖移出版控（2026-12-02 作者指示：repo 不應放 104 用的圖）：`docs/assets/ipas-evaluation-104.png` 從版控刪除，檔案改放本機 `data/resume/ipas-evaluation-104.png`（`data/` 不進版控）。README 與公開文件都沒有引用這張圖。舊版本仍留在 git 歷史（`24b83c2`、`cb06c24`），要徹底清除需要改寫歷史並 force push，目前沒有做。
- 下一步：作者在 GitHub 目視確認 README 截圖，並用 `data/resume/ipas-evaluation-104.png` 更新 104 履歷，數字改成 631 題版本。

## 文件一致性修正（2026-12-02，PR 61 已合併）

- 起因：作者要求以 side project 角度審查整體專案並找出矛盾。
- 修正：
  - progress 的「目前狀態」改成 main `a12d28a`、PR #1～#60，舊「本輪」段標示 PR 55 已合併，「履歷素材」段標示已被 631 題取代。
  - interview 一頁總覽的缺口改為限定在檢索層 30 題凍結集，和 631 題主數字區分開來。
  - README 中英文的「後端提供前端、Docker 打包前端」從「後續階段」改成「未做、範圍未決定」，和 brief 一致。
  - internal README 與 progress 的 archive tag 改成「已推送到 GitHub」。
  - brief、progress、interview 的 `updated` 改為 2026-12-02。
  - README 中英文評估段補上一句：混合的提升主要來自減少拒答（98 → 60），答錯則從 14 增加到 22，數字取自 [evaluation](../../evaluation.md) 的 631 題結果表。
- 未改：evaluation 11-18 歷史段的「114 年大量使用」，段首已有更正註記，依規則不改寫原文。
- 驗證（只改文件，沒有改程式）：改動的 6 份 Markdown 相對連結 0 失效；`git diff --check` 通過；沒有測試讀取這些文件的內容。審查時另跑 pytest：235 passed／8 skipped。
- 提交：作者同意後 commit `1020424`，push 並開 [PR 61](https://github.com/Cheryl33990/ipas-learning-hub/pull/61)。
- 合併：PR 61 於 2026-12-02 依作者指示（CI 通過就合併）以 merge commit `bbfa9ce` 併入 main。合併前 e2e、test-and-container、web 三項 CI 都通過，PR 狀態 CLEAN，沒有使用 admin 繞過。來源分支 `docs/consistency-fixes` 的遠端與本機都已刪除。未部署。
- 下一步：作者在 GitHub 目視確認 README 中英文評估段新增的拒答說明。

## interview.md 改名為設計決策文件（2026-12-02，PR 63 已合併）

- 起因：作者詢問把 `interview.md` 放在 repo 是否合適。判斷是內容值得保留，但檔名和「面試追問」、「面試時應直說」這類寫法讀起來像備考提詞稿，第 163 行還公開寫「作者能否獨立說明仍需現場展示」。作者同意改名並改成中性寫法。
- 變更：
  - `docs/interview.md` → [docs/design-decisions.md](../../design-decisions.md)（`git mv`，保留歷史）。
  - 用詞：表頭「面試追問」改為「常見問題」（2 處）；「面試時應直說」改為「結論」；「四個可追問的真實案例」改為「四個真實案例」；「可追問的審查案例」改為「審查案例」；「還會追問什麼？」改為「已知缺口與下一步」；刪除結尾「面試現場可從……文件無法代替」一段。
  - 連結：[docs/README](../../README.md)、[architecture](../../architecture.md) 改指向新檔；本檔兩處歷史紀錄保留原檔名文字，連結改指新檔並註記現名。
- 不做：真正的面試準備稿若需要，放 `data/`，不進版控。
- 內容改寫（作者同意，同一分支）：作者質疑「還不能聲稱什麼」是否該留在 repo。判斷是工程限制要保留，但防禦性寫法要改：
  - 表格欄「還不能聲稱什麼」改為「限制」，每格改成具體限制；刪除反駁沒人提過的說法（使用 Elasticsearch、全部採 TDD、每行手寫）。
  - 刪除流程規則式句子（「不冒充歷史逐字 prompt」、「不把 AI 自查改稱獨立 code review」、「本頁整理時未重跑」）；AI 協作段改成正面陳述分工。
  - 真實工程限制（向量沒有拒答門檻、漏報率未知、樣本小、AI 起草題目）保留，每個主題只講一次；「混合不預設最好」補上拒答 98 → 60、答錯 14 → 22。
  - 修正過期數字：速度段原寫 243 題的「檢索 p50 約 242 ms、生成約 7.1 秒」，改為 631 題的 210 ms、6.6 秒，並註明評估未開逐句核對（已確認 `exam_eval` 不呼叫核對）。
  - 篇幅約 22,750 → 19,470 字元；「不能宣稱／還不能／不冒充／不等於」等字樣從 12 處降到 0，「不代表」保留 2 處，屬實際限制說明。
- 驗證（只改文件）：docs 與 README 的 Markdown 相對連結 0 失效；沒有文件連到新檔的錨點，所以章節標題改名不影響連結；`git diff --check` 通過；新檔已無「面試／追問」字樣；沒有程式或測試引用 `interview.md`。
- 提交：作者同意後分兩個 commit，`8f2a9c8` 只做改名與用詞替換（讓 Git 認出改名，`git log --follow` 可追到舊歷史），`961a4cb` 為內容改寫；push 並開 [PR 63](https://github.com/Cheryl33990/ipas-learning-hub/pull/63)。
- 合併：PR 63 於 2026-12-02 依作者指示（CI 通過就合併）以 merge commit `66c3579` 併入 main。合併前 e2e、test-and-container、web 三項 CI 都通過，PR 狀態 CLEAN，沒有使用 admin 繞過。來源分支 `docs/rename-design-decisions` 的遠端與本機都已刪除。未部署。
- 下一步：無待辦；需要面試準備稿時另放 `data/`。

## 依賴安全警報處理（2026-12-28，分支 `chore/deps-security-alerts`）

- 起因：GitHub Security 頁顯示 36 個未處理警報。查證全部是 Dependabot 依賴警報；Code scanning 未啟用（API 回 no analysis found），Secret scanning 0 個。
- 範圍：36 個只涉及 5 個套件。filelock 30 個（最高 medium，`embeddings` extra 經 torch／huggingface-hub 間接引入）；cross-spawn 3 個（最高 critical，eslint 間接，屬 dev 工具）；pypdf 1 個（high，直接依賴）；transformers 1 個（high，`serve` 指令的模型鎖定繞過，本專案未使用 `serve`）；minimatch 1 個（low，eslint 間接）。
- 變更：只改 lockfile，`pyproject.toml`、`package.json` 不動。`uv lock --upgrade-package` 將 filelock 4.2.10 → 4.7.0、pypdf 7.1.0 → 7.4.2、transformers 5.23.0 → 5.27.1（新增間接依賴 `kernels`、`tomlkit`）；`npm update` 將 cross-spawn 7.0.6 → 7.1.2、minimatch 11.0.9 → 11.0.28。`@redocly/openapi-core` 的 minimatch 5.1.9 不在警報範圍。
- 驗證（2026-12-28，本機）：`npm audit` 0 vulnerabilities；pytest 235 passed／8 skipped；Ruff 通過；前端 typecheck、ESLint 通過；Vitest 55 passed（PowerShell）；pypdf、transformers、sentence-transformers、filelock 可匯入且版本正確。Playwright 未在本機重跑，交給 CI。GitHub 警報是否關閉要等合併進 main 後 Dependabot 重新掃描才能確認。
- 提交：作者同意後提交、push 並開 PR。
- 下一步：CI 通過後由作者決定合併；合併後確認 Security 頁警報數歸零。
