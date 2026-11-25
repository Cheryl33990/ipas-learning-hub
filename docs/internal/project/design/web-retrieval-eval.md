<!--
title: 檢索除錯頁與評估儀表板（第 4 階段）設計與測法
status: draft
updated: 2026-11-25
-->

# 檢索除錯頁與評估儀表板（第 4 階段）設計與測法

範圍與驗收條件的主來源是 [brief](../brief.md) 的「全端化」一節。三分支檢索 API 見 [可觀測性 API 設計](observability-api.md)，評估方法與限制見 [評估](../../../evaluation.md) 與 [檢索實驗](../../../retrieval-experiments.md)。實際結果記在 [progress](../progress.md)。

## 檢索除錯頁 `#/kb/<kb>/search?q=<問題>&k=<k>`

- 表單：知識庫、問題、k（1–20）。網址帶著查詢，可以直接分享或重開。
- 三欄：BM25（BM25 分數）、向量（餘弦相似度）、RRF 融合（`Σ 1/(60+rank)`），每列顯示名次、分數、chunk_id、頁碼。
- 對齊：
  - 每個片段在另外兩欄的名次以小標籤顯示（例如「向量 #3」「RRF —」）；
  - 只在一欄出現的片段標為「僅 BM25」等；
  - 滑過或點選某片段時，三欄同一片段一起標亮。
- 索引沒有向量時，只顯示 BM25 欄，並說明原因。
- 點片段：右側（窄螢幕在下方）開 PagePanes，顯示 PDF 與片段標亮。
- 說明：
  - serve 回答用的方法標在頁首；
  - RRF 是各分支取前 20 名融合，所以 RRF 欄可能出現兩欄前 k 名以外的片段，這時名次標籤會寫「>k」。

## 評估儀表板 `#/eval`

只讀 `examples/ipas/eval/` 的已版控檔案。用 Vite 在建置時匯入 JSON，不新增後端 API。每一區都寫明日期、樣本數、狀態與原檔附註。

| 區塊 | 來源檔 | 呈現 |
|---|---|---|
| 保留題（官方試題，選項自動比對） | `heldout-summary-2026-11-18.json`（新增，彙總自 data/evaluation） | 原 243 題與修正切題後 248 題：三方法答對／答錯／依據不足／錯誤、答對率、前五含同科、延遲 p50／p95；相對 BM25 的成對 bootstrap 95% CI；各試卷答對率 |
| 檢索測試集 v1（30 題，凍結） | `retrieval-testset-v1-2026-11-19.json` | 20 組「切塊×模型×方法」的 k=5 證據完整率、claim recall、頁命中、延遲；標出 baseline，以及與 baseline 的差和 CI |
| 證據完整度 v2（8 題，ai-provisional） | `retrieval-evidence-v2-2026-11-19.json` | 各組 k=5 證據完整、需求 recall、頁命中；標明是 AI 暫定標註 |
| 回答層試跑（34 題） | `answer-testset-v1-2026-11-19.json` | 可答／不可答（教材與正式設定）的有依據、拒答、錯誤計數 |
| 模型逐句核對引用 | `citation-verify-2026-11-18.json` | 原引用與合成負例（換引用）各自的模型判定分布；負例被模型標出（unsupported／partial）的比例與被字詞核對標出的比例 |
| 人工判讀 | `reasoning-review-2026-11-18.json`、`refusal-review-2026-11-18.json`、`refusal-review-reparse-2026-11-18.json` | 判讀者、日期、母體與抽樣方式；理由與引用判定計數；拒答原因分類 |

圖表只用 CSS 長條呈現比例（不加圖表套件），數字一律並列。

## 測法

| 驗收項目 | 測試 | 判準 |
|---|---|---|
| 三欄對齊 | Vitest：對齊函式對每個片段算出三欄名次、只在單一分支、超出前 k 名（RRF 引入）的情況 | 通過 |
| 儀表板彙總 | Vitest：從實際的 `examples/ipas/eval/*.json` 計算，對照 README／evaluation.md：243 題 BM25 81.9%、向量 84.0%、混合 87.2%；248 題 87.9／83.5／82.3；負例被模型標出 67%、被字詞核對標出 54%。243 題混合相對 BM25 的成對差顯示 +5.35 個百分點（CI +1.65～+9.05），與 README 相同 | 相符 |
| 資料檔 | Vitest：每個匯入的檔案都通過型別守衛（缺欄位時明確失敗，不靜默顯示 0） | 通過 |
| 新增的彙總檔 | 記錄來源檔的 SHA-256；人工檢查沒有題目原文 | 有紀錄 |
| 實際操作 | serve（hybrid）＋`npm run dev`，兩頁都用 headless Chrome＋DevTools Protocol 操作；檢索頁與 `/api/kb/ipas/search` 的結果比對 | 有紀錄 |
| CI | web job 與 Python job | 全綠 |
