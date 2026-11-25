<!--
title: Phase 2 真實模型端到端驗收
status: in-review
updated: 2026-11-25
-->

# Phase 2 真實模型端到端驗收

使用正式 Vite 入口和既有本機 RAG 端點。啟動既有離線 vLLM 容器，模型為 `qwen3-vl-8b-fp8`。iPAS 使用真實索引 `ce5090f4da27…`，正式聊天配置為混合檢索。瀏覽器為 Chromium，桌面 1440 × 900、手機 390 × 844。

| 驗收項目 | 結果 |
| --- | --- |
| 真實串流中斷與重送 | 透過隔離的本機轉送器，在收到真實 `retrieval` 和 `draft` 後刻意切斷一次瀏覽器連線。畫面顯示串流中斷。點「重送此問題」後，用同一模型與問題收到 `retrieval → draft → checking → final`，回答說明差分隱私如何使用受控制的雜訊。 |
| 真實引用、PDF 與返回 | 手機選取引用後聚焦檢查器。原引用 `intermediate2:6-34:0` 開啟《中級科目 2 大數據處理分析與應用》的 PDF 實體第 172 頁（文件頁標 6-34）。確認 PDF 已渲染，返回聊天後焦點回到原證據連結。 |
| 停止顯示 | 真實草稿出現後按停止。確認瀏覽器提前關閉請求，畫面仍是「已停止顯示」，沒有替該輪顯示最終回答。 |
| 三路檢索 | 在正式頁查「差分隱私」並設定 k=8，BM25、向量與 RRF 融合各取得 8 筆。點選真實結果時可載入教材 PDF。 |

原始結果 JSON、重跑腳本與四類實拍位於本機 Git 忽略的 `data/review/rag-phase-2-live/`。重跑需先啟動既有模型、RAG 服務和 Vite，再從 repo 根目錄執行 `node data/review/rag-phase-2-live/review.mjs`。

- [真實回答與引用](../../../../data/review/rag-phase-2-live/desktop-chat-live.png)
- [手機證據工作區](../../../../data/review/rag-phase-2-live/mobile-live-evidence.png)
- [手機載入教材 PDF](../../../../data/review/rag-phase-2-live/mobile-live-pdf.png)
- [真實三路檢索](../../../../data/review/rag-phase-2-live/desktop-live-retrieval.png)

本次驗收範圍為上述真實案例與操作流程。模型內建的引用修正未在本案例觸發，該分支另有合成驗證。停止顯示僅確認瀏覽器斷線，服務端模型可能繼續生成。完整回答品質、其他瀏覽器、實體觸控及螢幕閱讀器尚未驗收。結束時保留本機模型運作，供使用者續測。
