<!--
title: RAG 可觀測性 Phase 1.5 高保真原型與設計比較
status: in-review
updated: 2026-11-25
-->

# RAG 可觀測性 Phase 1.5 高保真原型與設計比較

保留此版為三案歷史比較。使用者已選定 B，隔離入口和重做腳本目前指向 [Phase 1.6 統一藍色工作台](rag_observability_blue_workspace.md)。本頁所列的 Phase 1.5 截圖仍在原位置。

## 檢視方式

使用開發伺服器 [隔離原型](http://127.0.0.1:5173/prototypes/rag-observability/)。可直接開啟 [A · Minimal Engineering](http://127.0.0.1:5173/prototypes/rag-observability/#/overview?design=a)、[B · Analytics Workspace](http://127.0.0.1:5173/prototypes/rag-observability/#/overview?design=b)、[C · Research Workspace](http://127.0.0.1:5173/prototypes/rag-observability/#/overview?design=c)、[實驗比較](http://127.0.0.1:5173/prototypes/rag-observability/#/compare?design=b)或[證據工作區](http://127.0.0.1:5173/prototypes/rag-observability/#/evidence?design=b)。

若本機 Vite 已關閉，在 repo 根目錄執行 `npm.cmd --prefix web run dev`。隔離入口位於 [web/prototypes/rag-observability](../../../../web/prototypes/rag-observability)，使用現有 Vite 開發伺服器。正式入口與 build 可獨立使用。原型的「文件」「聊天」連到原有頁面。分析、診斷和 PDF 操作都在自己的 URL 下。這輪頁面未接即時查詢，免啟後端即可檢視。

本機截圖可從[完整畫廊](../../../../data/review/rag-visual-phase-1-5/index.html)開啟，或並排看 [A](../../../../data/review/rag-visual-phase-1-5/a-overview-1440-light.png) · [B](../../../../data/review/rag-visual-phase-1-5/b-overview-1440-light.png) · [C](../../../../data/review/rag-visual-phase-1-5/c-overview-1440-light.png) · [原畫面](../../../../data/review/rag-visual-phase-1-5/before-eval-1440-light.png) · [B 的頂部導航](../../../../data/review/rag-visual-phase-1-5/b-overview-top-nav-1440-light.png)。截圖放在忽略的本機 `data/review/`。原型和驗證腳本可重新產生。操作與驗證結果見[瀏覽器驗證紀錄](../validation/2026-11-25-rag-visual-prototype.md)。

三案任務相同。從預設 248 題找混合與 BM25 的答對率差，判斷 CI 與答錯／拒答取捨，切到 243 題檢驗版本脈絡，再進診斷與合成證據、核對引用狀態與原頁，最後返回原分析範圍。設計、資料版、版面與主題隨 URL 保存。預設淺色、繁中、桌面側欄。設計選擇器和導覽模式選擇器是評審控制項。

產品決策以 [brief](../brief.md) 及本輪使用者確認為準。先前 Discovery 的 243 題預設是當時提案。此次採用 **修正後 248 題**，其中 225 題沿用，23 題修正切題後補跑。原始 243 題保留為歷史版本。兩者共用大量結果，不構成獨立完整重跑的時間序列。各頁只在選定版本內比較方法。數據與 PDF 用法分別來自 [已版控彙總](../../../../examples/ipas/eval/heldout-summary-2026-11-18.json)、[評估證據](../../../evaluation.md)及[自製 PDF fixture](../../../../web/prototypes/rag-observability/fixture.ts)。

## 三案的高保真差異

| 方向 | 首屏安排與設計分析 | UX 優點 | UX 取捨 |
|---|---|---|---|
| **A · Minimal Engineering** | 霜白側欄與大字級差值。先見三方法答對率，右邊疊放兩條配對 CI。用分隔線組成第二列的結果與延遲，幾乎沒有外框。延用概念圖的大字、左寬右窄與行列對齊 | 最快讀單一結論。美術密度低，維護成本小，常用操作容易找到 | 讀者容易先被答對率錨定。需要繼續往下看多項結果與延遲取捨 |
| **B · Analytics Workspace** | 以淡靛色摘要條收束重點。首列並排 CI 與可點結果分布，第二列才呈現準確率與延遲。比較視圖用同一網格和底色。以獨立面板保住四組圖表較一致的讀取邊界 | 適合工程師從品質差異找下一步。先看到答錯與拒答消長，便於對照延遲，切換類別立即顯示三個題數 | 面板較密，中寬雙欄須看字級和 CI 標籤。來源設定需展開或捲動 |
| **C · Research Workspace** | 米白底、深青、襯線標題、細規線。配對 CI 橫跨主欄，右邊常駐資料、樣本、補跑與方法。後續資料以研究報告節奏排列 | 最適合核對估計方法、母體和來源。能在閱讀 CI 時同時審查 225／23 來源 | 首次訪客較容易停在方法細節；手機會把來源移到主圖之後，摘要仍保留版本限制 |

五張 ImageGen 構圖稿只用於檢視層級、編排與表面。A 取開放式準確率條圖，B 取左右分析區及分類圖例，C 取 forest plot 與來源右欄。比較頁取固定基準及雙欄分析，證據頁取紙面為主、回答在側的並排。生成稿中的示意數值、方法名稱、控制項與識別碼均未用作資料。共同圖表、互動與所有數值都以實際瀏覽器原型為準。

## 比較與證據設計

- **實驗比較。** 在同一資料版固定 BM25。把向量及混合的成對區間畫在同一帶零線的百分點刻度。數值直接顯示含零狀態。回答結果五類可用圖例按鈕高亮，選擇後讀各方法題數。檢索 ms 和生成 s 各有自己的 p50／p95 刻度及精確標籤，未把分位數加總。原始數字與完整表展開閱讀。
- **診斷。** 維持資料範圍、表達改善／退步／相同的計數。無原始映射時說明歷史逐題缺口，使用者再主動開啟合成示範。即時實測能力在正式產品的現有檢索頁，本輪原型不調用。
- **證據工作區。** 使用自行撰寫的兩頁 PDF Blob。左側原頁 PDF 由 PDF.js 繪製。右側回答、引用 1／2、片段 ID、版本、對位狀態及部分支持原因會隨選擇切換。實體頁序與頁標並列，可開同一 Blob 的原始頁。返回診斷時焦點回到開啟示範的連結，接著可返回原本比較篩選與捲動位置。窄版先顯示詢問與引用控制，使用「查看標亮原頁」可跳到 PDF。

## Design Tokens 與元件規格

以下為實際套用值。其餘 token 以 [prototype.css](../../../../web/prototypes/rag-observability/prototype.css) 為完整來源。畫面方向決定 token，圖表資料和元件共用。

| Token | A 淺／暗 | B 淺／暗 | C 淺／暗 |
|---|---|---|---|
| 畫布 | `#f8fafc`／`#111923` | `#f2f4fb`／`#17192b` | `#f5f3ea`／`#171f1b` |
| 表面 | `#ffffff`／`#182433` | `#ffffff`／`#20243c` | `#fcfaf4`／`#1c2821` |
| 導覽 | `#edf2f8`／`#101925` | `#e8edf8`／`#15182b` | `#eeece1`／`#141c17` |
| 主要文字 | `#142335`／`#ecf2fa` | `#1a2451`／`#f1effe` | `#182e2b`／`#edf4ea` |
| 次要文字 | `#506177`／`#b1c0d4` | `#4e597e`／`#c0c3de` | `#4c6159`／`#b9cbbe` |
| 動作與選取文字 | `#2458a8`／`#abc9fc` | `#43379a`／`#d1c7ff` | `#176154`／`#a5dfc6` |
| 鍵盤 focus | `#1358c2`／`#c3d7ff` | `#4e41ad`／`#ded5ff` | `#166c59`／`#c4edd9` |
| 方法色 BM25／向量／混合 | 淺 `#61758e`／`#5261a3`／`#2058af`，暗 `#9dabc0`／`#a9a6ef`／`#80adf4` | 淺 `#68779a`／`#7661ab`／`#4739a4`，暗 `#a7b5cc`／`#b7a3ee`／`#c6baff` | 淺 `#61766f`／`#4d7478`／`#1d6a54`，暗 `#a3b5ad`／`#a2c6d0`／`#8fceb3` |
| Sidebar、圓角、標題 | 216／7／42 px | 224／10／36 px | 232／4／41 px |

| 共用規格 | 實際值與行為 |
|---|---|
| 字級 | 正文 15 px，行高 1.55。次標 20 px，手機 18 px。說明 13 px。緊湊軸標 11～12 px，與較大的直接數字並用。手機頁標 32 px。A 的重點數字 43～74 px，B 38～56 px，C 37～52 px |
| 中英混排與數字 | 本機 Inter／Segoe UI／system-ui 與 Noto Sans TC／微軟正黑體 fallback。C 標題用 Georgia／Noto Serif TC／新細明體。資料值 tabular figures，ID 與 SHA 可換行的系統等寬字。語系為 zh-Hant，核心導航與模型標籤集中，完整字串抽取及英語切換留給 P1 |
| 網格與留白 | 內容最大 1416 px 含內距。主欄左右 `clamp(22px, 3vw, 52px)`，手機 17 px。共用間距以 4／8／12／16／24／32 px 為主，圖表欄距依版型 14～36 px。A 首列 1.15:0.85。B 首列 1.12:1、次列 0.85:1.15。C 資料右欄 245 px，平板 205 px |
| 表面階層 | 畫布、原生操作表面、選取表面、內容分隔線。A 以分隔線為主，B 有單層分析面板，C 以邊注與規線。PDF 頁面本身維持淺色 |
| 回答結果色 | 答對色依方向。答錯／依據不足／未給選項／錯誤共用淺色 `#a45140`／`#b07b28`／`#8462a3`／`#536071`，暗色 `#dc927e`／`#dfb76c`／`#c0a2e0`／`#bac1cc`。有標籤、數字、可操作圖例與可讀表格。方法另用方、菱、圓及文字辨識 |
| 語意狀態 | 直接支持用 `#1c624b` / `#e4f3eb`，部分支持用 `#754814` / `#faedd8`。暗色分別為 `#aee9cc` / `#25493e` 與 `#ffdb9f` / `#493728`。合成示範有明確文字標記 |
| 互動狀態 | 一般控制 36～43 px 高。緊湊圖例 28 px。Hover 以底色或底線回饋。選取使用明確的 `aria-pressed` 或 `aria-current`。鍵盤 focus 2 px 實線、3 px offset。選擇器、按鈕和 disclosure 可用原生鍵盤操作 |
| 斷點 | 1250 px 以下改延遲密度。1024 px 以下主導覽放頂部。740 px 以下證據變單欄。660 px 以下圖表變單欄、控制項可換行。370 px 以下調整圖表留欄 |

## Before／After 與競品差異

| 最常見的任務 | 既有畫面 | 原型 |
|---|---|---|
| 判斷混合是否值得選 | `#/eval` 同頁閱讀六個研究區塊，前段有 243／248 寬表與段落式 CI | 預設釘住修正後 248 題，能帶同一版本進比較；CI 有零線，拒答／答錯與延遲分別有圖、數字和來源 |
| 由指標走到查證 | 評估、檢索與聊天各自獨立，原頁定位依選中片段或引用 | 下一步直接進診斷，明示資料可追溯性，試走 PDF 並返回相同範圍 |
| 導覽順位 | 原畫面用頂部導覽，低占寬但各目的並列 | 側欄常駐五項任務，減少桌面垂直空間佔用。頂部方案讓圖表多出 216～232 px 寬，但多一列導覽高度。平板與手機採頂部排列，不強迫縮窄圖表 |

Linear 的導覽密度與 Vercel 的 token 分層作為 A 的參照，本案把 BM25、母體與比較綁在同一頁。Langfuse 和 Phoenix 的資料集優先、固定基準和細節進入法提供 B 的互動參照，本案關注三分支與 PDF 來源，避免因未取得逐題映射而出現假 trace。C 借用研究圖表中的效應點、區間、零線與灰階可辨性，圖上只顯示保留題成對結果。無障礙審查採用 WCAG 2.2 作設計目標。這些是模式取用，沒有做競品任務速度或可用性的實測比較。[Linear](https://linear.app/now/how-we-redesigned-the-linear-ui) · [Geist](https://vercel.com/geist/introduction) · [Langfuse](https://langfuse.com/changelog/2024-11-18-dataset-runs-comparison-view) · [Phoenix](https://arize.com/docs/phoenix/datasets-and-experiments/how-to-experiments/running-experiments) · [Cochrane 圖表指引](https://training.cochrane.org/handbook/current/graph-recommendations) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)。

## 評估與建議

下列為 AI 依相同任務和畫面所作的啟發式自評。每項 1～5 分，乘使用者提供權重後相加。沒有真人可用性樣本。

| 方向 | 資訊可讀 25% | 任務效率 25% | 視覺品質 20% | 資料判讀 15% | 可及性 10% | 維護性 5% | 加權／5 |
|---|---:|---:|---:|---:|---:|---:|---:|
| A | 4.5 | 4.5 | 4.5 | 4.0 | 4.5 | 5.0 | **4.45** |
| B | 4.5 | 5.0 | 4.5 | 4.5 | 4.5 | 4.0 | **4.60** |
| C | 4.0 | 4.0 | 4.5 | 5.0 | 4.0 | 4.0 | **4.25** |

**推薦 B 的總覽與桌面側欄**。目標工程師一開始就能同時看到 CI、答案分布及下一步，最符合這次要比較品質與代價的任務。A 是較簡潔的替代方案，C 的資料方法欄可作為實驗詳頁的一個方向。選版以實際瀏覽器原型為準。

## 選版後的正式實作候選

| 正式位置 | 可能的變更與邊界 |
|---|---|
| `web/src/App.tsx`、`lib/route.ts` | 接正式任務導航，保留既有 hash。對照原型 `readScope`／`scopeLink` 寫一份專案內路由，不將評審控制加入產品 |
| `web/src/pages/EvalPage.tsx`、`lib/evalData.ts` | 將總覽、比較與方法拆分，攜帶 dataset scope，逐項驗證空值與 schema 欄位。維持原始 JSON 和統計口徑 |
| `web/src/styles.css`、擬新增 `web/src/components/eval/` | 只採使用者選定的 token 與實驗圖表。共用讀法、色票、版本選擇和精確值表 |
| `web/src/pages/SearchPage.tsx`、`PagePanes.tsx`、`ChunkInspector.tsx`、`CitationPanel.tsx` | 在目前 API 之上銜接正式診斷與證據。保留 PDF 狀態與版本檢查，把焦點交還給開啟者。原型 fixture 不進正式產品 |
| 既有 Vitest 與待規劃的瀏覽器測試 | 驗證舊路由、最新與歷史數字、SSE、PDF、錯誤狀態及窄版。後端契約與正式 CI 採既有流程 |

本輪為設計審查。正式範圍與 Discovery 的候選 AC 仍待選版後確認。[Discovery 規劃](rag_observability_ux_redesign.md)。
