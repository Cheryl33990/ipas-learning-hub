<!--
title: Phase 1.6 統一藍色分析工作台
status: in-review
updated: 2026-11-25
-->

# Phase 1.6 統一藍色分析工作台

使用者已確認 Analytics Workspace B、藍色與桌面側欄。版型收斂為共用側欄、頁標、主題和工作區。這輪僅調整隔離原型，待人工 UI／UX Review。從本機開啟 [工作台](http://127.0.0.1:5173/prototypes/rag-observability/) 或 [瀏覽器截圖畫廊](../../../../data/review/rag-workspace-phase-1-6/index.html)。

聊天原型只開放固定問題與回答成對回放。介面提供正式聊天入口，供使用者輸入自己的問題。

## 評估總覽

| 位置 | 內容和讀法 | 資料 |
|---|---|---|
| 摘要 | 預設修正後 248 題。對 BM25 的混合差為 +5.65 個百分點，成對 bootstrap 95% CI +2.42～+9.68。可切換 243 題並讀完整資料、版本與估計方法 | 225 題沿用，23 題切題修正後補跑。兩版本各自比較，沒有跨版趨勢 |
| 左上 | Forest plot 的向量、混合各自為對 BM25 的點估計及區間。有垂直零線，區間含 0 時旁邊明記 | 248 題向量 +1.21 pp，區間 −2.82～+5.24，含 0 |
| 右上 | 兩方法並列的改善、退步、相同計數與等比例條。顏色與標籤同時呈現 | 248 題向量 16／13／219，混合 18／4／226。比較每題有沒有答對。「相同」也含兩種方法皆未答對 |
| 左下 | 方法答對率和答對題數。展開可點選五種結果類別，另有完整計數表 | 答對、答錯、依據不足、未給選項、錯誤分別呈現 |
| 右下 | 散點圖的 X 為檢索 p50、Y 為選項答對率，各點有方法名及同圖數值列表。Y 軸從 80% 起，以觀察這三個方法的差距。精確數值可在標籤和下一層查閱 | 修正 248 題時分別為約 21 ms／82.3%、245 ms／83.5%、243 ms／87.9%。展開讀檢索與生成 p50／p95，兩階段用各自尺度 |

實驗比較保留原本三方法比較及結果圖例。診斷保留成對總量與可操作的合成證據，現有資料無法列出每一筆歷史退步案例。指標只描述官方選項吻合度。來源為 [版控保留題彙總](../../../../examples/ipas/eval/heldout-summary-2026-11-18.json) · [評估方法](../../../evaluation.md) · [總覽實拍](../../../../data/review/rag-workspace-phase-1-6/overview-desktop-light.png)。

## 文件與聊天 Before／After

| 工作區 | Before | After |
|---|---|---|
| 文件 | 正式畫面集中呈現各欄位，查文件主要靠瀏覽表格或輸入片段 ID。[原本文件](../../../../data/review/rag-workspace-phase-1-6/before-documents.png) | 可在頂部看索引範圍，依名稱或 ID 過濾，點文件進版本與來源，再依頁碼開證據。載入失敗可重試，另有明示的合成文件模式。[新版文件](../../../../data/review/rag-workspace-phase-1-6/documents-desktop-light.png) · [文件詳細](../../../../data/review/rag-workspace-phase-1-6/document-detail-desktop-light.png) |
| 聊天 | 正式畫面把問題、回答及引用放在兩個主要區域。引用面板主要隨答覆內容更新。[原本聊天](../../../../data/review/rag-workspace-phase-1-6/before-chat.png) | 共用側欄，中間呈現固定範例問題與回放控制。證據檢查器可收合並切 Citation、Retrieval、Execution。草稿有獨立呈現，引用對應檢查及原頁，在手機選引用會聚焦證據檢查器。[空白聊天](../../../../data/review/rag-workspace-phase-1-6/chat-empty-desktop-light.png) · [草稿](../../../../data/review/rag-workspace-phase-1-6/chat-draft-desktop-light.png) · [引用檢查](../../../../data/review/rag-workspace-phase-1-6/chat-citation-desktop-light.png) |

### 資料能力與保留功能

| 範圍 | 已用能力 | 邊界 |
|---|---|---|
| 知識庫與文件 | 唯讀使用 `GET /api/kb` 和 `GET /api/kb/{kb}/docs`，可查看版本、SHA-256、parser、embedding 及 revision、index ID、切塊大小和步長。文件總覽的頁數是已索引文字頁 | 勘誤只有現有 API 的套用筆數及狀態。沒有勘誤逐筆文字或全文件的頁級切塊分布端點，所以只展示目前檢視頁的片段與範圍 |
| 文件與片段證據 | 沿用正式 `PagePanes`，其內使用現有 `PdfPane`、`ChunkText`、範圍重組及文字對位。舊 chunk URL 讀取與 `ChunkInspector` 相同的唯讀端點。原型外層處理來源導航、可用頁碼及鍵盤選擇 | 保留舊索引無頁碼、PDF 未取得、頁無文字及對位三種結果。由於正式 `ChunkInspector` 的連結綁定正式頁面，原型只共用其資料契約與共用檢視器。未改寫正式元件 |
| 聊天狀態與引用 | 合成事件使用正式 `newTurn`、`applyEvent`、`stopTurn`、`generationOf`。回放會展示送出、檢索、草稿、重試、核對、最終、錯誤、停止顯示。引用合法性、字詞核對及模型核對各有名稱 | 原型不送 POST，不跑模型，不執行真的檢索。回放使用固定回答。Markdown 呈現固定內容使用的標題、列表與粗體。時間為示範事件在瀏覽器到達的時間，沒有後端 trace、持久化、模型／檢索選項或取消推論 |
| 路由 | 正式入口和原 hash 維持。原型承接 Phase 1.5 的 `#/overview`、`#/compare`、`#/diagnose`、`#/evidence`，並讀取舊 `#/eval` 及文件／片段 hash；搜尋舊路徑開診斷 | 原型搜尋舊路徑不執行查詢。Evidence 從診斷、文件詳細或聊天進入，返回觸發位置，文件搜尋條件及聊天頁記憶體會保留 |

共用證據工作區以 PDF、解析後文字與重疊區並排，窄版依序堆疊。自製兩頁 PDF 用於演示完全對位、近似對位和無法對位。現有本機文件可從文件詳細開同一畫面，PDF URL 是否存在仍由索引／檔案雜湊決定。[證據實拍](../../../../data/review/rag-workspace-phase-1-6/evidence-desktop-light.png) · [OpenAPI](../../../../web/openapi.json)。

## 共用 Design System

> 2026-11-27 更新：圓角（控制項 8 px、卡片 12 px）、頁標 32 px 與完整 token／元件規格改以 [UI/UX 審查與改善方案](ui-ux-audit-2026-11-27.md) 第 3 節為準（使用者確認決策 D2）；下表色彩值仍沿用。

| 項目 | 定義 |
|---|---|
| 淺色 | 主動作 `#2563EB`，連結與選取文字 `#1E40AF`，淺底 `#EFF6FF`，畫布 `#F8FAFC`，表面 `#FFFFFF`，字色 `#0F172A`，輔助字色 `#54647A`，邊框 `#E2E8F0` |
| 暗色 | 畫布 `#111923`，表面 `#182433`，主要文字 `#ECF2FA`，輔助文字 `#B1C0D4`，按鈕 `#A7C7FF`。PDF 原頁維持原色 |
| 圖表與狀態 | BM25 方形 `#94A3B8`、向量菱形 `#60A5FA`、混合圓形 `#2563EB`。向量淺色圖的 CI 線用 `#316CAF` 保持辨識。改善與退步填色 `#059669`、`#DC2626`，搭配較深的文字色、標籤和計數。警示用琥珀底與深色文字。完整次要色與暗色見樣式表 |
| 版面 | 桌面側欄 220 px、收合 70 px，頁寬上限 1416 px。視窗 ≤1000 px 改頂部導覽，≤760 px 讓分析證據與聊天檢查器可上下排列，≤620 px 將評估區塊排成單欄 |
| 文字與間距 | 系統 UI 與繁中 fallback，數字等寬對齊。桌面頁標 36 px、手機 29 px，卡區標題 20 px，正文字 15 px，數字與說明分層。常用間距 8／12／16／24 px，圓角 7 px，focus 使用 2 px 外框 |
| 互動 | 原生表單、按鈕、連結和 disclosure。文字顯示當前路由、篩選、引用、讀取、空白與失敗。側欄收合仍有鍵盤名稱。滑手機時可在同一工作區進出引用結果 |

完整樣式見 [原型 CSS](../../../../web/prototypes/rag-observability/prototype.css)。

## 正式實作分期提案

1. **工作台與評估。** 待人工審查後，把 shell、藍色 token 與版本化評估圖表引入 `web/src/App.tsx`、`lib/route.ts`、`pages/EvalPage.tsx`。先驗證現有 hash 及兩版數值。維持其他評估研究入口。
2. **文件與共用證據。** 把現有 `Overview`、`PageViewer`、`PagePanes`、`ChunkInspector` 接入正式工作台。沿用已發布的 GET 與 PDF 合約。用索引版本、舊索引／缺 PDF、手機與焦點回復做回歸。
3. **聊天與診斷。** 用現行 `streamChat` 接新版單輪工作區，沿用 citation、段落、排序與 stop 層。以現有 dev LLM 測重試和合法性，加入接觸實際服務前的錯誤與空白驗收。接通舊搜尋頁的即時查詢，不把歷史摘要延伸為逐題資料。

本輪尚未做跨瀏覽器、實體觸控或完整螢幕閱讀器稽核。正式產品與後端契約維持現狀。等待使用者審查。[驗證紀錄](../validation/2026-11-25-rag-blue-workspace.md)。
