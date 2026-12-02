// 評估儀表板的資料：建置時匯入 examples/ipas/eval/ 的已版控檔案（不讀 data/）。
// 每個檔案先經型別守衛；缺欄位時明確丟出錯誤，不讓畫面靜默顯示 0。
import answerRaw from "../../../examples/ipas/eval/answer-testset-v1-2026-11-19.json";
import citationRaw from "../../../examples/ipas/eval/citation-verify-2026-11-18.json";
import heldoutRaw from "../../../examples/ipas/eval/heldout-summary-2026-11-18.json";
import heldout631Raw from "../../../examples/ipas/eval/heldout-summary-2026-12-02.json";
import reasoningRaw from "../../../examples/ipas/eval/reasoning-review-2026-11-18.json";
import refusalRaw from "../../../examples/ipas/eval/refusal-review-2026-11-18.json";
import refusalReparseRaw from "../../../examples/ipas/eval/refusal-review-reparse-2026-11-18.json";
import evidenceRaw from "../../../examples/ipas/eval/retrieval-evidence-v2-2026-11-19.json";
import testsetRaw from "../../../examples/ipas/eval/retrieval-testset-v1-2026-11-19.json";
import type { EvaluationDataset } from "./route";

export class EvalDataError extends Error {}

function need(condition: unknown, file: string, what: string): asserts condition {
  if (!condition) throw new EvalDataError(`${file}：缺少或格式不符的欄位 ${what}`);
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

// ---- 保留題（官方試題） ----

export interface MethodSummary {
  n: number;
  correct: number;
  wrong: number;
  no_choice: number;
  insufficient: number;
  error: number;
  accuracy: number;
  same_subject_top5: number;
  retrieval_ms_p50: number;
  retrieval_ms_p95: number;
  llm_ms_p50: number;
  llm_ms_p95: number;
  by_paper: Record<string, { n: number; accuracy: number }>;
}

export interface Paired {
  improved: number;
  regressed: number;
  same: number;
  accuracy_diff: number;
  accuracy_diff_ci95: [number, number];
}

export interface HeldoutRun {
  baseline: string;
  methods: Record<string, MethodSummary>;
  paired: Record<string, Paired>;
}

export interface Heldout {
  name: string;
  date: string;
  description: string;
  setup: {
    index_id: string; prompt_sha256: string; code_version: string; llm: { model: string };
    k: number; temperature: number; web: string;
  };
  original: HeldoutRun;
  /** composition：248 題中沿用、修正切題、新增切出的題數，以及補跑時的程式版本（由原始資料計算後寫入彙總） */
  reparsed: HeldoutRun & { composition: { reused: number; rematched: number; added: number; rerun_code_version: string } };
}

function checkRun(run: unknown, file: string, label: string): HeldoutRun {
  const r = run as HeldoutRun;
  need(r && typeof r.methods === "object", file, `${label}.methods`);
  for (const [m, s] of Object.entries(r.methods)) {
    for (const key of ["n", "correct", "wrong", "insufficient", "error", "accuracy", "same_subject_top5", "llm_ms_p50"] as const) {
      need(isNum(s[key]), file, `${label}.methods.${m}.${key}`);
    }
  }
  for (const [m, p] of Object.entries(r.paired ?? {})) {
    need(isNum(p.accuracy_diff) && Array.isArray(p.accuracy_diff_ci95), file, `${label}.paired.${m}`);
  }
  return r;
}

export function loadHeldout(raw: unknown = heldoutRaw): Heldout {
  const file = "heldout-summary-2026-11-18.json";
  const h = raw as Heldout;
  need(h && h.setup, file, "setup");
  for (const key of ["k", "temperature"] as const) need(isNum(h.setup[key]), file, `setup.${key}`);
  need(typeof h.setup.web === "string", file, "setup.web");
  checkRun(h.original, file, "original");
  checkRun(h.reparsed, file, "reparsed");
  const c = h.reparsed.composition;
  need(c && isNum(c.reused) && isNum(c.rematched) && isNum(c.added), file, "reparsed.composition");
  need(typeof c.rerun_code_version === "string" && c.rerun_code_version.length >= 7, file, "reparsed.composition.rerun_code_version");
  for (const [m, s] of Object.entries(h.reparsed.methods)) {
    need(c.reused + c.rematched + c.added === s.n, file, `reparsed.composition（加總應等於 methods.${m}.n）`);
  }
  return h;
}

/** 2026-12-02 擴充保留題：13 份試卷、排除開發期間用過的題目後全部重跑（現行主數字） */
export interface Heldout631 {
  name: string;
  date: string;
  description: string;
  copied: { sources: Record<string, string> };
  setup: Heldout["setup"] & { manifest: string };
  /** from_prior：與 2026-11-18 測試集相同的題數；new：新加入的題數；excluded_dev：開發期間用過而排除的題數 */
  composition: { papers: number; from_prior: number; new: number; excluded_dev: number };
  run: HeldoutRun & { cases: number };
}

export function loadHeldout631(raw: unknown = heldout631Raw): Heldout631 {
  const file = "heldout-summary-2026-12-02.json";
  const h = raw as Heldout631;
  need(h && h.setup, file, "setup");
  for (const key of ["k", "temperature"] as const) need(isNum(h.setup[key]), file, `setup.${key}`);
  need(typeof h.setup.web === "string", file, "setup.web");
  need(h.copied && Object.keys(h.copied.sources ?? {}).length === 1, file, "copied.sources");
  checkRun(h.run, file, "run");
  const c = h.composition;
  need(c && isNum(c.papers) && isNum(c.from_prior) && isNum(c.new) && isNum(c.excluded_dev), file, "composition");
  for (const [m, s] of Object.entries(h.run.methods)) {
    need(c.from_prior + c.new === s.n, file, `composition（加總應等於 methods.${m}.n）`);
  }
  return h;
}

const methodLabels = { bm25: "BM25", vector: "向量", hybrid: "混合" } as const;
const methodKeys = ["bm25", "vector", "hybrid"] as const;
const comparisonKeys = ["vector", "hybrid"] as const;

function shape(run: HeldoutRun, file: string) {
  need(run.baseline === "bm25", file, "baseline");
  const results = methodKeys.map(key => {
    const method = run.methods[key];
    need(method, file, `methods.${key}`);
    return { ...method, key, label: methodLabels[key] };
  });
  const paired = comparisonKeys.map(key => {
    const comparison = run.paired[key];
    need(comparison, file, `paired.${key}`);
    return { ...comparison, key, label: methodLabels[key] };
  });
  return { results, paired, baseline: results[0]!, hybrid: results[2]!, hybridComparison: paired[1]! };
}

export function loadHeldoutVersion(dataset: EvaluationDataset) {
  if (dataset === "631") {
    const h = loadHeldout631();
    const file = "heldout-summary-2026-12-02.json";
    const [source, sha] = Object.entries(h.copied.sources)[0]!;
    const c = h.composition;
    return {
      dataset, date: h.date, setup: h.setup, summaryFile: file, ...shape(h.run, file),
      source, sha, version: h.setup.code_version.slice(0, 7),
      description: `${c.papers} 份試卷，排除開發期間用過的 ${c.excluded_dev} 題；${c.from_prior} 題與先前相同、${c.new} 題新加入，全部重跑。`,
    };
  }
  const heldout = loadHeldout();
  const revised = dataset === "248";
  const run = revised ? heldout.reparsed : heldout.original;
  const source = revised ? "data/evaluation/reparse-2026-11-18/combined.json"
    : "data/evaluation/heldout-2026-11-18/summary.json";
  const file = "heldout-summary-2026-11-18.json";
  const composition = heldout.reparsed.composition;
  const rerun = composition.rematched + composition.added;
  return {
    dataset, date: heldout.date, setup: heldout.setup, summaryFile: file, ...shape(run, file),
    source, sha: heldoutRaw.copied.sources[source],
    version: revised ? `${composition.rerun_code_version.slice(0, 7)}（${rerun} 題補跑）` : heldout.setup.code_version,
    description: revised
      ? `${composition.reused} 題沿用、${composition.rematched} 題修正切題、${composition.added} 題新增切出。後兩者共 ${rerun} 題補跑。`
      : "原始保留題結果，含 3 題管線試跑。",
  };
}

export type HeldoutVersion = ReturnType<typeof loadHeldoutVersion>;

// ---- 檢索測試集 v1 ----

export interface TestsetCell {
  chunk: string;
  model: string;
  method: string;
  retrieval_ms_p50: number;
  k5: {
    evidence_complete: number;
    of: number;
    claim_recall: number;
    page_hit: number;
    context_chars: number;
    vs_current?: { better: number; worse: number; diff_ci95: [number, number] };
  };
}

export interface Testset {
  date: string;
  status: string;
  baseline: string;
  case_counts: { total: number; answerable: number; unanswerable: number };
  notes: string[];
  cells: TestsetCell[];
}

export function cellKey(c: { chunk: string; model: string; method: string }): string {
  return c.method === "bm25" ? `${c.chunk}/bm25` : `${c.chunk}/${c.model}/${c.method}`;
}

export function loadTestset(raw: unknown = testsetRaw): Testset {
  const file = "retrieval-testset-v1-2026-11-19.json";
  const t = raw as Testset;
  need(Array.isArray(t?.cells) && t.cells.length > 0, file, "cells");
  for (const c of t.cells) need(isNum(c.k5?.evidence_complete) && isNum(c.k5?.of) && isNum(c.k5?.page_hit), file, `cells.${cellKey(c)}.k5`);
  need(typeof t.baseline === "string", file, "baseline");
  return t;
}

// ---- 證據完整度 v2 ----

export interface EvidenceCell {
  chunk: string;
  model: string;
  method: string;
  draft_pages_k5: { hit: number; mrr: number };
  evidence_k5: { complete: number; intact: number; requirement_recall: number };
}

export interface Evidence {
  date: string;
  status: string;
  labels: { status: string; cases: number; requirements: number };
  notes: string[];
  cells: EvidenceCell[];
}

export function loadEvidence(raw: unknown = evidenceRaw): Evidence {
  const file = "retrieval-evidence-v2-2026-11-19.json";
  const e = raw as Evidence;
  need(Array.isArray(e?.cells), file, "cells");
  for (const c of e.cells) need(isNum(c.evidence_k5?.complete) && isNum(c.draft_pages_k5?.hit), file, `cells.${cellKey(c)}`);
  need(isNum(e.labels?.cases), file, "labels.cases");
  return e;
}

// ---- 回答層試跑 ----

export interface AnswerCounts {
  n: number;
  insufficient: number;
  supported: number;
  errors: number;
}

export interface AnswerTestset {
  date: string;
  plan: { purpose: string; model: string; runs_per_case: number };
  groups: { key: string; label: string; counts: AnswerCounts }[];
  long_scenario_choice: { correct: number; of: number };
  notes: string[];
}

const ANSWER_GROUPS: [string, string][] = [
  ["textbook_answerable", "教材可答（應作答）"],
  ["textbook_unanswerable", "教材不可答（應拒答）"],
  ["production_unanswerable", "正式設定、不可答（含外搜）"],
];

export function loadAnswers(raw: unknown = answerRaw): AnswerTestset {
  const file = "answer-testset-v1-2026-11-19.json";
  const a = raw as Record<string, unknown> & { plan: AnswerTestset["plan"]; date: string; notes: string[] };
  const groups = ANSWER_GROUPS.map(([key, label]) => {
    const c = a[key] as AnswerCounts;
    need(c && isNum(c.n) && isNum(c.supported) && isNum(c.insufficient), file, key);
    return { key, label, counts: c };
  });
  const choice = a.long_scenario_choice as AnswerTestset["long_scenario_choice"];
  need(choice && isNum(choice.correct), file, "long_scenario_choice");
  return { date: a.date, plan: a.plan, groups, long_scenario_choice: choice, notes: Array.isArray(a.notes) ? a.notes : [] };
}

// ---- 模型逐句核對引用 ----

export interface CitationRow {
  case: string;
  variant: "original" | "swapped";
  n: number;
  verdict: "supported" | "partial" | "unsupported";
  lexical_flagged: boolean;
}

export interface CitationVerify {
  name: string;
  date: string;
  source: string;
  negative: string;
  model: string;
  runs: string;
  rows: CitationRow[];
}

export interface VariantStats {
  total: number;
  verdicts: Record<CitationRow["verdict"], number>;
  /** 模型判為 partial 或 unsupported 的比例 */
  modelFlagged: number;
  /** 字詞核對標記的比例 */
  lexicalFlagged: number;
}

export function loadCitation(raw: unknown = citationRaw): CitationVerify {
  const file = "citation-verify-2026-11-18.json";
  const c = raw as CitationVerify;
  need(Array.isArray(c?.rows) && c.rows.length > 0, file, "rows");
  for (const r of c.rows) {
    need(["original", "swapped"].includes(r.variant) && ["supported", "partial", "unsupported"].includes(r.verdict), file, `rows.${r.case}`);
  }
  return c;
}

export function citationStats(rows: CitationRow[], variant: CitationRow["variant"]): VariantStats {
  const mine = rows.filter((r) => r.variant === variant);
  const verdicts = { supported: 0, partial: 0, unsupported: 0 };
  for (const r of mine) verdicts[r.verdict]++;
  return {
    total: mine.length,
    verdicts,
    modelFlagged: mine.length ? (verdicts.partial + verdicts.unsupported) / mine.length : 0,
    lexicalFlagged: mine.length ? mine.filter((r) => r.lexical_flagged).length / mine.length : 0,
  };
}

// ---- 人工判讀 ----

export interface Review {
  name: string;
  reviewer: string;
  date: string;
  population: string;
  method?: string;
  sampling?: string;
  counts: { label: string; values: Record<string, number> }[];
}

function tally(items: Record<string, string>[], key: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const item of items) out[item[key]!] = (out[item[key]!] ?? 0) + 1;
  return out;
}

export function loadReviews(raws: unknown[] = [reasoningRaw, refusalRaw, refusalReparseRaw]): Review[] {
  return raws.map((raw) => {
    const r = raw as Record<string, unknown>;
    const file = String(r.name ?? "review");
    need(typeof r.reviewer === "string" && typeof r.date === "string", file, "reviewer／date");
    const judgments = (r.judgments ?? []) as Record<string, string>[];
    const counts: Review["counts"] = [];
    if (judgments.length && "reasoning" in judgments[0]!) {
      counts.push({ label: "理由", values: tally(judgments, "reasoning") });
      counts.push({ label: "引用", values: tally(judgments, "citation") });
    } else if (r.summary && typeof r.summary === "object") {
      counts.push({ label: "拒答原因", values: r.summary as Record<string, number> });
    }
    need(counts.length > 0, file, "judgments／summary");
    return {
      name: file,
      reviewer: r.reviewer as string,
      date: r.date as string,
      population: String(r.population ?? ""),
      method: typeof r.method === "string" ? r.method : undefined,
      sampling: typeof r.sampling === "string" ? r.sampling : undefined,
      counts,
    };
  });
}

// ---- 顯示格式 ----

/** 比例 → 百分比，一位小數（例如 0.8724 → "87.2%"）。 */
export function formatPct(x: number): string {
  return `${(x * 100).toFixed(1)}%`;
}

/** 比例差 → 百分點，兩位小數並帶正負號（例如 0.0535 → "+5.35"）。原始值常在 .x5，用兩位避免四捨五入造成的差異。 */
export function formatPp(x: number): string {
  const v = (Math.round(x * 10000) / 100).toFixed(2);
  return x > 0 ? `+${v}` : v;
}
