// URL hash 路由：#/、#/chat、#/kb/<kb>/docs/<doc>/pages/<pdf_page>[?chunk=<id>]、#/kb/<kb>/chunks/<id>

export type Route =
  | { name: "overview" }
  | { name: "chat" }
  | { name: "page"; kb: string; doc: string; page: number; chunk?: string }
  | { name: "chunk"; kb: string; chunk: string };

const enc = encodeURIComponent;

export function formatRoute(route: Route): string {
  switch (route.name) {
    case "overview":
      return "#/";
    case "chat":
      return "#/chat";
    case "page":
      return (
        `#/kb/${enc(route.kb)}/docs/${enc(route.doc)}/pages/${route.page}` +
        (route.chunk ? `?chunk=${enc(route.chunk)}` : "")
      );
    case "chunk":
      return `#/kb/${enc(route.kb)}/chunks/${enc(route.chunk)}`;
  }
}

export function parseRoute(hash: string): Route {
  const [path = "", query = ""] = hash.replace(/^#/, "").split("?", 2);
  const parts = path.split("/").filter(Boolean);
  try {
    const decoded = parts.map(decodeURIComponent);
    if (decoded.length === 1 && decoded[0] === "chat") return { name: "chat" };
    if (decoded.length === 6 && decoded[0] === "kb" && decoded[2] === "docs" && decoded[4] === "pages") {
      const page = Number(decoded[5]);
      if (!Number.isInteger(page) || page < 1) return { name: "overview" };
      const chunk = new URLSearchParams(query).get("chunk") ?? undefined;
      return { name: "page", kb: decoded[1]!, doc: decoded[3]!, page, ...(chunk ? { chunk } : {}) };
    }
    if (decoded.length === 4 && decoded[0] === "kb" && decoded[2] === "chunks") {
      return { name: "chunk", kb: decoded[1]!, chunk: decoded[3]! };
    }
  } catch {
    // decodeURIComponent 失敗（不合法的 %）時回總覽
  }
  return { name: "overview" };
}
