<!--
title: 換成自己的資料
status: in-review
updated: 2026-11-18
-->

# 換成自己的資料

管線本身不綁定領域：解析、版本化索引、混合檢索、引用檢查與聊天端點對任何可擷取文字的 PDF 都一樣。iPAS 只是附帶的範例。換成自己的資料時，只需要改設定，不需要改程式：

| 要換的東西 | iPAS 範例的檔案 | 你的版本 |
|---|---|---|
| 文件來源：路徑、版本、SHA-256、（可選）下載網址、解析方式 | [examples/ipas/knowledge-base.no-errata.json](../examples/ipas/knowledge-base.no-errata.json) | 第 1 步建立 |
| 領域設定：助理角色、文件名稱、領域專屬規則 | [examples/ipas/profile.json](../examples/ipas/profile.json) | 第 3 步建立；不指定則用通用設定 |
| 聊天端點的路由：model 名稱對應到哪個庫、是否外搜、用哪個 profile | [config/rag-routes.json](../config/rag-routes.json) | 第 4 步，可選 |

iPAS 範例的完整說明見 [examples/ipas](../examples/ipas/README.md)。自己的 PDF 可先直接走下方 CPU 路徑。想先操作教材和聊天服務，請看 [iPAS 完整架設](setup.md)。

以下先用自己的可擷取文字 PDF 跑通「匯入 → 檢索 → 頁碼」，不需要 GPU、資料庫或外部服務。以下在 repo 根目錄的 Windows PowerShell 執行；需已安裝 uv。請先把一份可使用的 PDF 放在 `data/raw/my-docs/manual.pdf`。這是使用者自備輸入，不附範例原文。

## 1. 安裝並建立來源設定

```powershell
uv sync --locked
if ($LASTEXITCODE -ne 0) { throw '安裝失敗' }
$documentPath = 'data/raw/my-docs/manual.pdf'
if (-not (Test-Path -LiteralPath $documentPath)) { throw '請先放入自己的文字型 PDF' }
$documentHash = (Get-FileHash -LiteralPath $documentPath -Algorithm SHA256).Hash.ToLower()
$documentConfig = @{
  schema_version = 1
  knowledge_base = 'my-docs'
  chunk_size = 400
  chunk_stride = 300
  sources = @(@{
    id = 'manual'
    name = '我的文件'
    version = 'local-v1'
    pdf = $documentPath
    sha256 = $documentHash
    parser = 'pdf'
  })
}
$configPath = Join-Path (Get-Location) 'data/my-docs.config.json'
if (Test-Path -LiteralPath $configPath) { throw '設定已存在，請先檢查既有版本，不覆寫' }
[System.IO.File]::WriteAllText($configPath, ($documentConfig | ConvertTo-Json -Depth 5), (New-Object System.Text.UTF8Encoding($false)))
```

設定留在不進版控的 data/，不暴露自有文件名稱。`knowledge_base` 使用 1–64 個小寫英數字、底線或連字號，第一字須為英數字；同庫內每個來源 id 必須唯一。`version` 應填實際文件版本；有來源網址／取得日期可加入 `url`／`retrieved_at`。文件若可從固定的 https 網址取得，可在來源加 `download_url`（或在設定頂層加 `download_base`，接上 pdf 檔名），換電腦時用 `uv run python -m ipas_hub.cli fetch --config <設定檔>` 下載並核對雜湊；雜湊不符就不留下檔案，也不覆寫既有內容不同的檔案。新檔才計算新雜湊，不應用改雜湊掩蓋既有文件意外變動。

## 2. 建索引與檢索

```powershell
$indexOutput = uv run python -m ipas_hub.cli index --config data/my-docs.config.json
if ($LASTEXITCODE -ne 0) { throw '建索引失敗，請先檢查 PDF 與錯誤訊息' }
$documentIndex = ($indexOutput | ConvertFrom-Json).index
uv run python -m ipas_hub.cli search --index $documentIndex --kb my-docs --method bm25 --query '文件中想查的詞' --k 5
if ($LASTEXITCODE -ne 0) { throw '檢索失敗' }
```

將查詢改成文件中的實際內容。成功時 `knowledge_base` 為 my-docs，hits 的來源為 manual，`pdf_page` 對應 PDF 從 1 起算的頁序。人工開檔核對片段，找到頁碼不等於片段足以回答問題。無文字的 PDF 會建索引失敗；掃描檔應先另行 OCR，目前沒有內建流程。

## 3. 寫自己的 profile

profile 決定助理的角色描述與領域專屬規則；共用的證據規則（只用 evidence、逐句引用、不得捏造 id、依據不足就說）寫在 [prompts/answer.txt](../src/ipas_hub/prompts/answer.txt)，所有領域相同，不需要也不應該改。

| 欄位 | 用途 | iPAS 範例的值 |
|---|---|---|
| `intro` | 第一句系統提示：助理是誰、要做什麼 | 你是 iPAS AI 應用規劃師考試的備考輔助，依 evidence 解答 question。 |
| `document_description` | 告訴模型 textbook 類片段是什麼文件 | 官方學習指引 |
| `document_term` | 規則中稱呼這類文件的詞（例如「優先引用教材」） | 教材 |
| `extra_rules` | 領域專屬規則，接在共用規則第 6 條之後編號；可為空清單 | 不要聲稱找到實際命題出處。 |

```powershell
$profileConfig = @{
  intro = '你是公司內規問答助理，依 evidence 回答 question。'
  document_description = '公司內部規章'
  document_term = '規章'
  extra_rules = @('規章未寫明的事項，請建議洽詢人資，不要自行推定。')
}
[System.IO.File]::WriteAllText((Join-Path (Get-Location) 'data/my-docs.profile.json'), ($profileConfig | ConvertTo-Json), (New-Object System.Text.UTF8Encoding($false)))
```

欄位必須剛好是這四個；缺欄位、多欄位或空字串會在啟動時被拒。改 profile 會改變送給模型的提示，執行紀錄中的 `prompt_sha256` 也會跟著改變，比較結果時要分開統計。

## 4. 可選：向量、生成與介面

混合檢索先依 [新手手冊](setup.md) 安裝 embeddings 與下載模型，再重建索引：

```powershell
$indexOutput = uv run python -m ipas_hub.cli index --config data/my-docs.config.json --embedding-model BAAI/bge-m3
if ($LASTEXITCODE -ne 0) { throw '向量索引建立失敗' }
$documentIndex = ($indexOutput | ConvertFrom-Json).index
uv run python -m ipas_hub.cli search --index $documentIndex --kb my-docs --method hybrid --query '文件中想查的問題'
```

需先完成本機 LLM 設定並確認服務可用，才執行以下生成／介面命令。`LLM_MODEL` 必須與端點提供的模型名稱一致；既有 Compose 預設名稱是 qwen3-vl-8b-fp8。改用其他 OpenAI 相容端點時的 `LLM_BASE_URL`、`LLM_API_KEY`、`LLM_ALLOW_REMOTE` 見 [.env.example](../.env.example)。

```powershell
$env:LLM_MODEL = 'qwen3-vl-8b-fp8'
uv run python -m ipas_hub.cli ask --index $documentIndex --kb my-docs --web none --profile data/my-docs.profile.json --query '文件中想查的問題' --format text
# 另開終端機時需重新設定 documentIndex 為上述回傳的 index.json 路徑
uv run --extra serve python -m ipas_hub.cli serve --index $documentIndex --kb my-docs --web none --profile data/my-docs.profile.json --served-name my-docs --port 8102
```

8102 是本例獨立端點，避免占用既有 8100；serve 會持續運作，Ctrl+C 停止。用 OpenAI 相容客戶端連 `http://127.0.0.1:8102/v1`、模型名稱 my-docs。既有 AnythingLLM 多工作區共用 Base URL 時，不應任意改它；改為把索引載入 pg（建索引時加 `--to-pg`），在路由設定加入一筆，再用 `serve --store pg --routes <路由檔>` 啟動：

```json
{
  "rag": {"knowledge_base": "ipas", "web": "wikipedia", "profile": "examples/ipas/profile.json"},
  "my-docs": {"knowledge_base": "my-docs", "web": "none", "profile": "data/my-docs.profile.json"}
}
```

聊天介面選 model `my-docs` 就只查 my-docs 庫；未設定的 model 名稱一律拒絕。使用 `--routes` 時，profile 寫在路由裡，不另加 `--profile`。

可參考[勞基法分庫案例](internal/project/examples/labor-law.md)的重現步驟與測試結果。

用 Docker Compose 的 serve 容器時，把自訂路由檔與 profile 放在唯讀掛入的 `config/`，並同步路由內的 profile 路徑。第一次在 `.env` 設定或變更 `RAG_ROUTES=config/<路由檔>` 後，執行 `docker compose --profile serve up -d serve` 套用容器設定，再用 [模型清單](setup.md#方法-a全部用-docker-啟動建議)確認 `my-docs` 已列出。自訂設定若含非公開文件名稱或業務規則，請留在本機。

換領域後的回答品質需要用自己的題目驗證；測試只證明管線與設定正確，不代表新領域已驗收。外搜先關閉，模型仍只能依提供證據回答。PDF、索引和含片段的執行紀錄都保留在 data/，測試題及預期答案應另外存放，不能加入檢索文件。

## 5. 版本更新與驗證

更新文件時保留舊 PDF 與設定，使用新路徑、版本及雜湊建新索引；不要覆蓋舊檔後期待舊引用仍可用。file 模式明確指定 index.json；pg 模式可固定 index_id，`--kb` 只決定庫範圍。serve 在啟動時選定索引，載入新版本後要重啟才使用新版本。

本輪只核對命令與程式契約、執行現有合成測試；未替使用者放入真實新文件或重新下載模型。後續需對自己的文件實際檢查：文字是否完整、頁碼是否正確、有依據題是否回答、庫外題是否合理拒答。
