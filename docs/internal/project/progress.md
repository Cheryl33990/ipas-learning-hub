<!--
title: 進度與接手
status: draft
updated: 2026-11-27
-->

# 進度與接手

本檔只記**目前狀態與下一步**。2026-11-16～11-27 的逐筆工作紀錄（第一～七十三筆與 Phase 1.5～2 各段）已自 main 移除，完整保留在 [commit `3ffbe99` 的 progress.md](https://github.com/Cheryl33990/ipas-learning-hub/blob/3ffbe99/docs/internal/project/progress.md)，本機另有 tag `archive/dev-history-2026-11`。

## 目前狀態（2026-11-27）

- `main` = `3ffbe99`，PR #1～#54 均已合併。功能範圍見 [根 README](../../../README.zh-TW.md)，目標與範圍見 [brief](brief.md)。
- 進行中：分支 `docs/interview-cleanup`，面試導向的 repo 整理（見下方「本輪」）。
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

## 本輪：面試導向整理（2026-11-27，分支 `docs/interview-cleanup`）

- 使用者指示：以面試官角度審查，並開分支整理開發留存。
- 移除：`docs/internal/project/` 的 design、validation、discovery、explanations，以及 `web/prototypes/`。公開文件中指向它們的連結改為 `3ffbe99` 的 permalink；THIRD_PARTY_NOTICES 註明解析檔位置。
- 精簡：本檔與 [brief](brief.md) 只留現況；README 中英文的「為什麼」與評估段改成單一主數字，限制改條列；[interview](../../interview.md) 改為作者口吻的設計取捨，移除 AI 自評段落。
- 保留：`examples/ipas/eval/` 全部 JSON（儀表板與程式讀取；歷史檔在 examples README 標示）、ADR-001、勞基法案例、ai_setup。
- 驗證：見本輪 commit 說明（pytest、前端 lint／typecheck／test、Markdown 連結檢查）。
- 下一個動作：使用者審查 diff，決定是否 push、開 PR，以及是否推送 archive tag。

## 履歷素材（2026-12-02）

- 階段：展示素材準備。目標：補拍 248 題評估總覽供 104 履歷使用。
- 最小產出：已擷取 web/dist 的評估總覽至 docs/assets/web-evaluation-248.png，並確認畫面包含 248 題、三種答題正確率和信賴區間。
- 限制：使用既有前端建置與歷史評估資料，未重跑實驗。下一步：由作者選用於履歷。
- 104 上傳版：docs/assets/ipas-evaluation-104.png，已驗證為 704 × 396。
- 依使用者回饋調整 104 上傳版：完整原圖等比例縮放，左右補邊，保留頂部導覽列；尺寸仍為 704 × 396。
- README「What it looks like」補上評估總覽截圖（docs/assets/web-evaluation-248.png，1440 寬原圖），註明讀取 examples/ipas/eval/ 的真實 248 題結果；原兩張合成資料截圖的說明改為「These two screenshots」。README.zh-TW.md 同步加入同一張圖與說明（「下方兩張截圖」）。數字已與 README 評估表（82.3%／87.9%／+5.65 pp）核對一致。
- 合併：PR 57（https://github.com/Cheryl33990/ipas-learning-hub/pull/57）於 2026-12-02 以 merge commit 44e21ee 併入 main；必要檢查 test-and-container 通過後才合併，未使用 admin 繞過。來源分支 chore/compress-demo-gif 已刪除（遠端與本機）。未部署；README 顯示效果待作者在 GitHub 上目視確認。
