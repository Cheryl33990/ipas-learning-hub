import { describe, expect, it } from "vitest";
import { buildIndex, matchChunk, type Span, type TextItemLike } from "./pdfMatch";
import { formatRoute, parseRoute, type Route } from "./route";
import { pageText, segments, type RangedChunk } from "./segments";

// 與後端 chunk_pages 相同的固定視窗（size 12、stride 8）
function chunked(text: string, size = 12, stride = 8): RangedChunk[] {
  const chars = Array.from(text);
  const out: RangedChunk[] = [];
  for (let start = 0, n = 0; ; start += stride, n++) {
    const piece = chars.slice(start, start + size);
    out.push({ id: `s1:3-1:${n}`, range: { start, end: start + piece.length }, text: piece.join("") });
    if (start + size >= chars.length) break;
  }
  return out;
}

const PAGE = "差分隱私在資料中加入雜訊，保護個人資料不被識別。";

describe("segments", () => {
  it("rebuilds the page and splits overlaps into shared segments", () => {
    const chunks = chunked(PAGE);
    expect(pageText(chunks)).toBe(PAGE);
    const segs = segments(chunks);
    expect(segs.map((s) => s.text).join("")).toBe(PAGE);
    expect(segs.map((s) => [s.start, s.end, s.chunkIds])).toEqual([
      [0, 8, ["s1:3-1:0"]],
      [8, 12, ["s1:3-1:0", "s1:3-1:1"]],
      [12, 16, ["s1:3-1:1"]],
      [16, 20, ["s1:3-1:1", "s1:3-1:2"]],
      [20, 24, ["s1:3-1:2"]],
    ]);
  });

  it("does not guess when ranges are missing or inconsistent", () => {
    const chunks = chunked(PAGE);
    expect(segments([{ ...chunks[0]!, range: null }])).toEqual([]);
    const broken = chunks.map((c, i) => (i === 1 ? { ...c, text: "不" + c.text.slice(1) } : c));
    expect(pageText(broken)).toBeNull();
    expect(pageText([{ id: "a", range: { start: 5, end: 7 }, text: "甲乙" }])).toBeNull(); // 缺口
    expect(pageText([])).toBeNull();
  });
});

function marked(items: TextItemLike[], spans: Span[]): string {
  return spans.map((s) => items[s.item]!.str.slice(s.start, s.end)).join("|");
}

describe("pdfMatch", () => {
  const items: TextItemLike[] = [{ str: "第三章 隱私" }, { str: "差分隱私在資料中" }, { str: " 加入雜訊，保護" }, { str: "個人資料。" }];

  it("matches across text items while ignoring whitespace", () => {
    const m = matchChunk(items, "資料中加入雜訊，保護個人");
    expect(m.kind).toBe("exact");
    if (m.kind !== "none") expect(marked(items, m.spans)).toBe("資料中|加入雜訊，保護|個人");
  });

  it("uses head and tail anchors when the middle differs (e.g. errata)", () => {
    const pdf: TextItemLike[] = [{ str: "ABCDEFGHIJKL 舊的說法在這裡 MNOPQRSTUVWX" }];
    const m = matchChunk(pdf, "ABCDEFGHIJKL新的說法MNOPQRSTUVWX");
    expect(m.kind).toBe("approximate");
    if (m.kind !== "none") expect(marked(pdf, m.spans)).toBe("ABCDEFGHIJKL 舊的說法在這裡 MNOPQRSTUVWX");
  });

  it("reports none instead of guessing", () => {
    expect(matchChunk(items, "完全不存在的內容").kind).toBe("none");
    expect(matchChunk(items, "   ").kind).toBe("none");
  });

  it("maps NFKC-normalized characters back to the original positions", () => {
    const pdf: TextItemLike[] = [{ str: "ＡＩ模型" }];
    const index = buildIndex(pdf);
    expect(index.key).toBe("AI模型");
    const m = matchChunk(pdf, "AI模型", index);
    expect(m.kind).toBe("exact");
    if (m.kind !== "none") expect(m.spans).toEqual([{ item: 0, start: 0, end: 4 }]);
  });
});

describe("route", () => {
  const routes: Route[] = [
    { name: "overview" },
    { name: "chat" },
    { name: "eval" },
    { name: "eval", dataset: "243" },
    { name: "evaluation", dataset: "248" },
    { name: "evaluation", dataset: "631" },
    { name: "research", dataset: "243" },
    { name: "search", kb: "ipas", k: 5 },
    { name: "search", kb: "ipas", q: "差分隱私 & 同態加密?", k: 12 },
    { name: "page", kb: "ipas", doc: "intermediate2", page: 172 },
    { name: "page", kb: "ipas", doc: "s1", page: 9, chunk: "s1:3-1:0" },
    { name: "page", kb: "ipas", doc: "s1", page: 10, chunk: "s1:3-1:0", returnPage: 9 },
    { name: "document", kb: "ipas", doc: "s1" },
    { name: "document", kb: "ipas", doc: "s1", selectedPage: 9 },
    { name: "chunk", kb: "labor-law", chunk: "law:12:1" },
  ];
  it("round-trips", () => {
    for (const r of routes) expect(parseRoute(formatRoute(r))).toEqual(r);
  });
  it("clamps an invalid k back to the default", () => {
    expect(parseRoute("#/kb/ipas/search?q=x&k=99")).toEqual({ name: "search", kb: "ipas", q: "x", k: 5 });
  });
  it("preserves the original document and evaluation entry points", () => {
    expect(parseRoute("#/")).toEqual({ name: "overview" });
    expect(parseRoute("#/eval?dataset=bad")).toEqual({ name: "eval" });
    expect(formatRoute({ name: "eval" })).toBe("#/eval");
  });
  it("ignores invalid saved page selections without discarding a valid deep link", () => {
    expect(parseRoute("#/kb/ipas/docs/s1?selectedPage=0")).toEqual({ name: "document", kb: "ipas", doc: "s1" });
    expect(parseRoute("#/kb/ipas/docs/s1/pages/5?returnPage=1.5")).toEqual({ name: "page", kb: "ipas", doc: "s1", page: 5 });
  });
  it("falls back to overview for invalid hashes", () => {
    for (const h of ["", "#/kb", "#/kb/ipas/docs/s1/pages/0", "#/kb/ipas/docs/s1/pages/x", "#/kb/%E0%A4%A/chunks/x"]) {
      expect(parseRoute(h)).toEqual({ name: "overview" });
    }
  });
});
