<!--
title: Phase 1.6 藍色工作台瀏覽器驗證
status: in-review
updated: 2026-11-25
-->

# Phase 1.6 藍色工作台瀏覽器驗證

驗證基線為本機 `c39ec85` 加隔離原型工作樹。Chrome 以獨立 profile 與 1× 裝置尺度，開發入口 `127.0.0.1:5173`。文件使用現有 serve 的唯讀回應，評估使用版控 JSON，聊天及示範 PDF 採自製合成資料。

| 範圍 | 實際方法與判定 |
|---|---|
| 評估 | 243／248 題切換後，以原始 JSON 比對三方法散點標籤、成對計數與兩個點估計。展開五類結果，選答錯核對 248 題混合 11 題，查看延遲詳情。通過 |
| 全站導航 | 總覽→比較→診斷→證據，並返回診斷。桌面側欄收合與展開，確認七個頁面在同一 shell。舊 `#/eval` 與 chunk hash 到達對應畫面。正式原路由未改。通過 |
| 文件 | 本機 GET，先看載入，再查無結果，按真實 ID 篩到單筆，開文件詳細與該頁片段。返回文件保留搜尋和焦點。阻斷本機知識庫 GET，確認錯誤與重試恢復。通過 |
| 聊天 | 看空白、草稿、重試、最終、串流錯誤與再次送出後停止顯示。檢查 Citation 三種不同訊號、Retrieval 名次和 Execution 的瀏覽器事件文案。驗證檢查器收合與手機選引用時的焦點。通過 |
| 證據 | 文件、診斷、聊天均能進入。合成 PDF 第 2 頁逐一點片段確認完全、近似及無法對位，解析後文字含重疊區。返回來源後核對文件／聊天觸發項與選取內容。通過 |
| 視覺與鍵盤 | 1440×900、768×1024、390×844，淺暗各有實拍。抽查標記區域、頁面水平溢出、CI／答對率軸標，核對跳至主內容的 Tab／Enter。所取樣的文字對比最低 5.17:1，focus 線與背景最低 4.72:1。通過 |
| 隔離與回歸 | CDP 未觀察到原型送 POST、對外 HTTP 請求或未處理例外。原型 TypeScript、既有 Vitest 23 項及正式 build 通過。正式 build 仍有既存大 chunk 提示 |

共 **17 張**瀏覽器截圖，涵蓋七個主要頁面、文件／聊天 Before、聊天關鍵狀態與窄版。部分代表畫面另由 AI 目視檢查。手機上的 CI 含 0 標記改為完整獨立一行，並讓引用操作聚焦檢查器。沒有做正式產品 SSE 串流、模型、資料集重跑、其他瀏覽器、真實觸控或完整輔助技術測試。

從 repo 根目錄執行 `node web/prototypes/rag-observability/review.mjs` 可重現，需現有 Vite 與本機 serve。截圖寫入 Git 忽略的 `data/review/rag-workspace-phase-1-6/`。[截圖畫廊](../../../../data/review/rag-workspace-phase-1-6/index.html) · [驗證腳本](../../../../web/prototypes/rag-observability/review.mjs) · [設計說明](../design/rag_observability_blue_workspace.md)。
