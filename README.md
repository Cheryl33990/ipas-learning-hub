# iPAS Learning Hub — local RAG with traceable PDF citations

English | [繁體中文](README.zh-TW.md)

A local RAG pipeline that retrieves evidence from PDFs, checks citation IDs against the retrieved evidence, and links PDF citations to the source page. The bundled example uses Taiwan's **iPAS AI Application Planner** certification materials. You can use your own text-based PDFs by changing the source configuration and domain profile.

**Highlights**

- **Citations are checked by code:** a citation ID that is not in this question's retrieved chunks triggers one repair; if it still fails, the answer is refused. A local model also checks each sentence against its cited chunk and flags ⚠.
- **Retrieval chosen by data:** on 631 official exam questions not used during development, BM25 + vector fused with RRF scores 86.2%, 5.07 points above BM25 (95% CI +2.54 to +7.61).
- **Traceable data:** PDF SHA-256, errata and embedding revision are recorded in the index; index IDs are content hashes, and a tampered index is refused.
- **Full-stack observability:** a FastAPI + React workspace compares the three retrieval methods side by side, shows the evidence behind each sentence and opens the PDF page; CI includes Playwright in Chromium and Firefox.

> [docs/EVIDENCE.md](docs/EVIDENCE.md) maps project claims to code and tests.
>
> **Language note:** this README is in English. The detailed documents under [docs/](docs/README.md) (setup, architecture, evaluation, evidence) are in Traditional Chinese, as are the prompts, answers and program messages, because the source material is Chinese. Code identifiers, `.env.example` and CI are in English.

## What it looks like

![Asking a question in AnythingLLM; every sentence of the answer cites the course material, and clicking a citation opens the matching PDF page](docs/assets/demo.gif)

Local vLLM (Qwen3-VL-8B) + an index of the five iPAS study guides + the iPAS profile, asked in AnythingLLM "What is the difference between differential privacy and homomorphic encryption?" (in Chinese). Each sentence is tagged [教材N] ("course material N"), and clicking a citation opens page 172 of the official study guide PDF. The wait for generation is sped up 4×; actual generation took about 16 seconds. The guide pages appear only to demonstrate citation linking; the guides themselves are not in this repo.

The project's own React workspace ([Web UI](#web-ui-rag-observability)):

![Evaluation overview page: hybrid retrieval is +5.07 points over BM25 (95% paired CI +2.54 to +7.61); a forest plot compares vector and hybrid against BM25, a table counts questions improved and regressed, and bars show option accuracy of 81.1% for BM25, 84.2% for vector and 86.2% for hybrid on 631 questions](docs/assets/web-evaluation-631.png)

The evaluation overview reads the real 631-question results from `examples/ipas/eval/` (see [Evaluation and limitations](#evaluation-and-limitations)).

| Retrieval debugging: BM25, vector and RRF side by side, with each hit's rank in the other branch's candidate pool | Chat: a mis-cited sentence is flagged ⚠, and the evidence inspector shows the lexical and model checks |
|---|---|
| ![Retrieval debug page: a comparison table with one row per chunk (document, page and text preview) and its BM25, vector and RRF rank side by side, each score labelled with its own scale](docs/assets/web-retrieval-debug.png) | ![Chat page: the answer shows execution, basis and citation checks separately; a sentence whose lexical and model checks disagree is marked in amber, and the evidence inspector shows the source and both checks](docs/assets/web-chat.png) |

These two screenshots use the synthetic e2e index and the scripted stand-in model (`web/e2e/fixture_server.py`); they show interface behaviour, not answer quality. The UI text is in Chinese.

## Why

These problems keep coming up when you use an LLM to study course material:

| Common problem | What this project does |
|---|---|
| The model cites a source that does not exist | A citation ID must belong to a chunk actually retrieved for this question; the model gets one repair attempt, and if it still fails the answer is refused rather than shown as grounded |
| A citation is attached, but it does not match the sentence | A second local-model pass checks, sentence by sentence, whether the cited chunk actually states the sentence and flags ⚠ when it does not (on synthetic mismatched citations it caught 67%, vs. 54% for the lexical check); a lexical check of numbers and terms runs as well. Both are labelled as checks, not fact-checking |
| The model answers despite having little evidence | An empty evidence set returns an insufficient-evidence response without calling the model. Dense retrieval can still return weak candidates, and supported answers can retain uncited sentences with a warning. See [the refusal trial](docs/evaluation.md#凍結測試集的回答層試跑2026-11-19). |
| After a revision or erratum, nobody knows which version an answer used | The PDF's SHA-256, errata and embedding revision are recorded; index IDs are content hashes, and a tampered index is refused at load time |
| Every new domain means rewriting prompts and code | Shared evidence rules are fixed; the assistant role and domain rules live in a profile file |
| "A vector database must be more accurate" | BM25 stays as the baseline and vector results are fused with RRF. On 631 questions hybrid is 5.07 points above BM25 with a confidence interval that excludes zero; the interval for vector-only vs. BM25 includes zero. See [Evaluation and limitations](#evaluation-and-limitations). |

## Quick start

Install the locked dependencies using Python 3.11+ and [uv](https://docs.astral.sh/uv/). Installation may download dependencies. Once installed, the demo runs offline on CPU with bundled notes and a scripted model.

```sh
uv sync --locked
uv run --no-sync python -m ipas_hub.demo
```

The demo needs only numpy and pypdf. To run the HTTP service (`cli serve`), also install the `serve` extra: `uv sync --locked --extra serve`.

The demo uses iPAS topic notes written by the author (not the official material), the iPAS profile, and a stand-in model that replies from a script. Everything else is the real code: index integrity check, BM25 retrieval, citation check and repair, lexical check, and output formatting. Below is the actual output of the multiple-choice scenario (the output is in Chinese; the question asks which option is a typical supervised-learning task: (A) clustering, (B) dimensionality reduction, (C) classification, (D) association rule mining):

```text
━━ grounded-answer ━━ 選擇題逐項說明並引用檢索到的頁面，最後給出答案
問題：下列何者屬於監督式學習的常見任務？(A) 分群 (B) 降維 (C) 分類 (D) 關聯規則探勘
檢索（BM25，前 3）：
  #1 notes:1-1:0　監督式學習：訓練資料附有標籤（正確答案），模型學習從…
  #2 notes:3-1:0　過擬合：模型在訓練資料上表現很好，在新資料上表現變差…
模型呼叫：1 次（腳本化替身）

狀態：有依據（只用教材）

(A) 分群是非監督式學習的常見任務。 [教材1]
(B) 降維也是非監督式學習的常見任務。 [教材1]
(C) 分類使用附有標籤的資料，屬於監督式學習。 [教材1]
(D) 關聯規則探勘不需要標籤，片段未提及，此為推論。
  ⚠ 此句沒有引用，未經核對
答案：C

依據：
- [教材1] 教材 iPAS 主題自寫筆記（示範用） 1-1
```

| Scenario | What happens | Result |
|---|---|---|
| `grounded-answer` | A multiple-choice answer cites a retrieved page and flags an uncited inference | Grounded, ending with "答案：C" (Answer: C) |
| `repaired-citation` | The first reply cites a chunk that does not exist | Passes after one repair; the repair count is recorded |
| `fabricated-citation` | The reply still fabricates a citation after repair | Refused; not shown as a grounded answer |
| `mis-cited-sentence` | The citation exists, but a term in the sentence is not in the chunk | Answer kept, sentence flagged with ⚠ |
| `out-of-scope` | The notes contain nothing relevant | Model not called; insufficient evidence reported |
| `tampered-index` | An index chunk has been modified | Hash mismatch; index refused |

The demo prints six scenarios, including a repaired citation, a refusal, and a rejected index. To try BM25 on your own PDF, follow [Using your own data](docs/custom-data.md). To run hybrid retrieval and a local LLM with the iPAS materials, follow [Full Windows setup](docs/setup.md).

## Architecture

```mermaid
flowchart LR
    PDF[PDF + source config] --> Index[Parse / chunk / versioned index]
    Index --> Search[BM25 + vector + RRF]
    CLI[CLI] --> Route[Knowledge-base routing]
    AnythingLLM -->|/v1| Route
    UI[React workspace] -->|/api/chat| Route
    UI -->|/api/kb and /files| Evidence[Documents, retrieval and PDF evidence]
    Index --> Evidence
    Eval[Versioned evaluation summaries] --> UI
    Route --> Search
    Profile[Domain profile] --> LLM
    Search --> LLM[Local vLLM]
    Web[Optional Wikipedia] --> LLM
    LLM --> Answer[Citation check + answer + PDF links]
```

The file index can be used on its own or loaded into PostgreSQL + pgvector. PostgreSQL handles vector distances, while BM25 and fusion run in Python. FastAPI exposes the OpenAI-compatible `/v1` endpoints for clients such as AnythingLLM, read-only knowledge-base endpoints under `/api/kb`, and the native chat stream at `/api/chat`. The React client generates its API types from [web/openapi.json](web/openapi.json). Docker Compose can start PostgreSQL, vLLM and the RAG endpoint together via `--profile serve`. [Setup guide](docs/setup.md) · [Architecture](docs/architecture.md) (Chinese)

### Web UI (RAG observability)

The Vite + React + TypeScript workspace provides these entry points:

| View | What you can do |
| --- | --- |
| Evaluation overview `#/overview` and comparison `#/eval` | Compare accuracy, paired confidence intervals, outcomes and latency against BM25. The 631-question run is the default; the earlier 248- and 243-question runs remain selectable as history. All come from versioned summaries in `examples/ipas/eval/`. Open `#/eval/research` for the research dashboard. |
| Documents `#/` and evidence | Search by name or ID, inspect the version and index settings, then open a PDF page or jump by chunk ID. The evidence workspace shows parsed text and overlaps alongside the PDF, with exact, approximate or unmatched PDF alignment. Returning restores the selected page or the previous search, scroll and focus. |
| Retrieval debugging `#/kb/<kb>/search` | Compare BM25, vector and RRF ranks, then open the source page and chunk. |
| RAG chat `#/chat` | Read the streaming draft and checked final answer. The inspector shows citation checks, retrieved chunks and event timings measured by the browser. Open a citation in the evidence workspace and return to the same chat position. You can resend an interrupted question. Stopping display closes the browser connection while the backend may continue generating. |

Start serve (default `127.0.0.1:8100`), then start Vite and open the [local evaluation overview](http://127.0.0.1:5173/#/overview).

```sh
cd web
npm ci
npm run dev   # http://127.0.0.1:5173; /api and /files are proxied to serve
```

The chat page also works without a GPU: `python -m ipas_hub.devllm --port 8009` starts a stand-in LLM bound to 127.0.0.1 that streams scripted synthetic answers, with `--mode retry|fail` to trigger repair and failure; start serve with `LLM_BASE_URL=http://127.0.0.1:8009/v1`. Its answers are fixed synthetic sentences and say nothing about answer quality.

API types are generated from [web/openapi.json](web/openapi.json) with `npm run gen:api`. Serving the built app from the backend and packaging the frontend in Docker are not done, and whether to do them has not been decided.

**Project-specific engineering (developed with AI assistance):** document parsing and errata, the versioned index, retrieval fusion, citation checking, domain profiles, the OpenAI-compatible endpoint and knowledge-base routing, plus the full-stack work started on 2026-11-25: the FastAPI backend, the observability API, the streaming chat endpoint and the web frontend (Vite + React: document overview, PDF / chunk view, chat page with citation panel, retrieval debug, evaluation dashboard). The chat UI (AnythingLLM), model server (vLLM), embedding model (BGE-M3) and generation model (Qwen3) are third-party work.

The [technical documentation index](docs/README.md) links to implementation details, chunking and embedding experiments, answer evaluation, and AI collaboration cases.

## The example and your own data

| Goal | Requires | Doc (Chinese) |
|---|---|---|
| See which files make up the iPAS example and how to run it | — | [examples/ipas](examples/ipas/README.md) |
| Set up all five iPAS subjects + hybrid retrieval + chat UI | NVIDIA GPU, Docker | [Full Windows setup](docs/setup.md); environment variables in [.env.example](.env.example) |
| Use your own PDFs and domain settings | Retrieval needs only a CPU | [Using your own data](docs/custom-data.md) |

Switching data means changing only three things: the **source config** (paths, versions, SHA-256, optional download URLs), the **profile** (assistant role, document names, domain rules), and optionally the **routing** (which knowledge base each chat-UI model name maps to).

The author's setup: Ryzen 7 9800X3D, 32 GiB RAM, RTX 5070 Ti 16 GB, Windows 11 + Docker Desktop; the BAAI/bge-m3 embedding model runs on CPU and Qwen3-VL-8B-Instruct-FP8 runs on the GPU through vLLM. This is **not** a minimum requirement; see [runtime environment](docs/environment.md).

## Course material, models and external content

| Material | What is in the repo | How to get it |
|---|---|---|
| iPAS study guides | Only the official URLs and SHA-256 hashes | `cli fetch` downloads them from the official site and verifies the hash; PDFs, chunk text and indexes are never committed |
| Example notes | Full text, written by the author | Shipped with the repo under MIT, like the code |
| Embedding and generation models | Only model names and pinned revisions | Download them yourself from Hugging Face; no weights are included |
| Wikipedia supplements | Nothing | Queried at run time; citations show CC BY-SA 4.0, a link to the article revision, and a note that the model paraphrased it |

Licenses and sources for each item are in [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md).

## Evaluation and limitations

Answers were scored against the official key for 631 iPAS questions from 13 papers (local Qwen3-VL-8B, single run). The bank has 14 papers and 700 questions; the 69 questions used during development, including one whole paper, were excluded.

| Retrieval | Accuracy | vs. BM25 (paired bootstrap 95% CI) |
|---|---|---|
| BM25 | 81.1% | — |
| Vector | 84.2% | interval includes 0 |
| Hybrid (default) | **86.2%** | +5.07 pp (+2.54 to +7.61) |

Most of hybrid's gain comes from refusing less, not from fewer wrong answers: "insufficient evidence" responses drop from 98 (BM25) to 60, while wrong answers rise from 14 to 22. Accuracy counts a refusal as not correct. On the 388 questions added in this run alone, hybrid is still 4.12 points above BM25 (+1.03 to +6.96). For the 293 intermediate-level questions the interval's lower bound is 0, so that evidence is weaker. Hybrid retrieval p50 is about 210 ms (BM25: 18 ms); end-to-end generation p50 is about 7 s. In an earlier hand review of 20 randomly sampled correct hybrid answers, the reasoning was correct in all 20, and the citations fully supported 18 and partially supported 2. How the questions were split, the earlier 248- and 243-question runs, refusal analysis and how to rerun are in the [evaluation doc](docs/evaluation.md#擴充保留題評估631-題2026-12-02現行主數字) (Chinese).

**Current limitations**

- PDFs with extractable text only; single-turn chat; no multi-user access control.
- The `/v1` stream used by AnythingLLM sends the full text only after citation checking; incremental drafts come only from `/api/chat` and are superseded by its `final` event.
- The web UI is started separately with `npm run dev` and is not yet served by the backend; "stop" does not cancel the backend model call.
- The hand-reviewed sample is small and was reviewed by the author; answer quality on new documents and installation on a clean machine are not yet verified.

## Design principles

- **Traceability:** record the document version and PDF page for each PDF citation.
- **Empty evidence:** report insufficient evidence before generation when the evidence set is empty.
- **Checks are enforced by code:** citation validity is verified by the program, not by a "please cite your sources" line in the prompt.
- **A domain is configuration, not code:** evidence rules are shared across domains; domain differences live only in the profile.
- **Baseline first, then improvements:** BM25 is the control; hybrid retrieval has to prove with data that its extra latency is worth it.
- **Be honest about what a check covers:** a lexical check is called a lexical check, not fact-checking.
- **Don't redistribute other people's content:** course material is recorded only as URLs and hashes, model weights are not bundled, and external content is labeled with its license.

## Repository layout

```text
src/ipas_hub/       Generic pipeline: retrieval, RAG, profiles, fetch, CLI, chat and observability API server, offline demo
web/                Web UI (Vite + React + TypeScript) and the OpenAPI schema (openapi.json)
examples/ipas/      iPAS example: source config, profile, author-written demo notes, eval sets
config/             Knowledge-base routing for the chat endpoint
tests/              Unit tests on synthetic data, HTTP routing tests, optional pgvector integration tests
docs/               Architecture, environment, setup, custom data, evaluation, evidence map and status (Chinese)
docs/internal/      Current status, scope and ADR for maintainers (full development history is in git, Chinese)
```

## Verification and data safety

- `uv run pytest` runs all tests; tests that need a database are skipped when `PG_TEST_DSN` is not set.
- GitHub Actions runs on every PR: `ruff check` and `ruff format --check`, pgvector integration tests, the offline demo (also in an environment with only numpy / pypdf), a check that web/openapi.json matches the code, the frontend (generated types, type check, ESLint, Vitest, build), Playwright end-to-end tests in Chromium and Firefox against a synthetic server with a scripted stand-in model (including keyboard access and WCAG text and non-text contrast), a check that `data/` is not tracked, in-container tests, and building and smoke-starting the runtime image.
- Tests use only synthetic data and stand-in models: they prove pipeline behavior, not answer quality.
- What must never be committed, and where runtime data goes, is described in [SECURITY.md](SECURITY.md) (Chinese).

## License

The code and the author's own content in this repo (including the example notes and documentation) are under [MIT](LICENSE). MIT does not cover third-party content: course material, models and Wikipedia content each follow their own terms; see "Course material, models and external content" above and [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md).

This is an independent learning project and does not represent the official position of the iPAS organizers or any third-party tool.
