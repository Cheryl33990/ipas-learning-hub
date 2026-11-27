<!--
title: RAG 工作台全站 UI/UX 審查、Design System 與改善方案
status: in-review
updated: 2026-11-27
owner: AI 草案（Claude Code）；決策 D1～D6 由使用者 2026-11-27 確認採用建議選項，實作待人工審查
tags: [design, ux, audit, design-system]
related: [../progress.md, rag_observability_blue_workspace.md, rag_observability_ux_redesign.md, web-chat.md, web-retrieval-eval.md, ../validation/2026-11-25-independent-review-phase-2-web.md]
-->

# RAG 工作台全站 UI/UX 審查與改善方案（2026-11-27）

> **狀態：** 第 1～9 節是步驟 1–7 的審查與方案（2026-11-27 初稿時沒有改程式）。使用者同日回覆「Use recommendations」，確認第 9 節 D1～D6 全部採用建議選項；第 11 節記錄步驟 8–12 的實作、驗證與剩餘問題。實作者與審查者是同一個 AI 工具，不等於獨立真人審查。

## 0. 範圍、方法與限制

| 項目 | 內容 |
|---|---|
| 被測版本 | 分支 `docs/sync-status-and-readme-screens`，HEAD `b511e10`（前端程式與 `main` = `524b2ab` 相同，該分支只改文件） |
| 執行環境 | `web/e2e/fixture_server.py`（合成索引 `ipas-sample`、`syn`＋demo 情境替身模型，埠 8120）＋ Vite（埠 5190）。Windows 11，Playwright Chromium |
| 檢查方式 | ① 讀程式：路由、`styles.css`、`documents.css`、`evaluation.css`、各頁元件；② Playwright 擷取 9 個路由＋檢索選取＋3 種聊天情境，各在淺色 1440×900、深色 1440×900、手機 375×812 共 39 張全頁截圖；③ 瀏覽器內量測各頁 `main` 內表單元件的實際高度、圓角、字級與背景；④ 內建瀏覽器手動點擊確認焦點行為 |
| 基準截圖位置 | `data/review/ui-audit-2026-11-27/baseline/`（Git 忽略，不進版控）。檔名 `<light\|dark\|mobile>-<編號>-<頁面>.png`；同資料夾 `console-errors.txt` 記錄擷取期間的 console error：**0 筆** |
| 重做方式 | 啟動上述兩個服務後執行擷取腳本（本輪放在 AI 暫存區；若要保留，建議第 8 步時移到 `web/e2e/` 並改寫為 Playwright 測試） |

**資料限制（影響設計，不能用假資料補）：**

- 合成索引沒有 PDF 檔，PDF 原頁區只會顯示「本機沒有相符的 PDF」。**PDF 渲染、標亮與真實長文件的版面未在本輪檢查。**
- 合成片段只有 12 字，實際教材片段約 400 字。片段預覽的截斷長度、列高需用真實索引另外驗證。
- 搜尋 API 的 `SearchHit` 與聊天的 `RankedChunk` **都沒有片段文字**，只有 `chunk_id`、`doc`、`page_label`、`pdf_page`、分數與名次。「檢索結果顯示內容預覽」需要資料來源（見決策 D1）。
- `/api/kb` 只有知識庫代碼（如 `syn`），**沒有人類可讀的顯示名稱**。可用的只有各文件名稱（`/api/kb/{kb}/docs` 的 `name`，如「合成教材」）。
- 聊天 API 沒有「回答模式」參數。目前可選的只有模型；「只用教材／含外部」是回答**結果**的 `basis`，不是使用者可選的模式。題目要求的「選擇回答模式」若要成為控制項，需要後端支援（見決策 D5）。
- 未測：Safari／WebKit、實機觸控、螢幕閱讀器、真實模型與真實索引。

## 1. 總結

前端功能完整、可及性基礎已在 PR #49／#51／#52 做過（鍵盤、對比、Firefox），**評估總覽與實驗比較兩頁的視覺品質已接近目標**。主要問題集中在三處：

1. **沒有共用元件層。** 樣式靠三個作用域（`.workspace`、`.document-workspace`、`.evaluation-workspace`）各自定義，同類元件量到 4 種高度、4 種圓角、5 種字級；檢索頁與聊天頁的 `<select>` 仍是瀏覽器原生樣式（高 19 px、圓角 0）。
2. **檢索除錯頁把後端資料結構直接映射成畫面。** 片段 ID 是每列唯一的主要文字，沒有內容預覽或文件名稱；完整 64 字元索引 ID 位於表單上方；兩段說明文字約 130 字；三種量尺不同的分數以相同樣式排在同一位置。手機寬度三欄直接堆疊成約 3,600 px，跨策略比較實質失效。
3. **聊天頁把「執行狀態」「回答依據」「引用核對」放在相鄰位置，且綠色只看回答層級。** `mis-cited-sentence` 情境中，唯一一句被字詞核對標為「引用可能不支持此句」，回答頂端仍是綠色「有依據（只用教材）」；字詞核對與模型核對結論相反時，畫面沒有「不一致」的提示。

## 2. UI/UX Audit

優先度：**P0** 誤導判斷或資料語意（必修）；**P1** 明顯妨礙主要任務或全站一致性；**P2** 增加認知負擔但可完成任務；**P3** 細節。

### 2.1 全站共通問題（G）

| ID | 位置 | 目前呈現 | 問題 | 使用者影響 | 違反原則 | 建議 | P | 驗收條件 |
|---|---|---|---|---|---|---|---|---|
| G01 | 全站表單元件 | 量測（1440 寬）：控制元件高度 19／28／34／36／40 px；圓角 0／5／7／9 px；字級 13／13.33／14.4／16 px | 同類元件規格不一 | 畫面看起來是不同工具拼成；點擊目標大小不一 | Consistency | 建立 control token（§3.1），所有 input／select／textarea／button 只透過共用元件或共用 class 取得樣式 | P1 | 以 Playwright 量測 `main` 內所有 input、select、button：預設尺寸高度＝40 px、小尺寸＝32 px，圓角＝`--radius-control`，字級屬於 token 表；例外須在測試中列名 |
| G02 | 檢索頁知識庫、聊天頁模型 `<select>`；聊天 `<textarea>` | 原生樣式：高 19 px、圓角 0、字 13.33 px；textarea 圓角 0 | 與旁邊 40 px 的自訂 input 並排，明顯不協調 | 下拉選單像未完成的元件，也不易點擊 | Consistency、Accessibility（目標尺寸） | 共用 `Select`（保留原生 `<select>` 以維持鍵盤與行動裝置行為，只套外觀＋自訂箭頭）、`Textarea` | P1 | 全站沒有未套 token 的 select／textarea（同 G01 量測）；鍵盤操作與 e2e 不變 |
| G03 | 全站按鈕 | 主要動作樣式散在 `.document-primary`、`.workspace-action`、`.document-page-form button` 三處；其餘按鈕一律白底灰框 | 沒有 Primary／Secondary／Ghost／Destructive 層級；「收合」「查看本輪執行」與「送出」視覺權重相近 | 使用者要讀字才知道哪個是主要操作 | Visual Hierarchy | 共用 `Button`（variant × size），每個畫面最多 1 個 Primary | P1 | 每頁 Primary 按鈕數 ≤ 1（測試計數）；按鈕 variant 由元件 props 決定，CSS 不再出現頁面專屬的主按鈕規則 |
| G04 | 標籤／徽章 | `.stage`、`.tag`、`.badge`、`.pdf-status` 4 套樣式；`PDF 未取得` 外觀像按鈕 | 相同用途外觀不同；狀態與可點元素易混淆 | 誤以為可點擊；狀態掃讀困難 | Consistency | 共用 `Badge`（tone：neutral／info／success／warning／danger；可帶圖示），不可點的元素不得有按鈕外框 | P2 | 4 套樣式收斂為 `Badge`；`Badge` 不具 hover／cursor:pointer |
| G05 | 頁標與區塊標題 | h1：評估 36 px、其他 35.2 px（clamp）、評估研究 22.4 px；卡片標題 18–20 px 不一；圖表文字最小 10 px | 層級不一致；10 px 低於可讀下限 | 評估研究頁像另一個產品；圖表刻度難讀 | Visual Hierarchy | `PageHeader`／`SectionHeader` 共用；字級表見 §3.1；圖表文字 ≥ 12 px | P1 | 所有路由 h1 計算字級相同（桌面 32 px、≤620 px 26 px）；`main` 內沒有計算字級 < 12 px 的可見文字 |
| G06 | 間距與圓角 | 出現 17／25／27／45 px 等非刻度值；卡片圓角 7／8／9 px | 無刻度，難以維護 | 留白看起來隨機 | Consistency | 間距只用 4／8／12／16／24／32／48；卡片圓角單一 token | P2 | CSS 中 padding／margin／gap 的 px 值都屬刻度或 token（以 lint 腳本或 grep 檢查，例外列名） |
| G07 | `evaluation.css` 回答結果分布圖例 | 按下篩選時使用 `var(--ink)`、`var(--soft)`，兩者**未定義** | 選取狀態的文字色與底色失效（回退成繼承值） | 篩選是否生效只剩外框可辨 | Consistency（實作缺陷） | 改用既有 `--text`、`--subtle` | P1 | 程式中所有 `var(--x)` 皆有定義（腳本比對 `:root` 宣告） |
| G08 | 主題 | 預設一律淺色，不讀 `prefers-color-scheme`；工具列同時顯示「目前為淺色」與「切換為暗色」 | 系統深色的使用者每次都看到淺色；文字重複 | 多一次操作；工具列雜訊 | Minimal Cognitive Load | 無已存選擇時跟隨系統；工具列只留一個 IconButton（有 `aria-label`、`aria-pressed`） | P2 | 模擬 `prefers-color-scheme: dark` 首次載入為深色；手動選擇後重新整理維持；按鈕可用鍵盤操作且讀出目前狀態 |
| G09 | 載入／空白／錯誤狀態 | 載入只有純文字「載入片段…」「檢索中…」；錯誤顯示 `HTTP 500：<後端訊息>` | 狀態樣式不一；錯誤以技術碼開頭 | 使用者不知道下一步；版面在載入後跳動 | Minimal Cognitive Load | `Skeleton`、`EmptyState`、`ErrorState`（先說發生什麼與可做什麼，HTTP 狀態與原始訊息放進可展開的技術細節） | P2 | 每個非同步區塊有 loading／empty／error 三態，皆有文字；錯誤保留原始訊息（展開可見、可複製）；重試按鈕存在處不變 |
| G10 | 識別碼 | 索引 ID、片段 ID、revision 以完整等寬字串放在主要位置；有的截成 `eddcec9f5a3757a6…` 但無法複製完整值 | ID 佔用主要視覺空間，又不方便複製 | 需要記憶或手動選字；截斷時拿不到完整值 | Recognition rather than recall、Progressive Disclosure | `CopyableIdentifier`：顯示中段省略（前 8＋後 4），完整值在 `title`／可存取名稱，附複製按鈕與「已複製」狀態訊息 | P1 | 所有顯示 ID 的位置都可一鍵複製完整值（e2e 讀剪貼簿比對 API 值）；完整值仍可在畫面上查閱 |
| G11 | 直接以網址開啟或重新整理頁面 | `#workspace-main` 取得程式焦點並顯示 2 px 藍色外框（橫跨整個主區）；滑鼠點導覽時不會 | 大面積外框看起來像排版錯誤 | 輕微困惑 | Consistency | 保留焦點移動（鍵盤與螢幕閱讀器需要），`main:focus` 不畫外框，改由略過連結／頁標承擔可見焦點 | P3 | 直接載入任一路由時主區沒有外框；既有 `keyboard.spec.ts` 仍通過 |
| G12 | 樣式架構 | 共用規則掛在頁面作用域上（如 `.document-workspace button`），聊天、檢索頁借用「document」作用域 | 改一頁會影響另一頁；新頁面要選「借哪個作用域」 | 維護成本（非使用者直接可見） | Consistency | 建立 `web/src/ui/`（元件＋`ui.css`），頁面 CSS 只留版面 | P1 | 頁面 CSS 不再定義 button／input／select 的外觀（grep 檢查） |

### 2.2 檢索除錯頁（S）

| ID | 位置 | 目前呈現 | 問題 | 使用者影響 | 違反原則 | 建議 | P | 驗收條件 |
|---|---|---|---|---|---|---|---|---|
| S01 | 搜尋表單 | 原生 select（`syn`）、無標籤輸入框、單字母標籤 `k`、按鈕 | 欄位沒有可見標籤；`k` 對非工程讀者無意義 | 要猜每個欄位的用途 | Recognition、Accessibility | 可見標籤「知識庫」「檢索問題」「每種方法顯示前 N 筆」；統一 40 px 控制列 | P1 | 每個欄位有可見 `<label>`；`getByLabel` 可取得全部欄位；控制列高度一致 |
| S02 | 知識庫選項 | 顯示代碼 `syn`、`ipas-sample` | 代碼不可讀 | 不確定選的是哪份資料 | Recognition | 顯示「`syn` · 合成教材」（代碼＋文件名稱，多份文件時「＋N 份」）；`value` 保持原代碼。**不捏造顯示名稱** | P2 | option 文字含文件名稱、`value` 等於 API 代碼；URL 不變 |
| S03 | 資料版本區 | 完整索引 ID（64 字元）、embedding revision、`serve 回答時使用 hybrid` 排在表單上方 | Level 3 資訊佔第一屏 | 先看到雜湊，再找輸入框 | Progressive Disclosure | 摘要列只放「Embedding：fake-encoder（8 維）· 服務使用：混合檢索」，完整索引 ID／revision 收進「索引資訊」Accordion，用 `CopyableIdentifier` | P1 | 第一屏不出現完整 64 字元雜湊；展開後可看到並複製完整值；`search.spec.ts` 的版本斷言改為展開後比對，仍與 API 一致 |
| S04 | 說明文字 | 兩段共約 130 字（RRF 規則、名次意義、操作提示） | 必須閱讀才能開始 | 增加開始成本 | Minimal Cognitive Load | 保留一行任務說明；RRF 候選池規則移到結果區標題旁的說明（Tooltip 或 Accordion），名次標籤含義改由圖例呈現 | P2 | 表單上方說明 ≤ 1 行；RRF 規則與「前 20 名外／未命中」定義仍可在頁面中找到 |
| S05 | 結果摘要 | 「BM25 與向量的前 8 名有 0 個片段重疊。」混在操作說明句中 | 重點數字不可掃讀 | 錯過重疊程度這個關鍵訊號 | Visual Hierarchy | 結果上方摘要列：重疊數 `0 / 8`、RRF 候選池 `各 20 名`、僅出現在單一方法的片段數 | P2 | 摘要列數字與 `overlap()` 計算一致（元件測試） |
| S06 | 每列結果 | 主要文字是 `syn:4-1:2`；頁碼在右上；分數浮在第二行中間 | 片段 ID 是唯一辨識資訊；沒有文件名稱、內容預覽；格線對齊錯亂 | 無法判斷相關性，必須逐一點開 | Recognition、User-Centered | 列結構：排名｜文件名稱·頁碼｜**片段預覽（2 行截斷）**｜分數（含量尺標示）；片段 ID 降為次要並可複製 | **P1**（依 D1） | 每列可見文件名稱與片段預覽；片段 ID 仍在列內且可複製；點選後的高亮與檢查器行為不變 |
| S07 | 分數呈現 | BM25 `6.04`、餘弦 `0.7385`、RRF `0.0307` 以相同字級、相同位置顯示，只在欄標題小字註明量尺 | 視覺上暗示三者可比較 | 誤以為 RRF 0.03 遠低於 BM25 6.04 | Evidence-Based、資料語意 | 分數一律帶量尺單位（「BM25 6.04」「cos 0.739」「RRF 0.0307」），不畫跨欄共用的長條；若要視覺化只做「欄內相對」並明說 | **P0** | 任何分數旁都有量尺名稱；不存在以同一比例尺跨方法繪製的分數圖形（檢視＋元件測試） |
| S08 | 跨策略標籤 | `向量 前 20 名外`、`BM25 未命中（0 分）`、`RRF 融合 >8`、`僅 BM25`；每列 2–3 個膠囊 | 語意正確但需閱讀；`>8` 意義不明 | 掃讀成本高 | Recognition | 統一「名次格」：每種方法一格，值為 `#3`／`前 N 外（候選池內 #12）`／`前 20 名外`／`未命中（0 分）`，以文字＋線型（實線／虛線／空心）區分，不只靠顏色。**保留** `bm25_matched` 的兩種說法 | P1 | 三種「沒出現」狀態有不同文字；元件測試覆蓋 `bm25_rank=null & bm25_matched=true/false`、`fused=null`；不只靠顏色 |
| S09 | 選取後檢查器 | 標題是片段 ID；下方「頁內字元 [16, 28)」 | 標題是 Level 3 資訊 | 不知道看的是哪份文件哪一頁 | Recognition | 標題「合成教材 · 第 4 頁」，片段 ID 與字元範圍收進次要資訊列 | P2 | 檢查器標題含文件名稱與頁碼；ID 與範圍仍可見 |
| S10 | 手機寬度（≤1100 px 即單欄） | 三欄依序堆疊，375 px 下全頁約 3,660 px | 比較任務在窄螢幕失效 | 要上下捲動數千 px 對照 | User-Centered、Responsive | 窄螢幕預設「對照表」以卡片呈現，每張卡含三種方法的名次格；或以 Tabs 切換方法 | P1 | 375 px 下同一片段的三種名次在同一卡片內可見；無水平溢出（沿用 `mobile.spec.ts`） |
| S11 | 導覽列「檢索除錯」連結 | 預設帶入第一個知識庫（fixture 中是沒有向量的 `ipas-sample`） | 可能落在只能比較 BM25 的資料集 | 第一次進入就看到「沒有向量」 | User-Centered | 預設選有向量的知識庫，否則第一個；記住上次選擇（URL 已帶 `kb`） | P3 | 有向量的知識庫存在時，導覽連結指向它 |

**三欄版面評估：** 三欄適合回答「每種方法各自排了什麼」，但主要任務「同一片段在各方法的名次差異」需要眼睛橫跳並依賴 hover 高亮（觸控裝置無 hover）。建議改為**預設「對照表」＋保留「三欄」切換**（§5.1）。

### 2.3 RAG 聊天頁（C）

| ID | 位置 | 目前呈現 | 問題 | 使用者影響 | 違反原則 | 建議 | P | 驗收條件 |
|---|---|---|---|---|---|---|---|---|
| C01 | 回答狀態 | `mis-cited-sentence`：唯一一句被標「⚠ 引用可能不支持此句：引用片段中找不到：fine-tuning」，回答頂端仍是**綠色**「有依據（只用教材）」，上方另有「完成」 | 綠色與「完成」讓人以為已通過品質驗證 | 誤信有問題的回答 | Evidence-Based；Execution ≠ Correctness；Citation exists ≠ supports | 分成三個獨立指標（§5.2）：**執行**（完成／失敗／已停止，中性色）、**依據**（後端 `status`＋`basis` 原文）、**引用核對**（N 句通過／N 句需確認／N 句未核對）。只有依據＝supported **且** 無任何需確認句時才用 success 色；否則 warning 色並寫「有依據，但 1 句引用需確認」 | **P0** | 元件測試：任一句 `flagged` 或模型判定非 supported 時，頂端不得出現 success tone；三個指標各有文字標籤；後端 `status` 文字原樣保留 |
| C02 | 字詞核對 vs 模型核對 | 同一句字詞核對 ⚠、模型核對「直接支持」時，只並列兩行 | 沒有指出兩者結論相反 | 使用者自行解讀，可能只看其中一行 | Evidence-Based | 兩者不一致時顯示「驗證結果不一致，需進一步確認」（warning tone＋圖示），不判定對錯；計入 C01 的「需確認」 | **P0** | 元件測試覆蓋四種組合（字詞標記／未標記 × 模型支持／不支持／未執行）；不一致時出現該文字，且不顯示 success |
| C03 | 模型選擇位置 | 模型 select 在所有對話之下、問題框上方；原生樣式 | 每輪都要往下捲到最底才能換模型；與問題框的關係不明 | 操作流程被打斷 | User-Centered | 統一 Chat Composer：問題框＋工具列（左：模型 Select，右：送出 Primary，提示 Ctrl+Enter） | P1 | Composer 內含模型與送出；Tab 順序：問題→模型→送出（或依設計固定並測試）；e2e 的 `getByRole` 名稱不變 |
| C04 | 送出按鈕 | 問題為空時 disabled，外觀同一般白底按鈕；可送出時才變藍 | disabled 看起來像 Secondary，不像「暫不可用的主要操作」 | 新使用者找不到主要操作 | Visual Hierarchy | Primary 的 disabled 狀態保持主色系但降低對比＋`cursor:not-allowed`，並提示原因（「輸入問題後可送出」） | P2 | disabled 與 enabled 皆可辨識為同一主要按鈕；有可讀出的停用原因 |
| C05 | 訊息層級 | 問題區塊（淺藍底＋左線）與回答區塊在同一欄、差異只在底色 | 長對話時難區分角色 | 掃讀困難 | Visual Hierarchy | 使用者訊息與回答使用不同容器（對齊、標籤「你」「回答」），回答內依「狀態列 → 正文 → 引用核對摘要 → 進階」排序 | P2 | 每輪有角色標籤；截圖比對 |
| C06 | 模型名稱 | 問題旁顯示 `（grounded-answer）`、選單 `grounded-answer（ipas-sample）` | 技術代碼；fixture 中代碼即情境名 | 低 | Recognition | 保持原值（無顯示名稱資料，不捏造），改放回答狀態列的次要資訊 | P3 | 模型代碼仍可見，不在問題文字同一行 |
| C07 | 證據檢查器切換 | 「引用／檢索／執行」是 `aria-pressed` 按鈕群組 | 語意是分頁卻不是 tabs；不支援方向鍵 | 螢幕閱讀器讀成三個切換鈕 | Accessibility、Consistency | 共用 `Tabs`（`tablist`／`tab`／`tabpanel`，←→ Home End） | P1 | `getByRole("tab")` 取得 3 個；方向鍵切換；`keyboard.spec.ts` 更新後通過 |
| C08 | 證據檢查器收合 | 「收合」後整個右欄仍佔 1fr 寬度，只剩標題 | 收合沒有釋放空間 | 對話區仍窄 | User-Centered | 收合時檢查器縮成側邊窄條（顯示「證據檢查器」與開啟按鈕），對話區擴展；≤1000 px 改為對話下方或抽屜 | P2 | 收合後對話區寬度增加（量測）；展開後焦點回到觸發按鈕 |
| C09 | 檢查器「檢索」分頁 | 只列片段 ID 連結＋頁標 | 無文件名稱、無預覽 | 無法判斷檢索品質 | Recognition | 與 S06 同一個結果列元件（文件名稱·頁碼·預覽·分數量尺），ID 次要 | P2（依 D1） | 同 S06 |
| C10 | 檢查器「執行」分頁 | 「完成」＋計時一行 | 尚可；與回答狀態混用「完成」 | 低 | Execution ≠ Correctness | 標題改「執行紀錄」，說明「完成＝串流正常結束，不代表回答正確」 | P2 | 執行分頁有該說明 |
| C11 | 引用內容 | 引用標頭下方即是等寬 `notes:1-1:0` 與「頁內字元 [0, 70)」 | Level 3 在第二行 | 低 | Progressive Disclosure | 放進 `CopyableIdentifier`＋「技術細節」 | P2 | ID 可複製，非第一層 |
| C12 | 引用標記 | 同一來源的 [教材1] 全部呈按下（實心藍底）狀態 | 看起來像多個獨立選取 | 輕微困惑 | Visual Hierarchy | 按下狀態只套用在被點的那一個；其他同來源標記用較淡的「同來源」樣式 | P3 | 一次只有一個 `aria-pressed=true` |
| C13 | 底部說明 | 「重新整理會清除本分頁紀錄。停止顯示後，後端可能仍在執行。」常駐 | 常駐警語，重要性低 | 雜訊 | Minimal Cognitive Load | 前半句移到空白狀態，後半句只在按下「停止顯示」後出現（已有該提示） | P3 | Composer 下方沒有常駐警語；停止後仍有提示 |

### 2.4 其他頁面

| ID | 位置 | 目前呈現 | 問題 | 使用者影響 | 違反原則 | 建議 | P | 驗收條件 |
|---|---|---|---|---|---|---|---|---|
| E01 | 評估總覽 vs 實驗比較 | 兩頁共用同一個效果量 hero、同一張「與 BM25 的成對比較」、同一張「選項答對率」 | 兩個導覽項目內容約一半重複 | 不清楚兩頁差在哪 | User-Centered | 定義分工：總覽＝結論與信心（hero＋CI＋改善退步）；比較＝方法細節（結果分布、延遲、權衡）。hero 只在總覽 | P2（需 D4） | 兩頁沒有相同圖表；導覽說明文字可區分 |
| E02 | 評估研究（`#/eval/research`） | 舊樣式：h1 22.4 px、大量英文欄名（claim recall、page hit、supported…）、表格密集、日期與 commit 在主要區塊 | 與工作台其他頁不一致；未依任務分層 | 像另一個產品；閱讀成本高 | Consistency、Progressive Disclosure | 套用 `PageHeader`／`Card`／`Table`；每個研究區塊先給一句結論＋關鍵數字，表格與 metadata 進 Accordion；欄名中文化、保留英文術語於 tooltip | P2 | h1 與其他頁一致；每區塊有一句結論；原表格資料完整保留（與現有 `eval.test.ts` 一致） |
| E03 | 評估頁圖表 | 散點圖文字 10 px、延遲刻度 11–12 px | 小於可讀下限 | 刻度難讀 | Accessibility | 圖表文字 ≥ 12 px | P2 | 同 G05 |
| E04 | 回答結果分布圖例按鈕 | 見 G07 | | | | | P1 | 同 G07 |
| D01 | 文件管理 | 每個知識庫各有一組「片段 ID＋跳到片段」，索引 ID 截斷放在知識庫標題下 | 低頻的 ID 跳轉在每張卡片都出現；截斷 ID 無法複製 | 視覺雜訊 | Progressive Disclosure | 片段跳轉合併到頁面上方一組（含知識庫選擇）或移到工具選單；索引 ID 用 `CopyableIdentifier` | P2 | 頁面只有一組片段跳轉；索引 ID 可複製 |
| D02 | 文件列 | `PDF 未取得` 是有外框的膠囊，與「查看文件詳細 →」並排 | 狀態看起來像按鈕 | 誤點 | Consistency | 改 `Badge`（warning tone，附說明 tooltip） | P2 | 同 G04 |
| P01 | 證據工作區（頁面檢視） | 片段清單只有 ID＋字元範圍；分頁控制與片段跳轉表單分散在上下 | 清單無法辨識內容 | 要點每一個才知道是哪段 | Recognition | 清單每項顯示片段前 30–40 字（此頁已載入頁面文字，可由 `range` 切出，**不需改 API**）；ID 與範圍次要 | P2 | 清單每項有文字預覽且與 `range` 切出的字串相同（元件測試） |
| P02 | PDF 缺檔訊息 | 「本機沒有與索引 SHA-256 相符的 PDF」 | 技術用語在主要訊息 | 不知道怎麼處理 | Minimal Cognitive Load | `EmptyState`：「找不到這份教材的 PDF 檔」＋可做的事（放置路徑），SHA 細節展開可見 | P3 | 主要句不含 SHA；展開後仍有 SHA 說明 |

## 3. Design System Specification

**沿用原則：** 延續 [Phase 1.6 藍色工作台](rag_observability_blue_workspace.md) 已審查的色彩、方法色與版面寬度，**不重新選色**。本節只補齊缺少的 token 與元件層，並收斂已偏離的值。與既有文件不同處標「變更」，需使用者確認（D2）。

### 3.1 Design Tokens（CSS custom properties，集中於 `web/src/ui/tokens.css`）

| 類別 | Token | 值 | 來源／說明 |
|---|---|---|---|
| 色彩 | `--bg` `--panel` `--text` `--muted` `--line` `--line-strong` `--accent` `--subtle` `--action-bg` `--action-text` `--focus` | 沿用現值（淺／深） | 既有，已過 4.5:1／3:1 測試 |
| 語意色 | `--tone-success` `--tone-warning` `--tone-danger` `--tone-info` ＋各自 `-bg` | success＝現 `--supported`；warning＝現 `--insufficient`／`--warn`；danger＝現評估 `--negative`；info＝`--accent` | 新增別名，集中狀態色。**變更：** 評估頁區域變數 `--positive`／`--negative` 改指向這組 |
| 方法色 | `--ref`(BM25) `--vector` `--hybrid` | 沿用 | 既有，配合形狀辨識 |
| 控制高度 | `--control-h` / `--control-h-sm` | 40 px / 32 px | 題目建議 40；現有 28／34／36 收斂 |
| 圓角 | `--radius-control` / `--radius-card` / `--radius-pill` | **8 px / 12 px / 999 px** | **變更：** 既有文件為 7 px。依題目建議改 8／12（D2） |
| 間距 | `--space-1…7` | 4 / 8 / 12 / 16 / 24 / 32 / 48 px | 既有文件為 8／12／16／24，補齊兩端 |
| 卡片內距 | `--card-pad` | 16 px（≤620 px）／24 px | |
| 字級 | `--fs-page` / `--fs-section` / `--fs-sub` / `--fs-body` / `--fs-caption` / `--fs-mono` | 32（手機 26）/ 20 / 16 / 15 / 13 / 13 px | **變更：** 頁標 36→32（題目範圍 28–32）。正文維持 15 |
| 行高 | `--lh-body` / `--lh-tight` | 1.6 / 1.25 | |
| 字型 | `--font-sans` / `--font-mono` | 沿用 system-ui＋Noto Sans TC＋Microsoft JhengHei；ui-monospace, Consolas | |
| 焦點 | `--focus-ring` | `2px solid var(--focus)`，offset 2 px | 沿用 |
| 版面 | `--rail` / `--rail-collapsed` / `--content-max` | 220 / 70 / 1416 px | 沿用 |

### 3.2 Shared Components（`web/src/ui/`，React＋單一 `ui.css`，不加新依賴）

| 元件 | 規格 | 取代現況 |
|---|---|---|
| `Button` | variant：`primary`（主色實心）／`secondary`（面板底＋`--line-strong` 框）／`ghost`（透明，hover 淡底）／`danger`（危險色框，確認後才實心）；size：`md` 40／`sm` 32；`loading` 狀態保留寬度；disabled 保持 variant 色系＋`aria-disabled` 原因 | `.document-primary`、`.workspace-action`、各作用域 button 規則 |
| `IconButton` | 正方形 40／32，必填 `label`（成為 `aria-label` 與 tooltip） | 主題切換、側欄收合、複製 |
| `Field` ＋ `Input` / `Select` / `Textarea` | 可見 `<label>`、說明文字、錯誤訊息（`aria-describedby`、`aria-invalid`）；Select 保留原生元素只換外觀 | 檢索表單、聊天模型、文件搜尋、頁碼 |
| `Checkbox` | 原生 input＋自訂外框 ≥ 3:1，40 px 點擊區 | 目前未使用；預留給 S 頁篩選 |
| `Card` | `--radius-card`、`--card-pad`、`header`／`footer` slot | `.card`、`.document-section`、`.eval-grid > .section`、`.branch`、`.chat` |
| `Badge` | tone × 可選圖示；文字必填（不只靠色） | `.stage`、`.tag`、`.badge`、`.pdf-status` |
| `Tabs` | WAI-ARIA tabs，←→ Home End，受控／非受控 | 聊天檢查器、檢索「對照表／三欄」切換、窄螢幕方法切換 |
| `Tooltip` | 觸發元素為按鈕（ⓘ），hover／focus 顯示、Esc 關閉、`aria-describedby`；**內容必須另有可達路徑**（觸控） | RRF 規則、分數量尺說明 |
| `Accordion` | 以原生 `<details>/<summary>` 為基礎套樣式 | 各處 `details`、索引資訊、技術細節 |
| `Alert` | tone＋標題＋內文＋動作；error 用 `role=alert`，其他 `role=status` | `.error`、`.notice` |
| `Table` | 數字欄右對齊＋tabular-nums，表頭黏附可選，窄螢幕水平捲動容器 | 評估研究頁表格 |
| `Skeleton` | 固定高度佔位，`aria-busy` 於容器 | 「載入片段…」等 |
| `EmptyState` / `ErrorState` | 標題＋一句說明＋主要動作；Error 含「技術細節」Accordion（HTTP 狀態、原始訊息、可複製） | `ErrorBox`、各處空白文字 |
| `PageHeader` | eyebrow（可選）、h1、一句說明、右側動作 slot | 各頁 `document-page-heading`、`eval-header` |
| `SectionHeader` | h2／h3＋說明＋動作 | `section-title`、`turn-header` |
| `CopyableIdentifier` | 中段省略顯示、`title`＝完整值、複製 IconButton、`role=status`「已複製」；不支援剪貼簿時改為選取全文 | 所有 ID、雜湊、revision |

**驗證方式：** 新增 `ui` 元件測試（沿用 `react-dom/server`＋Vitest，與既有 `components.test.tsx` 同法），以及一頁內部的「元件展示」路由（`#/ui`，僅開發模式），供 Playwright 量測與淺深色截圖。是否保留此路由於正式 build 由使用者決定（建議不保留）。

## 4. Information Architecture（三層資訊）

判準：**L1** 完成當前任務必要、預設可見；**L2** 協助判斷，預設可見但視覺較弱；**L3** 除錯／重現／稽核，收進 Accordion／Tooltip／複製按鈕，**不刪除**。

| 頁面 | L1 Primary | L2 Supporting | L3 Advanced |
|---|---|---|---|
| 檢索除錯 | 問題、知識庫（含文件名稱）、每列：文件名稱、頁碼、片段預覽、各方法名次 | 分數（帶量尺）、重疊摘要、Embedding 名稱與維度、服務使用的方法、N | 完整索引 ID、embedding revision、片段 ID（可複製）、`rrf_k`、候選池大小、RRF 公式、頁內字元範圍 |
| 聊天 | 問題、回答正文、依據狀態、引用核對摘要（通過／需確認／不一致）、引用標記 | 執行狀態、模型、引用來源標題與頁碼、逐句核對細節、重新生成次數 | 片段 ID、字元範圍、各階段時間、與 /v1 相同的完整文字、原始錯誤訊息 |
| 評估總覽 | 效果量＋95% CI、改善／退步題數、選項答對率 | 版本說明、圖表次要刻度 | 資料來源與估計方法、程式版本、prompt hash |
| 實驗比較 | 結果分布、延遲 p50／p95、答對率與延遲權衡 | 篩選、各類別題數 | 完整結果表 |
| 評估研究 | 每區塊一句結論＋關鍵數字 | 對照表摘要 | 完整表格、日期、commit、prompt、判讀方法 |
| 文件管理 | 文件名稱、版本、頁數、PDF 是否可用 | 片段數、Embedding 名稱 | 索引 ID、SHA、片段 ID 跳轉 |
| 證據工作區 | PDF 原頁、標亮片段文字、片段清單預覽 | 頁碼、重疊說明 | 片段 ID、字元範圍、SHA 比對訊息 |

## 5. 頁面改善方案

### 5.1 檢索除錯：建議版面

```
PageHeader  檢索除錯 ── 比較 BM25、向量與 RRF 融合對同一問題的排名
[知識庫 ▾ syn · 合成教材] [檢索問題 ________________] [每種方法前 N 筆 ▾ 8] [檢索]
摘要列：Embedding fake-encoder（8 維）· 服務使用：混合　｜　BM25∩向量 前 8：0　｜　僅單一方法：13　ⓘ RRF 規則
▸ 索引資訊（索引 ID ⧉、revision ⧉、rrf_k、候選池）

Tabs: [對照表] [三欄]
對照表（依 RRF 名次排序，列＝三方法前 N 的聯集）
┌───────────────────────────────────────┬──────────┬──────────┬──────────┐
│ 合成教材 · 第 4 頁                      │ BM25     │ 向量      │ RRF      │
│ 聯邦學習讓各方在本機訓練，只交換模型…     │ #1       │ #10      │ #1       │
│ syn:4-1:2 ⧉                            │ 6.04     │ cos .62  │ .0307    │
├───────────────────────────────────────┼──────────┼──────────┼──────────┤
│ …                                      │ 前20名外  │ #2       │ 前8外     │
└───────────────────────────────────────┴──────────┴──────────┴──────────┘
選取任一列 → 下方證據檢查器（標題：文件 · 頁碼）
```

- 「三欄」保留現行行為（含 hover／focus 跨欄高亮與選取），作為「看單一方法完整排名」的模式。
- 名次格的空值有三種文字：`前 N 外`（在候選池內但不在顯示範圍，附候選池名次）、`前 20 名外`、`未命中（0 分）`（僅 BM25）。以文字＋邊框線型區分，不只靠色。
- 分數只出現在各自的名次格內、帶量尺；**不做跨方法比例尺的長條**。
- ≤ 760 px：對照表每列變卡片，三個名次格橫排；「三欄」改為方法 Tabs。

### 5.2 RAG 聊天：建議版面

```
┌ 對話 ─────────────────────────────────────┐ ┌ 證據檢查器 [⇤] ───────┐
│ 你：RAG 如何降低幻覺？                        │ │ Tabs [引用] 檢索  執行   │
│ ┌ 回答 ───────────────────────────────┐  │ │ [教材1] iPAS 主題自寫筆記 │
│ │ 執行 ● 完成   依據 有依據（只用教材）       │  │ │ 第 1-1 頁               │
│ │ 引用核對 ⚠ 1 句需確認（字詞與模型不一致）     │  │ │ 「RAG 透過 fine-tuning…」│
│ │ RAG 透過 fine-tuning 更新…  [教材1]        │  │ │ 字詞核對 ⚠ 找不到 fine… │
│ │   ⚠ 驗證結果不一致，需進一步確認            │  │ │ 模型核對 直接支持        │
│ │ ▸ 技術細節（模型、時間、/v1 全文）          │  │ │ → 驗證結果不一致          │
│ └─────────────────────────────────────┘  │ │ ▸ 片段 ID ⧉、字元範圍    │
│ ┌ Composer ───────────────────────────┐  │ └────────────────────────┘
│ │ [問題…                                ] │
│ │ 模型 [grounded-answer ▾]   Ctrl+Enter [送出]│
│ └─────────────────────────────────────┘  │
└──────────────────────────────────────────┘
```

**狀態語意（P0 規則，元件測試鎖定）：**

| 指標 | 資料來源 | 值 | 色調 |
|---|---|---|---|
| 執行 | `turn.stage` | 送出中／檢索／生成草稿／檢查引用／完成／失敗／已停止 | 中性；失敗＝danger；**完成不使用 success** |
| 依據 | `final.status`＋`basis` | 後端原文（有依據／依據不足＋只用教材…） | 見下列「整體色調」 |
| 引用核對 | 各 `segment.check` | 通過 N／需確認 N／不一致 N／未核對 N | 有需確認或不一致＝warning |
| 整體色調 | 以上組合 | supported 且需確認＝0 且不一致＝0 → success；supported 但有需確認／不一致 → warning（文字「有依據，但 N 句需確認」）；insufficient → warning | |

「不一致」定義：字詞核對 `flagged=true` 而模型核對 `supported`，或字詞未標記而模型核對 `partial`／`unsupported`。模型核對「未執行」或 `unverified` 計為「未核對」，不計為不一致。這是**畫面判讀規則，不改後端資料**。

## 6. Prioritized Improvement Plan（步驟 8–12，待確認後執行）

每個 PR 都包含：測法先行、Vitest／Playwright／typecheck／lint／build、淺深色＋375 px 截圖比對、對應 AC 勾選與未驗證項。

| 階段 | 內容 | 涵蓋 Issue | 預估規模 | 依賴 |
|---|---|---|---|---|
| PR-A 基礎 | `ui/tokens.css`、`ui.css`、Button／IconButton／Field／Select／Textarea／Card／Badge／Alert／Accordion／CopyableIdentifier／PageHeader／SectionHeader；修 G07、G11；Playwright 量測測試（G01、G05） | G01–G07、G10–G12 | 中 | D2 |
| PR-B 檢索除錯 | 表單、摘要列、索引資訊收合、名次格、對照表／三欄 Tabs、窄螢幕卡片、分數量尺 | S01–S11 | 大 | PR-A、D1、D3 |
| PR-C 聊天 | 三指標狀態、不一致判讀、Composer、Tabs 檢查器、收合釋放空間、訊息層級 | C01–C13 | 大 | PR-A、D5 |
| PR-D 其他頁 | 評估總覽／比較分工、評估研究套版、文件管理、證據工作區片段預覽、Skeleton／Empty／Error | E01–E04、D01–D02、P01–P02、G08、G09 | 中 | PR-A、D4 |

**優先順序建議：** P0（S07、C01、C02）可在 PR-A 之前以小 PR 先修，因為它們只涉及顯示規則與文字，不依賴元件層。

## 7. Acceptance Criteria Checklist（候選，待使用者確認）

狀態欄現在一律為「未實作」。實作後依實測填「通過／未通過／Not Verified（原因）」。

| # | 條件 | 驗證方法 | 對應 Issue | 狀態 |
|---|---|---|---|---|
| V1 | 同類元件高度、圓角、字級一致 | Playwright 量測 `main` 內控制元件（G01 驗收） | G01, G02 | 未實作 |
| V2 | 沒有未套 token 的原生表單元件 | 同上＋select／textarea 圓角非 0 | G02 | 未實作 |
| V3 | 所有頁面使用共用 token；`var()` 無未定義 | 腳本比對宣告與使用 | G06, G07 | 未實作 |
| V4 | 每頁 Primary ≤ 1，主次操作可辨 | Playwright 計數＋截圖 | G03 | 未實作 |
| V5 | 淺色、深色、跟隨系統均正常 | 3 種主題 × 9 路由截圖；`contrast.spec.ts` | G08 | 未實作 |
| V6 | 無非預期截斷、重疊、水平溢出（375／768／1440） | `mobile.spec.ts` 擴充到全部路由 | S10 等 | 未實作 |
| U1 | 每頁核心任務在 PageHeader 一句話內說明 | 檢視 | G05 | 未實作 |
| U2 | 不需記憶 ID 即可完成檢索比較與引用檢查 | 任務走查：只靠文件名稱／預覽辨識前 3 筆 | S06, C09, P01 | 未實作（依 D1） |
| U3 | 完整 ID 可查閱與複製 | e2e 剪貼簿比對 API 值 | G10 | 未實作 |
| U4 | 檢索結果可辨識內容與來源 | 每列文件名稱＋預覽 | S06 | 未實作（依 D1） |
| U5 | 主要操作不需讀說明 | 表單上方說明 ≤ 1 行 | S04 | 未實作 |
| U6 | 執行狀態、依據、引用核對分開，綠色規則符合 §5.2 | 元件測試四種情境＋e2e `mis-cited-sentence` | C01, C02 | 未實作 |
| U7 | 既有功能與診斷能力保留（跨欄高亮、候選池名次、`bm25_matched`、重送、停止、證據往返、/v1 全文） | 既有 Vitest＋Playwright 全數通過，斷言只因標籤文字調整而改，不刪除 | 全部 | 未實作 |
| A1 | 鍵盤可操作所有互動元件；Tabs 方向鍵 | `keyboard.spec.ts` 擴充 | C07 | 未實作 |
| A2 | Focus 清楚 | 既有非文字對比測試 | G11 | 未實作 |
| A3 | 表單有正確 label | `getByLabel` 取得所有欄位 | S01, C03 | 未實作 |
| A4 | 一般文字 4.5:1、UI 3:1 | `contrast.spec.ts` | 全部 | 未實作 |
| A5 | 狀態不只靠顏色 | Badge 文字必填；名次格線型 | G04, S08 | 未實作 |
| A6 | Loading／Empty／Error／Disabled 有呈現 | 以 fixture 製造錯誤（停止 serve、無向量、無模型） | G09, C04 | 未實作 |
| T1 | build、typecheck、lint 通過 | `npm run build`、`npm run lint` | — | 未實作 |
| T2 | Vitest、Playwright（Chromium＋Firefox）通過 | `npm test`、`npm run test:e2e` | — | 未實作 |
| T3 | 無新增 console error | 擷取腳本記錄（基準：0 筆） | — | 未實作 |
| T4 | 無未說明的依賴變更 | `package.json` diff（目標：0 新依賴） | — | 未實作 |
| T5 | Before／After 截圖 | 同一腳本、同一 fixture、同一尺寸 | — | Before 已完成 |

## 8. 交付物對照

| 題目要求 | 本輪狀態 | 位置 |
|---|---|---|
| 1 UI/UX Audit Report | 草案完成 | 本文 §2 |
| 2 Design System Specification | 草案完成 | §3 |
| 3 Prioritized Improvement Plan | 草案完成 | §6 |
| 4 Implementation Change Summary | 未開始（步驟 8 後） | — |
| 5 Acceptance Criteria Checklist | 候選完成，待確認 | §7 |
| 6 Before / After Screenshots | Before 完成（39 張），After 未開始 | `data/review/ui-audit-2026-11-27/baseline/`（Git 忽略） |
| 7 Test Results | 本輪無程式變更，未重跑測試 | — |
| 8 Known Issues & Limitations | 草案 | §0、§9 |

## 9. 決策（使用者 2026-11-27 確認：全部採用建議）

| ID | 問題 | 選項 | 建議 |
|---|---|---|---|
| D1 | 檢索結果與聊天「檢索」分頁的片段預覽，資料從哪來？ | (a) 後端在 `SearchHit`／`RankedChunk` **新增**選填欄位 `text`（或截斷的 `preview`），既有欄位不變；需更新 OpenAPI 與 pytest。(b) 前端對每列再呼叫 `/api/kb/{kb}/chunks/{id}`（3×N 次請求，k=20 時 60 次）。(c) 不顯示預覽，只顯示文件名稱＋頁碼 | **(a)**：加法變更、不影響既有客戶端；(b) 請求量大；(c) 無法達成 U2／U4 |
| D2 | 圓角 7→8／卡片 12、頁標 36→32，是否覆蓋 Phase 1.6 已審查的規格？ | 採用題目建議值／維持既有 7 px 與 36 px | 採用題目建議值，並在 Phase 1.6 文件加註「由本文件取代」 |
| D3 | 檢索除錯預設版面 | 對照表（預設）＋三欄切換／維持三欄只改列內容 | 對照表為預設 |
| D4 | 評估總覽與實驗比較的分工 | 依 E01 拆分／合併成一頁／維持 | 依 E01 拆分 |
| D5 | 「回答模式」控制項 | 目前 API 無此參數：(a) 本輪只做模型選擇，回答模式僅以結果 `basis` 呈現；(b) 另案設計後端參數 | (a)，後端參數另案 |
| D6 | 基準截圖是否進版控 | 維持 Git 忽略／挑選 4–6 張放 `docs/assets/ui-audit/` | 維持忽略；After 時挑代表性 before/after 對照入庫 |

## 10. 已知限制

- 審查者與後續實作者都是同一個 AI 工具；本文不等於獨立真人審查。
- 截圖只用合成資料，PDF、長片段、真實模型延遲下的版面未驗證（見 §0）。
- 未做使用者研究；「使用者影響」欄位是依任務推論，不是觀察結果。

## 11. 實作與驗收紀錄（步驟 8–12，2026-11-27）

分支 `feat/web-ui-design-system`，基於 `main` = `b0eea75`，**尚未提交**。沒有新增或升級任何依賴（`package.json`、`uv.lock` 未變）。

### 11.1 變更摘要

| 範圍 | 位置 | 內容 | 對應 Issue |
|---|---|---|---|
| API（D1，加法變更） | `src/ipas_hub/server.py`、`cli.py`、`web/openapi.json`、`web/src/api/schema.d.ts` | `RankedChunk`／`SearchHit` 新增 `text`（片段全文）；搜尋 API 與聊天 `retrieval` 事件都帶出。既有欄位、檢索邏輯、/v1 不變 | S06、C09 |
| Token 與元件 | `web/src/ui/tokens.css`、`ui.css`、`index.tsx` | §3 的 token；Button（4 variant × 2 size）、IconButton、Field、Card、Badge、Alert、Accordion、PageHeader、SectionHeader、Tabs／TabPanel、InfoTip（toggletip）、Skeleton、EmptyState、CopyableIdentifier；原生 select／input／textarea／checkbox／table 的基礎樣式 | G01–G06、G10、G12 |
| 樣式收斂 | `styles.css`、`pages/documents.css`、`pages/evaluation.css` | 色彩 token 移到 `tokens.css`；刪除各頁自訂的按鈕／輸入框樣式；修 `--ink`／`--soft` 未定義；主區程式焦點不畫外框 | G06、G07、G11、G12 |
| 工作台框架 | `WorkspaceShell.tsx`、`App.tsx` | 主題未選過時跟隨系統；工具列只留主題 IconButton；檢索除錯導覽優先選有向量的知識庫 | G08、S11 |
| 回答品質判讀 | `lib/chat.ts`（`reviewSegment`、`citationSummary`、`answerTone`） | 逐句歸類為通過／不一致／需確認／未核對；只有全部通過才是 success。只改畫面判讀，不改後端資料 | C01、C02 |
| 聊天頁 | `ChatPage.tsx`、`ChatTurn.tsx`、`CitationChecks.tsx`、`CitationPanel.tsx` | 執行（中性 Badge）／依據（後端原文）／引用核對（彙總 Badge）分開；不一致句加「驗證結果不一致，需進一步確認」（不用 ⚠，/v1 文字不變）；Composer（模型→問題→送出）；檢查器改 ARIA tabs、收合時讓出寬度；檢索分頁顯示文件·頁碼·預覽；只有被點的引用標記呈按下 | C01–C13 |
| 檢索除錯頁 | `SearchPage.tsx`、`SearchColumns.tsx`、`parts.tsx` | 有標籤的表單；知識庫選項：只有一份文件時「代碼 · 文件名稱」，多份時「代碼 · N 份文件」（使用者實測回報：原本「ipas · 初級科目 1 … 等 5 份」會被讀成某份文件有 5 份，已改）；摘要列（Embedding、服務方法、可複製的短索引 ID）；完整版本資訊收進 Accordion；預設「對照表」＋「三欄」tabs；名次格分「#N」「前 k 名外（候選池 #M）」「前 20 名外」「未命中（0 分）」，以文字＋線型區分；分數一律帶量尺；名次說明改 InfoTip；檢查器標題為文件·頁碼 | S01–S10 |
| 文件與證據頁 | `Overview.tsx`、`DocumentDetail.tsx`、`PageViewer.tsx`、`PagePanes.tsx`、`ChunkInspector.tsx` | PageHeader；索引 ID／SHA 可複製；PDF 狀態改 Badge；片段跳轉收進 Accordion；片段清單顯示文字預覽；PDF 缺檔訊息改白話＋「為什麼？」；載入改 Skeleton；錯誤改 Alert＋技術細節 | D01、D02、P01、P02、G09 |
| 評估頁 | `EvaluationWorkspace.tsx`、`EvaluationCharts.tsx`、`EvalPage.tsx` | 總覽＝效果量＋CI＋改善退步＋答對率；比較＝結果分布＋延遲＋權衡（不再重複兩張圖）；評估研究套 PageHeader、表頭中文化（英文放 title）；圖表文字 ≥ 12 px | E01–E04 |
| 測試 | `src/ui/tokens.test.ts`、`lib/chat.test.ts`、`pages/components.test.tsx`、`e2e/*.spec.ts`、`tests/test_api.py` | 新增 token 靜態檢查、品質判讀 4 種組合、綠色規則、對照表三種「沒出現」、CopyableIdentifier；e2e 改用 `data-chunk-id` 與 tabs，新增對照表、tabs 方向鍵、mis-cited 不得綠色的斷言；API 測試鎖 `text` 與片段全文一致 | 全部 |

### 11.2 測試結果（本機，2026-11-27）

| 項目 | 指令 | 結果 |
|---|---|---|
| Python lint／格式 | `uv run ruff check src tests`、`ruff format --check` | 通過 |
| OpenAPI 與程式一致 | `uv run python -m ipas_hub.cli openapi --check` | 通過 |
| pytest | `uv run pytest -q`（`--basetemp` 指向暫存區） | 235 passed、8 skipped（PostgreSQL 整合測試，沒有資料庫） |
| 前端型別 | `npm run typecheck` | 通過 |
| 前端 lint | `npx eslint .` | 通過 |
| Vitest | `npx vitest run` | 53 passed（原 43；新增 10） |
| build | `npm run build` | 通過；保留既有「chunk 大於 500 kB」提示（PDF.js，非本次新增） |
| Playwright | `npx playwright test`（Chromium＋Firefox） | **150 passed**（原 138；新增情境 12 項）。第一次跑 12 項失敗，原因與處理見 11.4 |
| Console error | 擷取腳本收集 39 張截圖期間的 console error | 0 筆（基準也是 0） |

### 11.3 驗收條件結果（對照 §7）

| # | 結果 | 證據／說明 |
|---|---|---|
| V1 | 通過 | 量測 8 個路由 `main` 內控制元件：一般 40 px、小尺寸 32 px；內嵌圖示按鈕（複製、說明）28 px、分頁 32 px 為刻意的小尺寸；表單元件圓角 8 px（分頁 6 px、說明鈕圓形）。基準為 19／28／34／36／40 px、0／5／7／9 px |
| V2 | 通過 | 量測無圓角 0 的 select／textarea；select 改自訂箭頭但保留原生元素 |
| V3 | 通過 | `tokens.test.ts`：所有 `var()` 有定義、頁面 CSS 不再定義控制項外觀 |
| V4 | 部分通過 | 主要按鈕改由 variant 決定，各頁只有一個 Primary（檢索、送出、開啟證據工作區、比較方法細節）；**沒有**自動計數測試 |
| V5 | 部分通過 | 淺色、深色各 13 個畫面截圖，`contrast.spec.ts` 淺深色全通過；**跟隨系統主題沒有自動測試**（Not Verified） |
| V6 | 通過 | `mobile.spec.ts` 375 px 7 個情境無水平溢出；1440 截圖檢視無重疊 |
| U1 | 通過 | 每頁 PageHeader 一句任務說明 |
| U2、U4 | 通過（合成資料） | 檢索與聊天檢索分頁先顯示文件·頁碼·內容；e2e 比對預覽與 API 全文。**真實 400 字片段的截斷效果未看**（Not Verified） |
| U3 | 部分通過 | 所有 ID 位置有複製鈕，完整值在 title／螢幕閱讀器文字；**沒有讀剪貼簿的 e2e**（Not Verified） |
| U5 | 通過 | 表單上方只有一行說明，規則在 InfoTip 與 Accordion |
| U6 | 通過 | 元件測試＋e2e `mis-cited-sentence`：`data-tone="warning"`、「1 句驗證不一致」、不一致提示；執行「完成」是中性 Badge |
| U7 | 通過 | 原有 138 項 e2e 斷言只因結構調整改選擇器（`data-chunk-id`、先切到「三欄」、先展開索引資訊），沒有刪除；跨欄高亮、候選池名次、`bm25_matched` 兩種說法、重送、停止、證據往返仍有測試 |
| A1 | 通過 | `keyboard.spec.ts`：Tab 走訪各頁、tabs 方向鍵（檢索檢視、證據檢查器）。測試的 Tab 走訪改為略過未選取分頁（ARIA tabs 用方向鍵到達） |
| A2、A4 | 通過 | 既有焦點框與文字／非文字對比測試淺深色全通過，新增「對照表＋說明開啟」狀態 |
| A3 | 通過 | 檢索、聊天、文件表單欄位皆以 `getByLabel`／`getByRole` 名稱取得 |
| A5 | 通過 | Badge 必有文字；名次格以文字＋實線／虛線／點線區分 |
| A6 | 部分通過 | Loading 改 Skeleton、空白改 EmptyState、錯誤改 Alert；聊天錯誤與停止有 e2e；**檢索／文件 API 錯誤狀態本輪沒在瀏覽器製造**（Not Verified） |
| T1–T3 | 通過 | 見 11.2 |
| T4 | 通過 | 無依賴變更 |
| T5 | 通過 | Before 39 張、After 39 張，同一腳本、同一 fixture、同一尺寸：`data/review/ui-audit-2026-11-27/{baseline,after}/`（Git 忽略） |

### 11.4 驗證中發現並修正的問題

- **e2e 第一次 12 項失敗（兩個瀏覽器各 6）**：① Tab 走訪測試把未選取分頁（`tabindex=-1`）當成到不了；改為依 ARIA tabs 慣例略過，方向鍵另有測試。② 評估研究頁 375 px 標題溢出：研究頁容器缺 `min-width: 0`，已修。③ 無向量知識庫測試找的是三欄的提示；對照表改顯示 Badge 與「無向量」名次格，測試同時檢查兩種檢視。
- **評估研究頁表格在 1280 px 變寬**：表格內距加大後，寬表出現捲動容器並進入 Tab 順序；內距改回 8 px。
- **主區焦點外框仍出現**：`main:focus` 權重低於全站 focus-visible 規則；提高權重後量測 8 頁皆無外框。

### 11.5 剩餘問題與限制

| 項目 | 狀態 |
|---|---|
| E02「每個研究區塊先給一句結論」 | **未做**。結論文字需要作者依評估文件確認，AI 不自行撰寫；本輪只做版型與表頭 |
| G06 間距刻度 | 新寫與改寫的 CSS 使用 token；`evaluation.css` 圖表內部仍有非刻度 px（圖表幾何），沒有自動檢查 |
| D01 | 片段跳轉改為每個知識庫卡片內的 Accordion（不是方案寫的頁面頂端一組），因為片段 ID 依知識庫而異 |
| S10 手機高度 | 375 px 對照表全頁約 4,500 px（基準三欄約 3,660 px），因為列出三種方法前 k 名的聯集；但每張卡片內可同時看到三種名次，比較不再需要上下對照 |
| 未驗證 | 真實索引與 PDF、真實模型、Safari／WebKit、實機觸控、螢幕閱讀器、hover 狀態對比、剪貼簿、跟隨系統主題 |
| 審查 | 實作者與審查者是同一個 AI 工具；需要使用者或獨立審查者檢視 before／after |
