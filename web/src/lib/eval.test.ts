import { describe, expect, it } from "vitest";
import { align, overlap, type Ranked } from "./align";
import {
  cellKey,
  citationStats,
  formatPct,
  formatPp,
  EvalDataError,
  loadAnswers,
  loadCitation,
  loadEvidence,
  loadHeldout,
  loadHeldout631,
  loadHeldoutVersion,
  loadReviews,
  loadTestset,
} from "./evalData";
import { niceScale, niceStep, percentTick } from "./scale";
import { intervalScale, tradeoffScales } from "../pages/EvaluationCharts";

// 候選池名次（各分支前 20）：a、b 兩邊都有；c 只在 BM25；d 只在向量；e 兩邊都在前 20、但都不在前 3；
// f 只在 BM25 前 3，向量排第 8（仍在前 20）——這正是不能標成「僅 BM25」的情況（審查 S1）。
const POOL: Record<string, [number | null, number | null]> = {
  a: [1, 3], b: [2, 1], c: [3, null], d: [null, 2], e: [9, 12], f: [3, 8],
};
const r = (chunk_id: string, rank: number): Ranked => ({
  rank, score: 1 / rank, chunk_id, doc: "s1", page_label: "1-1", pdf_page: 5, text: "",
  bm25_rank: POOL[chunk_id]![0], vector_rank: POOL[chunk_id]![1], bm25_matched: POOL[chunk_id]![0] !== null,
});

describe("align", () => {
  const branches = {
    bm25: [r("a", 1), r("b", 2), r("c", 3)],
    vector: [r("b", 1), r("d", 2), r("a", 3)],
    fused: [r("b", 1), r("a", 2), r("e", 3)],
  };

  it("finds each chunk's position in the other columns and single-branch chunks", () => {
    const out = align(branches);
    expect(out.bm25!.map((x) => [x.chunk_id, x.ranks, x.onlyIn])).toEqual([
      ["a", { bm25: 1, vector: 3, fused: 2 }, null],
      ["b", { bm25: 2, vector: 1, fused: 1 }, null],
      ["c", { bm25: 3, vector: null, fused: null }, "bm25"],
    ]);
    expect(out.vector!.find((x) => x.chunk_id === "d")!.onlyIn).toBe("vector");
    // RRF 用各分支前 20 名融合，可能帶入兩欄前 k 名以外的片段；它兩邊都有貢獻，不是單一分支
    const e = out.fused!.find((x) => x.chunk_id === "e")!;
    expect([e.ranks, e.bm25_rank, e.vector_rank, e.onlyIn]).toEqual([{ bm25: null, vector: null, fused: 3 }, 9, 12, null]);
    expect(overlap(branches)).toBe(2);
  });

  it("judges single-branch chunks by the RRF pool, not by the top k", () => {
    // f 在 BM25 前 3，但不在向量前 3（向量排第 8）：兩分支都計入 RRF，不得標成「僅 BM25」
    const out = align({ bm25: [r("f", 1), r("c", 2)], vector: [r("d", 1), r("b", 2)], fused: [r("f", 1), r("d", 2)] });
    for (const column of [out.bm25!, out.fused!]) expect(column.find((x) => x.chunk_id === "f")!.onlyIn).toBeNull();
    expect(out.bm25!.find((x) => x.chunk_id === "c")!.onlyIn).toBe("bm25");
    expect(out.fused!.find((x) => x.chunk_id === "d")!.onlyIn).toBe("vector");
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
    // 用畫面實際使用的 formatPct，不另寫一份捨入（審查次要項 7）
    const shown = (run: typeof h.original) =>
      Object.fromEntries(Object.entries(run.methods).map(([m, s]) => [m, [s.n, formatPct(s.accuracy)]]));
    expect(shown(h.original)).toEqual({ bm25: [243, "81.9%"], vector: [243, "84.0%"], hybrid: [243, "87.2%"] });
    // README 與儀表板以兩位小數顯示成對差和信賴區間。
    const diff = h.original.paired.hybrid!;
    expect([diff.accuracy_diff, ...diff.accuracy_diff_ci95]).toEqual([0.0535, 0.0165, 0.0905]);
    expect(formatPp(diff.accuracy_diff)).toBe("+5.35");
    expect(shown(h.reparsed)).toEqual({ bm25: [248, "82.3%"], vector: [248, "83.5%"], hybrid: [248, "87.9%"] });
  });

  it("heldout 631 questions (2026-12-02, current headline)", () => {
    const h = loadHeldout631();
    const shown = Object.fromEntries(Object.entries(h.run.methods).map(([m, s]) => [m, [s.n, formatPct(s.accuracy)]]));
    expect(shown).toEqual({ bm25: [631, "81.1%"], vector: [631, "84.2%"], hybrid: [631, "86.2%"] });
    const diff = h.run.paired.hybrid!;
    expect([diff.accuracy_diff, ...diff.accuracy_diff_ci95]).toEqual([0.0507, 0.0254, 0.0761]);
    expect(formatPp(diff.accuracy_diff)).toBe("+5.07");
    const v = loadHeldoutVersion("631");
    expect(v.description).toBe("13 份試卷，排除開發期間用過的 69 題；243 題與先前相同、388 題新加入，全部重跑。");
    expect(v.version).toBe("5cf95a2");
    expect(v.source).toBe("data/evaluation/heldout-631-2026-12/summary.json");
    const raw = structuredClone(h) as unknown as { composition: { new: number } };
    raw.composition.new = 389; // 加總不等於 631 題
    expect(() => loadHeldout631(raw)).toThrow(/composition/);
  });

  it("describes the 248-question version from the summary file, not from hard-coded text (審查次要項 2)", () => {
    const v = loadHeldoutVersion("248");
    expect(v.description).toBe("225 題沿用、18 題修正切題、5 題新增切出。後兩者共 23 題補跑。");
    expect(v.version).toBe("54cb88d（23 題補跑）");
    expect([v.setup.k, v.setup.temperature, v.setup.web]).toEqual([5, 0, "none"]);
    const raw = structuredClone(loadHeldout()) as unknown as { reparsed: { composition: { added: number } } };
    raw.reparsed.composition.added = 6; // 加總不等於 248 題
    expect(() => loadHeldout(raw)).toThrow(/composition/);
  });

  it("model citation check catches 67% of swapped citations, lexical check 54%", () => {
    const c = loadCitation();
    const swapped = citationStats(c.rows, "swapped");
    expect(swapped.total).toBe(94);
    expect(Math.round(swapped.modelFlagged * 100)).toBe(67);
    expect(Math.round(swapped.lexicalFlagged * 100)).toBe(54);
  });

  it("other committed files match the documented results, not just their sizes (審查次要項 7)", () => {
    // docs/retrieval-experiments.md「新測試集 v1」：26 題可回答題的證據完整題數
    const t = loadTestset();
    const complete = Object.fromEntries(t.cells.map((c) => [cellKey(c), `${c.k5.evidence_complete}/${c.k5.of}`]));
    expect(t.baseline).toBe("c400-s300/bge-m3/hybrid");
    expect([complete["c400-s300/bge-m3/hybrid"], complete["c400-s300/bm25"], complete["c400-s300/bge-m3/vector"]])
      .toEqual(["21/26", "18/26", "18/26"]);
    expect(t.case_counts).toMatchObject({ total: 30, answerable: 26, unanswerable: 4 });
    expect(loadEvidence().labels.status).toBe("ai-provisional");
    // docs/evaluation.md「回答層測試」：可答題誤拒 2／26、無答案題 3／4 與 2／4 依據不足、長情境 5／5
    const a = Object.fromEntries(loadAnswers().groups.map((g) => [g.key, [g.counts.n, g.counts.insufficient]]));
    expect(a).toEqual({ textbook_answerable: [26, 2], textbook_unanswerable: [4, 3], production_unanswerable: [4, 2] });
    expect(loadAnswers().long_scenario_choice).toMatchObject({ correct: 5, of: 5 });
    expect(loadReviews().map((r) => r.counts.length)).toEqual([2, 1, 1]);
  });

  it("chart axes cover the data instead of fixed ranges (審查次要項 2)", () => {
    expect([niceStep(0.06, 4), niceStep(450, 4), niceStep(0.14, 4)]).toEqual([0.02, 200, 0.05]);
    expect(niceScale(0.819, 0.879, 4)).toEqual({ min: 0.8, max: 0.88, ticks: [0.8, 0.82, 0.84, 0.86, 0.88] });
    expect(percentTick(0.875)).toBe("87.5");
    // 現有資料剛好落在舊的固定範圍內，所以另外用超出範圍的資料檢查軸會跟著資料變
    const base = loadHeldoutVersion("248");
    const shifted = {
      ...base,
      results: base.results.map((r) => ({ ...r, accuracy: r.accuracy + 0.08, retrieval_ms_p50: r.retrieval_ms_p50 * 4 })),
      paired: base.paired.map((p) => ({ ...p, accuracy_diff_ci95: [p.accuracy_diff_ci95[0] - 0.1, p.accuracy_diff_ci95[1] + 0.1] as [number, number] })),
    };
    for (const data of [loadHeldoutVersion("243"), base, loadHeldoutVersion("631"), shifted]) {
      const s = intervalScale(data);
      expect(s.ticks).toContain(0);
      for (const row of data.paired) for (const x of row.accuracy_diff_ci95) expect(x >= s.min && x <= s.max).toBe(true);
      const { xs, ys } = tradeoffScales(data);
      expect(xs.min).toBe(0);
      for (const row of data.results) {
        expect(row.retrieval_ms_p50).toBeLessThanOrEqual(xs.max);
        expect(row.accuracy >= ys.min && row.accuracy <= ys.max).toBe(true);
      }
    }
  });

  it("fails loudly on missing fields instead of showing zeros", () => {
    expect(() => loadTestset({ cells: [] })).toThrow(EvalDataError);
    expect(() => loadCitation({ rows: [{ case: "x", variant: "other", verdict: "supported" }] })).toThrow(/rows\.x/);
    expect(() => loadHeldout({ setup: { k: 5, temperature: 0, web: "none" }, original: { methods: { bm25: { n: 1 } } }, reparsed: { methods: {} } })).toThrow(
      /original\.methods\.bm25/,
    );
    expect(() => loadHeldout({ setup: {}, original: { methods: {} }, reparsed: { methods: {} } })).toThrow(/setup\.k/);
  });
});
