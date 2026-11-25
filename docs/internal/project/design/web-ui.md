<!--
title: 網頁前端（第 2 階段：骨架、文件總覽、PDF 與片段並排）設計與測法
status: draft
updated: 2026-11-25
-->

# 網頁前端（第 2 階段）設計與測法

範圍與驗收條件的主來源是 [brief](../brief.md) 的「全端化」一節，前端選型理由見 [ADR-001](../decisions/ADR-001-fastapi-and-vite-react.md)，後端介面見 [可觀測性 API 設計](observability-api.md)。實際執行結果記在 [progress](../progress.md)。

## 結構

| 位置 | 內容 |
|---|---|
| `web/package.json`、`package-lock.json` | 依賴固定精確版本；CI 用 `npm ci` |
| `web/openapi.json` | 後端匯出的 schema（第 1 階段已有） |
| `web/src/api/schema.d.ts` | `npm run gen:api` 以 openapi-typescript 產生，進版控；CI 重新產生後比對 |
| `web/src/api/client.ts` | openapi-fetch 的型別化 client；錯誤統一轉成 `{status, message}` |
| `web/src/lib/` | 純函式：片段範圍切分、PDF 文字層比對、hash 路由；Vitest 測這裡 |
| `web/src/pages/` | 文件總覽、頁面檢視 |

開發：`npm run dev` 時，Vite 把 `/api`、`/files` 轉到 `http://127.0.0.1:8100`（可用環境變數 `IPAS_API` 改）。打包與由後端提供靜態檔屬於第 5 階段。

路由用 URL hash，不加路由套件：`#/`（總覽）、`#/kb/<kb>/docs/<doc>/pages/<pdf_page>`，可加 `?chunk=<chunk_id>` 標出指定片段；`#/kb/<kb>/chunks/<chunk_id>` 會先查片段所在頁再跳轉。

## 頁面檢視的標亮

- **解析後文字（右側，精確）**：API 回傳的片段依起點排列，聯集就是整頁解析後的文字（第 n 段起點 n × stride，最後一段到頁尾）。前端把整頁切成連續區段，每段記下屬於哪些片段，所以重疊區會同時屬於兩個片段。選取的片段用底色標出，重疊區另外用一種顏色。
- **PDF（左側，盡量）**：react-pdf 取得文字層的各個文字項目，把它們串起來並去掉所有空白，建立「字元 → 文字項目與位置」的對照；片段文字也去掉空白後再比對：
  1. 整段完全出現 → 標出對應的文字項目區段。
  2. 找不到時，用片段開頭和結尾各 12 字當錨點，兩個都找到且順序正確 → 標出兩者之間（勘誤替換過的片段常走到這一步），標示為「近似對位」。
  3. 都找不到 → 不標，畫面明寫「無法在 PDF 上對位」。
- 不做的事：不猜位置、不用模糊比對分數硬標。

## 錯誤與邊界情況

| 情況 | 畫面 |
|---|---|
| serve 沒啟動或 API 錯誤 | 顯示狀態碼與後端的錯誤訊息 |
| 文件沒有可開的 PDF（`pdf_url` 為 null） | 左側顯示「本機沒有與索引雜湊相符的 PDF」，右側照常顯示片段 |
| 頁碼超出範圍 | 顯示後端的 404 訊息，提供回到最後一頁的連結 |
| 範圍內但沒有片段的頁（封面、目錄） | 顯示「此頁沒有納入索引的文字」 |
| 舊索引沒有 PDF 頁或切塊設定 | 顯示後端訊息；片段沒有字元範圍時只列文字，不標亮 |

## 測法

| 驗收項目 | 測試 | 判準 |
|---|---|---|
| 片段切分 | Vitest：多個重疊片段 → 區段的起訖與所屬片段正確；區段串起來等於整頁文字；片段沒有範圍時不產生區段 | 通過 |
| PDF 比對 | Vitest：文字項目含空白與換行時完全比對成功；開頭／結尾錨點的近似對位；找不到時回報無法對位；對照回文字項目的位置正確 | 通過 |
| 路由 | Vitest：hash 解析與產生互為反函數；不合法的 hash 回到總覽 | 通過 |
| 型別一致 | CI：`npm run gen:api` 後 `git diff --exit-code web/src/api` | 一致 |
| 型別檢查與建置 | CI 與本機：`npm run typecheck`、`npm run build` | 通過 |
| 實際操作 | 本機 serve（真實五科索引）＋`npm run dev`，用瀏覽器操作總覽、翻頁、片段跳轉、PDF 標亮，以及上表的錯誤情況；記錄哪些片段在 PDF 上對不上 | 每項都有紀錄；沒操作到的照實寫 |
