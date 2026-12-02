// URL hash 路由：#/、#/chat、#/eval、#/kb/<kb>/docs/<doc>/pages/<pdf_page>[?chunk=<id>]、#/kb/<kb>/chunks/<id>、
// #/kb/<kb>/search[?q=<問題>&k=<k>]、#/overview、#/eval/research、#/kb/<kb>/docs/<doc>

export type EvaluationDataset = "243" | "248" | "631";
export const EVALUATION_DATASETS: readonly EvaluationDataset[] = ["631", "248", "243"];
export const DEFAULT_EVALUATION_DATASET: EvaluationDataset = "631";
export type EvaluationView = "evaluation" | "eval" | "research";

export type Route =
  | { name: "overview" }
  | { name: "chat" }
  | { name: EvaluationView; dataset?: EvaluationDataset }
  | { name: "document"; kb: string; doc: string; selectedPage?: number }
  | { name: "page"; kb: string; doc: string; page: number; chunk?: string; returnPage?: number }
  | { name: "chunk"; kb: string; chunk: string }
  | { name: "search"; kb: string; q?: string; k: number };

export const DEFAULT_K = 5;
const enc = encodeURIComponent;
function physicalPage(value: string | null | undefined): number | undefined {
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 ? page : undefined;
}
const evaluationPaths: Record<EvaluationView, string> = {
  evaluation: "overview",
  eval: "eval",
  research: "eval/research",
};

export function formatRoute(route: Route): string {
  switch (route.name) {
    case "overview":
      return "#/";
    case "chat":
      return "#/chat";
    case "evaluation":
    case "eval":
    case "research":
      return "#/" + evaluationPaths[route.name] + (route.dataset ? "?dataset=" + route.dataset : "");
    case "document":
      return `#/kb/${enc(route.kb)}/docs/${enc(route.doc)}` + (route.selectedPage ? `?selectedPage=${route.selectedPage}` : "");
    case "page": {
      const params = new URLSearchParams();
      if (route.chunk) params.set("chunk", route.chunk);
      if (route.returnPage) params.set("returnPage", String(route.returnPage));
      const extra = params.toString();
      return `#/kb/${enc(route.kb)}/docs/${enc(route.doc)}/pages/${route.page}` + (extra ? "?" + extra : "");
    }
    case "chunk":
      return `#/kb/${enc(route.kb)}/chunks/${enc(route.chunk)}`;
    case "search": {
      const params = new URLSearchParams();
      if (route.q) params.set("q", route.q);
      if (route.k !== DEFAULT_K) params.set("k", String(route.k));
      const query = params.toString();
      return `#/kb/${enc(route.kb)}/search` + (query ? `?${query}` : "");
    }
  }
}

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#/, "");
  const cut = raw.indexOf("?");
  const path = cut < 0 ? raw : raw.slice(0, cut);
  const params = new URLSearchParams(cut < 0 ? "" : raw.slice(cut + 1));
  const parts = path.split("/").filter(Boolean);
  try {
    const decoded = parts.map(decodeURIComponent);
    if (decoded.length === 1 && decoded[0] === "chat") return { name: "chat" };
    const view = (Object.keys(evaluationPaths) as EvaluationView[]).find(name => evaluationPaths[name] === decoded.join("/"));
    if (view) {
      const dataset = params.get("dataset");
      const known = EVALUATION_DATASETS.find(d => d === dataset);
      return known ? { name: view, dataset: known } : { name: view };
    }
    if (decoded.length === 6 && decoded[0] === "kb" && decoded[2] === "docs" && decoded[4] === "pages") {
      const page = physicalPage(decoded[5]);
      if (!page) return { name: "overview" };
      const chunk = params.get("chunk") ?? undefined;
      const returnPage = physicalPage(params.get("returnPage"));
      return { name: "page", kb: decoded[1]!, doc: decoded[3]!, page, ...(chunk ? { chunk } : {}), ...(returnPage ? { returnPage } : {}) };
    }
    if (decoded.length === 4 && decoded[0] === "kb" && decoded[2] === "docs") {
      const selectedPage = physicalPage(params.get("selectedPage"));
      return { name: "document", kb: decoded[1]!, doc: decoded[3]!, ...(selectedPage ? { selectedPage } : {}) };
    }
    if (decoded.length === 4 && decoded[0] === "kb" && decoded[2] === "chunks") {
      return { name: "chunk", kb: decoded[1]!, chunk: decoded[3]! };
    }
    if (decoded.length === 3 && decoded[0] === "kb" && decoded[2] === "search") {
      const k = Number(params.get("k") ?? DEFAULT_K);
      const q = params.get("q") ?? undefined;
      return { name: "search", kb: decoded[1]!, k: Number.isInteger(k) && k >= 1 && k <= 20 ? k : DEFAULT_K, ...(q ? { q } : {}) };
    }
  } catch {
    // decodeURIComponent 失敗（不合法的 %）時回總覽
  }
  return { name: "overview" };
}
