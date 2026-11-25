import raw from "../../../examples/ipas/eval/heldout-summary-2026-11-18.json";
import { formatPct, formatPp, loadHeldout } from "../../src/lib/evalData";
import { parseRoute } from "../../src/lib/route";

export { formatPct, formatPp };

export const labels = {
  overview: "評估總覽",
  compare: "實驗比較",
  diagnose: "診斷分析",
  evidence: "證據工作區",
  documents: "文件管理",
  document: "文件詳細資料",
  chat: "RAG 聊天",
} as const;

const heldout = loadHeldout(raw);
const methods = ["bm25", "vector", "hybrid"] as const;
const candidates = ["vector", "hybrid"] as const;
const methodLabels = { bm25: "BM25", vector: "向量", hybrid: "混合" };

export const outcomes = [
  ["correct", "答對"], ["wrong", "答錯"], ["insufficient", "依據不足"],
  ["no_choice", "未給選項"], ["error", "錯誤"],
] as const;

export type Outcome = (typeof outcomes)[number][0];
export type Dataset = "248" | "243";
export type Screen = keyof typeof labels;
export type Scope = {
  screen: Screen;
  dataset: Dataset;
  theme: "light" | "dark";
  outcome: Outcome | "all";
  kb: string;
  doc: string;
  page: number;
  chunk: string;
  from: "document" | "diagnose" | "chat";
  query: string;
};

const screens: Screen[] = ["overview", "compare", "diagnose", "evidence", "documents", "document", "chat"];

export function readScope(hash: string): Scope {
  const [path = "", query] = hash.replace(/^#\/?/, "").split("?");
  const params = new URLSearchParams(query);
  const route = parseRoute(hash);
  const requestedPage = Number(params.get("page"));
  const from = params.get("from");
  const legacy = route.name === "page" || route.name === "chunk";
  return {
    screen: screens.find(screen => screen === path) ?? (legacy ? "evidence" : route.name === "eval" ? "compare" : route.name === "search" ? "diagnose" : "overview"),
    dataset: params.get("dataset") === "243" ? "243" : "248",
    theme: params.get("theme") === "dark" ? "dark" : "light",
    outcome: outcomes.find(([id]) => id === params.get("outcome"))?.[0] ?? "all",
    kb: "kb" in route ? route.kb : params.get("kb") ?? "",
    doc: route.name === "page" ? route.doc : params.get("doc") ?? "",
    page: route.name === "page" ? route.page : Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
    chunk: legacy ? route.chunk ?? "" : params.get("chunk") ?? "",
    from: from === "chat" || from === "document" ? from : legacy ? "document" : "diagnose",
    query: params.get("query") ?? "",
  };
}

export function scopeLink(scope: Scope, change: Partial<Scope>) {
  const { screen, ...options } = { ...scope, ...change };
  const params = new URLSearchParams(Object.entries(options).filter(([, value]) => value !== "").map(([key, value]) => [key, String(value)]));
  return "#/" + screen + "?" + params.toString();
}

export function evaluation(dataset: Dataset) {
  const run = dataset === "248" ? heldout.reparsed : heldout.original;
  const source = dataset === "248"
    ? "data/evaluation/reparse-2026-11-18/combined.json"
    : "data/evaluation/heldout-2026-11-18/summary.json";
  return {
    dataset,
    date: raw.date,
    model: raw.setup.llm.model,
    index: raw.setup.index_id,
    prompt: raw.setup.prompt_sha256,
    version: dataset === "248" ? "54cb88d（23 題補跑）" : raw.setup.code_version,
    source,
    sha: raw.copied.sources[source],
    results: methods.map(key => ({ ...run.methods[key]!, key, label: methodLabels[key] })),
    paired: candidates.map(key => ({ ...run.paired[key]!, key, label: methodLabels[key] })),
    hybrid: run.paired.hybrid!,
    baseline: run.methods.bm25!,
    description: dataset === "248"
      ? "225 題沿用原始結果，23 題修正切題後補跑。"
      : "原始保留題結果，含 3 題管線試跑。",
  };
}

export type Evaluation = ReturnType<typeof evaluation>;
