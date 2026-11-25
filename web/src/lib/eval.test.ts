import { describe, expect, it } from "vitest";
import { align, overlap, type Ranked } from "./align";
import {
  citationStats,
  formatPp,
  EvalDataError,
  loadAnswers,
  loadCitation,
  loadEvidence,
  loadHeldout,
  loadReviews,
  loadTestset,
} from "./evalData";

const r = (chunk_id: string, rank: number): Ranked => ({ rank, score: 1 / rank, chunk_id, doc: "s1", page_label: "1-1", pdf_page: 5 });

describe("align", () => {
  const branches = {
    bm25: [r("a", 1), r("b", 2), r("c", 3)],
    vector: [r("b", 1), r("d", 2), r("a", 3)],
    fused: [r("b", 1), r("a", 2), r("e", 3)],
  };

  it("finds each chunk's rank in the other columns and single-branch chunks", () => {
    const out = align(branches);
    expect(out.bm25!.map((x) => [x.chunk_id, x.ranks, x.onlyIn])).toEqual([
      ["a", { bm25: 1, vector: 3, fused: 2 }, null],
      ["b", { bm25: 2, vector: 1, fused: 1 }, null],
      ["c", { bm25: 3, vector: null, fused: null }, "bm25"],
    ]);
    expect(out.vector!.find((x) => x.chunk_id === "d")!.onlyIn).toBe("vector");
    // RRF 用各分支前 20 名融合，可能帶入兩欄前 k 名以外的片段
    expect(out.fused!.find((x) => x.chunk_id === "e")!.ranks).toEqual({ bm25: null, vector: null, fused: 3 });
    expect(overlap(branches)).toBe(2);
  });

  it("does not claim single-branch chunks when there are no vectors", () => {
    const out = align({ bm25: [r("a", 1)], vector: null, fused: null });
    expect(out.bm25![0]!.onlyIn).toBeNull();
    expect(out.vector).toBeNull();
    expect(overlap({ bm25: [r("a", 1)], vector: null, fused: null })).toBeNull();
  });
});

// 下列期望值來自 README 與 docs/evaluation.md；儀表板顯示的數字必須與文件一致
describe("eval data matches the documented results", () => {
  it("heldout 243 and 248 questions", () => {
    const h = loadHeldout();
    const pct = (x: number) => Math.round(x * 1000) / 10;
    expect(Object.fromEntries(Object.entries(h.original.methods).map(([m, s]) => [m, [s.n, pct(s.accuracy)]]))).toEqual({
      bm25: [243, 81.9],
      vector: [243, 84],
      hybrid: [243, 87.2],
    });
    // README 寫 +5.3（CI +1.7～+9.0）；原始值剛好在 .x5，四捨五入方式不同會差 0.1，所以儀表板顯示到兩位小數
    const diff = h.original.paired.hybrid!;
    expect([diff.accuracy_diff, ...diff.accuracy_diff_ci95]).toEqual([0.0535, 0.0165, 0.0905]);
    expect(formatPp(diff.accuracy_diff)).toBe("+5.35");
    expect(Object.fromEntries(Object.entries(h.reparsed.methods).map(([m, s]) => [m, [s.n, pct(s.accuracy)]]))).toEqual({
      bm25: [248, 82.3],
      vector: [248, 83.5],
      hybrid: [248, 87.9],
    });
  });

  it("model citation check catches 67% of swapped citations, lexical check 54%", () => {
    const c = loadCitation();
    const swapped = citationStats(c.rows, "swapped");
    expect(swapped.total).toBe(94);
    expect(Math.round(swapped.modelFlagged * 100)).toBe(67);
    expect(Math.round(swapped.lexicalFlagged * 100)).toBe(54);
  });

  it("loads the other committed evaluation files", () => {
    const t = loadTestset();
    expect(t.cells).toHaveLength(20);
    expect(t.case_counts.total).toBe(30);
    expect(loadEvidence().labels.status).toBe("ai-provisional");
    const a = loadAnswers();
    expect(a.groups.map((g) => g.counts.n)).toEqual([26, 4, 4]);
    expect(loadReviews().map((r) => r.counts.length)).toEqual([2, 1, 1]);
  });

  it("fails loudly on missing fields instead of showing zeros", () => {
    expect(() => loadTestset({ cells: [] })).toThrow(EvalDataError);
    expect(() => loadCitation({ rows: [{ case: "x", variant: "other", verdict: "supported" }] })).toThrow(/rows\.x/);
    expect(() => loadHeldout({ setup: {}, original: { methods: { bm25: { n: 1 } } }, reparsed: { methods: {} } })).toThrow(
      /original\.methods\.bm25/,
    );
  });
});
