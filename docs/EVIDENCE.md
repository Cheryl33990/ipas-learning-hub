<!--
title: 主張與證據對照
status: in-review
updated: 2026-11-27
-->

# 主張與證據對照

專案主張對應的程式與測試。Python 測試名稱都在 [tests/](../tests/)，可用 `uv run pytest -k <名稱>` 單獨執行；網頁介面的測試在 [web/src](../web/src/)（Vitest）與 [web/e2e](../web/e2e/)（Playwright），見「網頁介面」一節。

## 一句話

本機 RAG 管線會核對引用 ID，讓 PDF 引用可回查文件版本、索引與頁面。不存在的引用修正一次後仍無效就拒絕。有依據的回答若包含未引用句，會保留該句並顯示警告，選項答案行除外。

## 資料可追溯

| 主張 | 證據 |
|---|---|
| 索引 ID 是內容雜湊；任何片段被改過就拒絕載入 | `knowledge.py`；`test_modified_index_is_rejected`、demo `tampered-index` |
| 建索引前核對 PDF 的 SHA-256；勘誤沒套上就失敗，沒有勘誤檔則明確記為未套用 | `test_build_records_patches_and_fails_if_patch_does_not_apply`、`test_source_without_errata_file_is_indexed_and_marked_not_applied` |
| 向量檔與索引記錄的維度、雜湊必須一致；查詢模型 revision 必須相同 | `test_vector_artifact_mismatch_and_missing_model_are_rejected` |
| 載入 PostgreSQL 後讀回的內容與檔案索引逐位元一致；資料列被改過或不完整就拒絕 | `pgstore.py`；`test_rows_rebuild_the_identical_index_and_vectors`、`test_tampered_or_partial_rows_are_rejected`、`test_db_rows_changed_after_loading_are_rejected`¹ |
| 引用顯示的是 PDF 實際頁序，即使有頁面沒有頁碼也不會錯位 | `test_read_pages_keeps_pdf_page_order_even_when_unlabelled_pages_are_skipped`、`test_generic_pdf_keeps_numbered_pages_without_ipas_footer` |
| `fetch` 只用 https 下載，雜湊不符就不留下檔案，也不覆寫既有內容不同的檔案 | `fetch.py`；`test_hash_mismatch_leaves_no_file`、`test_existing_file_with_other_content_is_never_overwritten`、`test_plain_http_and_missing_url_are_rejected`、`test_target_outside_data_is_rejected` |
| 輸出原文的路徑不能跳出 `data/`（原文不進版控） | `test_original_text_outputs_cannot_escape_data_directory`、`test_cli_search_persists_run_only_under_data` |

## 檢索

| 主張 | 證據 |
|---|---|
| 中文以字元二元組斷詞，英數字整詞，BM25 偏好罕見詞 | `text.py`、`bm25.py`；`test_tokenize_cjk_bigrams_and_lowercased_words`、`test_bm25_ranks_document_with_rare_query_term_first` |
| 混合檢索以 RRF 融合 BM25 與向量排名，不直接相加兩種分數 | `knowledge.py:KnowledgeBase.search`；`test_hybrid_retrieval_routes_to_matching_vector_and_lexical_source` |
| BM25 分支不回傳分數為 0 的片段；切塊不跨頁。向量分支仍回傳最近候選，沒有相似度拒答門檻 | `test_cross_subject_search_returns_correct_source_and_no_zero_score_hits`、`test_chunks_never_cross_pages_and_cover_whole_page`；`knowledge.py:KnowledgeBase.search` |
| 檔案索引與 pgvector 的向量排名相同 | `test_db_vector_ranking_matches_the_file_index`¹ |
| 索引沒有向量時，預設的混合檢索退回 BM25 並告知；明確指定向量則直接失敗 | `test_default_hybrid_falls_back_to_bm25_with_a_notice_when_index_has_no_vectors`、`test_explicit_vector_method_on_index_without_vectors_still_fails` |

## 生成與引用

| 主張 | 證據 |
|---|---|
| 沒有檢索到任何依據時不呼叫模型，直接回報依據不足 | `test_no_evidence_does_not_call_model`、demo `out-of-scope` |
| 模型引用不存在的片段時，退回修正一次；仍錯就拒絕顯示為有依據的回答 | `rag.py:answer`；`test_invented_or_missing_citations_are_rejected_after_one_repair`、`test_repair_feedback_names_the_bad_id_and_good_retry_is_accepted`、demo `repaired-citation`、`fabricated-citation` |
| 模型少寫片段序號時，只對應到唯一教材片段才由程式補全並記錄；同頁多段或外部來源不補 | `rag.py:complete_chunk_ids`；`test_citation_missing_chunk_index_is_completed_when_unique_and_recorded`、`test_ambiguous_citation_without_chunk_index_is_still_rejected`、`test_external_ids_are_not_completed` |
| 來源類型與標記由程式依片段資料決定，不採信模型自稱的來源 | `test_sources_are_labelled_by_program_not_by_model`、`test_ids_the_model_writes_inside_text_are_removed` |
| 句子中的數字、英文術語不在被引用片段中時標 ⚠；只是提示，不拒答 | `test_missing_english_term_is_flagged_but_not_rejected`、`test_low_chinese_overlap_is_flagged_and_uncited_segments_are_not_checked`、demo `mis-cited-sentence` |
| 開啟核對時，模型逐句判斷引用片段是否直接支持該句，不支持或部分支持標 ⚠，只標示不改寫回答；呼叫失敗或漏句標為未核對，不當作通過；未引用的句子不送核對；`ask`／`serve` 預設開啟，評估流程不使用 | `rag.py:verify_segments`；`test_unsupported_and_partial_verdicts_are_recorded_and_shown_but_answer_is_unchanged`、`test_failed_or_incomplete_verification_is_shown_as_unverified_not_as_passing`、`test_verifier_sees_only_cited_sentences_with_their_own_evidence`、`test_ask_turns_verification_on_from_args`；合成負例結果見 [評估](evaluation.md#模型逐句核對引用2026-11-18) |
| 有依據的回答中，沒有引用的句子（「答案：X」選項行除外）標 ⚠「此句沒有引用，未經核對」；句子寫「依外部資料」卻沒有外部引用（例如外搜關閉時）另標 ⚠；只警告不改寫，依據不足的說明句不警告 | `rag.py:provenance_warnings`；`test_uncited_sentence_in_supported_answer_is_warned_but_choice_line_is_not`、`test_claiming_external_basis_without_an_external_citation_is_warned`、`test_external_claim_backed_by_an_external_citation_is_not_warned`、`test_insufficient_explanations_are_not_warned_as_uncited`；真實案例見 [評估](evaluation.md#凍結測試集的回答層試跑2026-11-19) |
| 題目沒有 (A)(B) 選項時，模型多寫的「答案：X」由程式移除並記錄在 `removed_choice`；選擇題保留答案 | `rag.py:drop_unasked_choice`；`test_choice_written_for_a_question_without_options_is_removed_and_recorded`、`test_choice_inside_a_sentence_is_stripped_but_the_sentence_is_kept`、`test_multiple_choice_question_keeps_its_answer` |
| 輸出明寫「字詞核對，非語意驗證」，不把結構檢查包裝成正確性保證 | `test_valid_response_is_labelled_as_structural_not_semantic_verification` |
| 題目與證據在 prompt 中標為資料而非指令（降低提示注入風險） | `test_prompt_marks_question_and_evidence_as_data` |
| 維基來源標示 CC BY-SA 4.0 與授權連結，並註明句子經模型改寫；只用教材時不出現 | `test_wikipedia_sources_carry_license_and_modification_notice`、`test_textbook_only_answer_has_no_wikipedia_notice` |
| 外部搜尋（維基百科）會固定版本、跳過消歧義頁；搜尋失敗時仍用教材回答並記錄錯誤 | `test_wikipedia_parses_variant_title_and_pins_revision`、`test_wikipedia_skips_disambiguation_and_unrelated_pages`、`test_ask_records_web_failure_and_still_answers_from_textbook` |

## 換領域

| 主張 | 證據 |
|---|---|
| 證據規則所有領域共用，助理角色與領域規則來自 profile；iPAS profile 組出的 prompt 與抽出前逐字相同（雜湊比對） | `profile.py`；`test_ipas_profile_reproduces_the_previous_prompt_exactly` |
| 未指定 profile 時使用通用設定，不含 iPAS 身份或考試規則 | `test_default_profile_has_no_exam_identity_but_keeps_the_evidence_contract`、`test_missing_profile_path_means_default` |
| profile 欄位不齊、多欄或空值會被拒；路徑不能跳出專案目錄 | `test_profile_with_bad_fields_is_rejected`、`test_profile_missing_a_field_is_rejected`、`test_profile_path_cannot_escape_root` |
| 實際送給模型的是 profile 組好的提示，且執行紀錄保存其雜湊 | `test_answer_sends_the_given_prompt_and_records_its_hash`、`test_demo_uses_the_ipas_profile` |

## 評估

切塊／embedding 的獨立探索見 [檢索實驗](retrieval-experiments.md)。`tests/test_retrieval_eval.py` 驗證頁面去重但保留排名成本、無答案分母、模型前綴、四種視窗覆蓋、實驗版本（含 Python／套件版本）與續跑隔離；2026-11-19 起另驗證同頁但未取回支持原文不算證據、跨片段覆蓋與單片段完整的區分、必須合併／等價替代的需求、partial 不計分、引文須逐字存在、固定字元預算，以及重用向量前的片段／模型／雜湊核對；其中替身模型只驗證評估器行為，不證明模型品質。

| 主張 | 證據 |
|---|---|
| 保留題依設定讀取，試題檔 SHA-256 不符就拒絕，排除開發期間用過的題號 | `exam_eval.py`；`test_cases_skip_excluded_numbers_and_keep_official_answers`、`test_changed_exam_file_is_rejected` |
| 每題每方法一筆結果、可中斷續跑且不重跑，方法順序逐題輪換 | `test_batch_records_each_method_and_resumes_without_repeating`、`test_method_order_rotates_between_questions` |
| 彙總要求各方法題目一致，報答對／答錯／依據不足／錯誤、延遲 p50／p95 與成對 bootstrap 信賴區間；報告不含題目原文 | `test_summary_counts_outcomes_latency_and_paired_changes`、`test_summary_rejects_methods_with_different_questions`、`test_report_is_markdown_without_question_text` |

## 服務與邊界

| 主張 | 證據 |
|---|---|
| 服務預設只綁 127.0.0.1，提供 OpenAI 相容端點，可直接接 AnythingLLM；只有指定 `--host` 才改綁（Compose 的 serve 容器用 0.0.0.0，主機端埠號限制在 127.0.0.1） | `server.py`、`compose.yaml`；`test_http_server_binds_loopback_and_serves_models_chat_and_stream`、`test_server_binds_loopback_by_default_and_another_address_only_when_asked`、`test_serve_command_defaults_to_loopback_host` |
| 用 model 名稱路由到指定的知識庫與外搜政策；未設定的名稱一律拒絕 | `test_http_model_routing_streaming_unknown_models_and_scoped_files`、`test_invalid_routes_rejected_before_loading` |
| 資料庫查詢必須明確指定知識庫，向量查詢不會跨到其他索引 | `test_knowledge_bases_are_explicit_and_vector_queries_stay_in_the_selected_index`¹、`test_pg_cli_routes_explicit_knowledge_base_and_rejects_ambiguity`¹ |
| PDF 只提供白名單內、且與索引記錄版本相符的檔案 | `test_only_listed_files_are_served_read_only`、`test_served_files_must_match_the_indexed_version` |
| 模型失敗時顯示警告而非假裝成回答 | `test_failures_are_shown_as_a_warning_not_as_an_answer` |
| FastAPI 版的 `/v1` 串流資料事件與原本相同，生成期間只送 SSE 註解；不把請求內容或存取紀錄寫進 log | `test_v1_stream_sends_keepalive_comments_while_waiting_and_the_same_data_events`、`test_request_content_is_not_written_to_logs`；`tests/test_server.py` 原有測試未修改 |
| 觀測 API 回傳文件版本／雜湊／勘誤、每頁片段的字元範圍與重疊，以及與 `search()` 一致的 BM25／向量／RRF 排名；未知 kb、不存在的片段、頁碼超出範圍都明確回報 | `tests/test_api.py`；`test_observability_api_serves_pg_store_like_the_file_index`¹ |
| `search()` 重構為三分支後回傳值與排序不變 | `test_search_ranking_is_unchanged_by_the_branch_refactor`、`test_search_result_fields_are_unchanged_by_the_branch_refactor`（重構前以舊程式錄下期望值） |
| `/api/chat` 先送未檢查的草稿，第一次不合格時送 `retry`，最後的 `final` 文字與 `/v1` 相同；失敗以 `error` 結束 | `test_cli_chat_stream_drafts_then_checks_and_final_text_matches_v1`、`test_chat_stream_reports_failures_as_error_event_and_rejects_unknown_model`、`test_chat_json_stream_returns_the_same_shape_as_chat_json` |
| `web/openapi.json` 與程式一致 | `test_committed_openapi_schema_matches_the_code`；CI 執行 `cli openapi --check` |
| 預設只連本機 LLM；遠端端點必須明確開啟且使用 HTTPS | `llm.py`；`test_remote_endpoint_needs_explicit_opt_in_and_https`、`test_local_vllm_request_shape_and_no_key_by_default` |

¹ 需要 PostgreSQL＋pgvector。本機未設定 `PG_TEST_DSN` 時會略過；CI 以 pgvector service container 執行。

## 網頁介面

Vitest 測前端邏輯與元件（`cd web && npm test`）；Playwright 用 [合成 serve](../web/e2e/fixture_server.py)（demo 索引＋照情境腳本回覆的替身模型，走正式的串流與核對流程）在 Chromium 與 Firefox 跑真瀏覽器（`npm run test:e2e`）。兩者都在 CI 執行。

| 主張 | 證據 |
|---|---|
| 草稿只標「未經檢查」，永不與「有依據」狀態同時出現；`final` 取代草稿，`retry`／錯誤丟棄草稿 | `components.test.tsx`「chat turn rendering」；`chat.spec.ts` 六種情境全程監看 DOM |
| 回答句的 ⚠ 措辭與 `/v1` 相同，並顯示依據與修正次數 | `components.test.tsx`「marks each problem sentence with ⚠ and the same wording as /v1」；pytest 另鎖前後端措辭一致 |
| 串流超過 40 秒沒有任何資料（含心跳）就以失敗結束；上游中途斷線回報「串流在完成前中斷」 | `api/chat.test.ts`；`chat.spec.ts`「upstream drop mid-stream」 |
| SSE 不論怎麼切分都解析出相同事件 | `lib/chat.test.ts`「SseParser」 |
| 檢索除錯頁三欄順序等於 API 回應，「僅 BM25／僅 向量」依 RRF 候選池（各分支前 20 名）判定，不只看前 k 名 | `eval.test.ts`「judges single-branch chunks by the RRF pool」、`components.test.tsx`「retrieval debug columns」；`search.spec.ts` |
| 檢索結果顯示所用資料的索引 ID、embedding revision 與維度 | `components.test.tsx`「shows the full index id and embedding revision」；`search.spec.ts` |
| PDF 文字層對位分精確／近似／無法對位，對不上時明寫而不猜 | `lib.test.ts`「pdfMatch」「segments」 |
| 評估頁數字來自版控彙總檔，並與文件記載的 631／248／243 題結果一致；缺欄位時報錯而不是顯示 0 | `eval.test.ts`「eval data matches the documented results」 |
| 鍵盤可操作所有控制項且焦點框可見；文字對比達 WCAG AA、非文字對比達 1.4.11（淺色與深色）；375 px 寬沒有橫向捲動 | `keyboard.spec.ts`、`contrast.spec.ts`、`mobile.spec.ts` |

網頁測試同樣只用合成資料與替身模型；螢幕閱讀器、Safari／WebKit 與實機未測。

## 測試不證明什麼

- **回答品質**：測試使用合成資料與替身模型，證明的是流程如何處理各種狀況，不是答對率。品質證據與限制見 [評估](evaluation.md)。
- **語意正確**：引用存在且字詞重疊，不代表片段真的支持那句話。
- **多人服務**：知識庫路由不是使用者授權；沒有負載、並行或對外部署的驗收。

## 執行驗證

依[快速開始](../README.zh-TW.md#快速開始)安裝並跑離線示範。執行 `uv run --no-sync pytest` 可跑全部測試。未設定 `PG_TEST_DSN` 時會略過 pgvector 整合測試。

網頁介面：在 `web/` 執行 `npm ci` 後，`npm test` 跑 Vitest；`npx playwright install chromium firefox` 後，`npm run test:e2e` 會自行啟動合成 serve 與 Vite 再跑 Playwright。
