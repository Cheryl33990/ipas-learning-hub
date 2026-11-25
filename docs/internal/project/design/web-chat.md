<!--
title: 網頁聊天頁（第 3 階段）設計與測法
status: draft
updated: 2026-11-25
-->

# 網頁聊天頁（第 3 階段）設計與測法

範圍與驗收條件的主來源是 [brief](../brief.md) 的「全端化」一節。串流事件的契約見 [ADR-001](../decisions/ADR-001-fastapi-and-vite-react.md)，頁面元件見 [網頁前端設計](web-ui.md)。實際結果記在 [progress](../progress.md)。

## 畫面

路由 `#/chat`。左側是問答，右側是引用面板。

- **提問**：從 `/api/kb` 的 `models` 選模型（路由），輸入問題後送出。送出期間可以按「停止顯示」中斷串流，但後端的模型呼叫會跑完（見 ADR-001 的後果）。
- **一題的狀態**：`檢索中` → `生成中（草稿）` → `檢查中` → `完成`／`失敗`，並顯示各階段距離送出的秒數。
  - 草稿以灰色顯示，標示「草稿，未經引用檢查」。
  - 收到 `retry` 時清掉草稿，顯示第一次不合格的原因，再接收新的草稿。
  - 收到 `final` 後改成逐句顯示：每句後面的 `[教材N]`／`[外部N]` 是可點的按鈕；被標記的句子附上 ⚠ 原因（字詞核對、模型核對、沒有引用）。
  - 收到 `error` 時顯示失敗警示文字，不顯示草稿。
- **檢索結果**：`retrieval` 事件的片段列表（名次、chunk_id、頁），可以點開來看。
- **引用面板**：點引用後顯示：
  - 來源標籤與 chunk_id；
  - 這句的字詞核對（缺漏的詞、重疊比例、原因）與模型核對（verdict、說明）；
  - 教材引用：PDF 頁與解析文字，標亮該片段（沿用 PdfPane 與片段標亮）；
  - 外部引用：連結與授權。
- **紀錄**：只存在本頁記憶體（React state），重新整理就清空。

## 程式結構

| 位置 | 內容 |
|---|---|
| `web/src/lib/sse.ts` | 逐段解析 SSE 位元組流（忽略 `:` 註解，支援跨 chunk 的事件、`\r\n`） |
| `web/src/lib/chat.ts` | 一題的狀態轉換（reducer）：依事件更新階段、草稿、retry 原因、最終結果與時間 |
| `web/src/api/chat.ts` | `fetch` POST `/api/chat`，讀 `ReadableStream`，交給 SSE 解析器；支援 AbortSignal |
| `web/src/pages/ChatPage.tsx`、`CitationPanel.tsx` | 畫面 |
| `src/ipas_hub/devllm.py` | 本機替身 LLM（只用標準函式庫），開發與驗收用 |

替身 LLM：`python -m ipas_hub.devllm --port 8009 --mode normal|retry|fail [--delay 0.03]`。

- 只綁 127.0.0.1，提供 `/v1/chat/completions`。
- 依系統提示判斷是哪一種呼叫：
  - 回答：從使用者訊息的 evidence 取前兩個 id，產生兩句回答並逐字串流；
  - 核對：全部判為 supported；
  - 外搜規劃：回傳空清單。
- `retry` 模式第一次回答時引用不存在的 id，用來觸發修正；`fail` 模式回 HTTP 500。
- 回覆內容是固定的合成句子，不是教材內容的摘要。

## 測法

| 驗收項目 | 測試 | 判準 |
|---|---|---|
| SSE 解析 | Vitest：事件被切在任意位置、註解行、`\r\n`、一個 chunk 有多個事件、結尾沒有空行 | 解析結果相同 |
| 狀態轉換 | Vitest：正常流程、retry 清草稿、error、事件亂序時不倒退 | 通過 |
| 替身 LLM | pytest：三種模式的回覆格式；串流內容串起來是合法 JSON；只綁 127.0.0.1 | 通過 |
| 實際操作（替身） | serve 指向替身 LLM、`npm run dev`，正常／retry／失敗各問一次，點引用看面板與 PDF 標亮 | 每項都有紀錄 |
| 實際操作（真實） | 資源條件符合並經使用者同意後，用 vLLM 問一題，記錄各事件時間 | 有紀錄；沒做到照實寫 |
| CI | web job（型別、typecheck、Vitest、build）、Python job | 全綠 |
