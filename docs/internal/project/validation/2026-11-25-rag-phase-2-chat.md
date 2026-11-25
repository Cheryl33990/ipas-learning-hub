<!--
title: Phase 2 正式聊天與檢索除錯驗證
status: in-review
updated: 2026-11-25
-->

# Phase 2 正式聊天與檢索除錯驗證

基線為 `feat/web-retrieval-eval` 上已實作第一、第二階段的本機工作樹。第三階段沿用正式聊天、檢索與 PDF 契約，在藍色工作台接入引用、檢索及執行檢查器。證據頁沿用第二階段的引用歸屬與返回流程。

## 驗證結果

| 範圍 | 實際方法與結果 |
| --- | --- |
| 正式前端串流 | Chromium 用正式建置輸出向隔離的本機 HTTP 服務發出真正串流請求，回覆使用合成資料。驗證缺少結束事件、手動重送原問題、伺服器要求修正草稿、最終回答、停止顯示，以及晚到草稿及最終事件未覆寫停止狀態。 |
| 引用與證據 | 在 390 × 844 選引用後，焦點與畫面移到證據檢查器。從回答的引用開啟共用證據工作區，切換片段時保留原引用判定並顯示目前片段「未核對」。返回同一答覆與原開啟連結焦點。此輪瀏覽器案例使用無 PDF 的合成索引。 |
| 檢索除錯 | 瀏覽器驗證舊查詢網址、第一次請求失敗後用相同查詢重試、三欄結果、鍵盤選取及片段檢視。獨立呼叫正式 FastAPI 路由，使用本機真實索引 `ce5090f4da27…`，BM25 查詢「差分隱私」取得 8 筆，首筆 `intermediate2:6-42:1` 可由片段端點查回。瀏覽器三欄使用合成結果。 |
| 回歸 | 瀏覽器抽查舊 `#/eval` 的 248 題結果。前端型別檢查、Vitest 28 項及正式 build 通過。Vite 仍有既有的 bundle 大小提示。Python 232 項通過，8 項 PostgreSQL 整合測試因未設定 `PG_TEST_DSN` 略過。 |

## 實拍與複驗

實拍及複驗腳本位於本機 Git 忽略的 `data/review/rag-phase-2-chat/`。

- [桌面聊天](../../../../data/review/rag-phase-2-chat/desktop-chat-synthetic.png)
- [手機引用檢查器](../../../../data/review/rag-phase-2-chat/mobile-chat-citation-synthetic.png)
- [桌面檢索除錯](../../../../data/review/rag-phase-2-chat/desktop-retrieval-synthetic.png)

從 repo 根目錄執行 `node data/review/rag-phase-2-chat/review.mjs` 重做 Chromium 驗證。需先完成 web build，可用 `CHROME_PATH` 指定本機瀏覽器。`data/review/rag-phase-2-chat/check-bm25.py` 可在專案 Python 環境重做本機索引檢查。

真實模型串流、向量／融合查詢、實體觸控、其他瀏覽器及螢幕閱讀器仍待驗收。停止顯示會結束瀏覽器串流，服務端模型是否取消取決於既有後端契約。此輪維持推論服務現況，停在人工 UI／UX Review。

後續已完成 [真實模型與三路檢索端到端驗收](2026-11-25-rag-phase-2-live.md)。上方限制記錄本輪合成驗證當時的範圍。
