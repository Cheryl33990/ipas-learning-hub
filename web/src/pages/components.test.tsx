// 元件層的畫面保證（審查 I3）：以 react-dom/server 渲染成 HTML 檢查，不需要瀏覽器或額外套件。
// 檢查的是使用者看到的結果：未核對草稿不得呈現成有依據、final 取代草稿、各欄順序等於 API、⚠ 說明與 /v1 一致。
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { align, BRANCHES, type Ranked } from "../lib/align";
import { applyEvent, failTurn, newTurn, stopTurn, type ChatEvent, type Segment, type Turn } from "../lib/chat";
import { TurnView } from "./ChatTurn";
import { Column, ComparisonTable, comparisonRows, DataVersion, kbOptionLabel } from "./SearchColumns";
import { CopyableIdentifier } from "../ui";

const noop = () => undefined;
const html = (turn: Turn) => renderToStaticMarkup(<TurnView turn={turn} onCite={noop} onInspect={noop} />);
const run = (events: ChatEvent[], from: Turn = newTurn(1, "rag", "題目")) => events.reduce((t, ev, i) => applyEvent(t, ev, i), from);

const DRAFT = "草稿第一句尚未核對";
const drafting = run([
  { event: "retrieval", data: { hits: [] } },
  { event: "draft", data: { delta: DRAFT } },
]);

function finalEvent(segments: Segment[], status: "supported" | "insufficient" = "supported", extra: object = {}): ChatEvent {
  return {
    event: "final",
    data: {
      text: "完整文字", status, basis: "textbook_only", web_error: null,
      generation: { segments, sources: [{ id: "s1:1-1:0", marker: "教材1", source_type: "textbook", label: "教材 1-1" }], ...extra },
    },
  };
}
const sentence = (text: string, extra: Partial<Segment> = {}): Segment =>
  ({ text, citations: ["s1:1-1:0"], markers: ["教材1"], check: null, warnings: [], ...extra });

describe("chat turn rendering", () => {
  it("shows a draft only as unverified, never with a grounded status", () => {
    for (const turn of [drafting, applyEvent(drafting, { event: "checking", data: {} }, 9)]) {
      const out = html(turn);
      expect(out).toContain("未經引用檢查的草稿");
      expect(out).toContain(DRAFT);
      expect(out).not.toMatch(/class="status /);
      expect(out).not.toContain("有依據");
    }
  });

  it("replaces the draft with the checked answer when final arrives", () => {
    const out = html(applyEvent(drafting, finalEvent([sentence("核對後的回答。")]), 9));
    expect(out).not.toContain("未經引用檢查的草稿");
    expect(out).not.toContain(DRAFT);
    expect(out).toContain('class="status supported"');
    expect(out).toContain("核對後的回答。");
  });

  it("drops the draft on retry and on errors; a stopped draft stays labelled unverified", () => {
    const retried = applyEvent(drafting, { event: "retry", data: { reason: "引用了不存在的 id" } }, 9);
    expect(html(retried)).not.toContain(DRAFT);
    for (const failed of [
      applyEvent(drafting, { event: "error", data: { message: "m", text: "⚠ 無法產生有依據的解答" } }, 9),
      failTurn(drafting, "串流中斷"),
    ]) {
      const out = html(failed);
      expect(out).not.toContain(DRAFT);
      expect(out).toContain('role="alert"');
      expect(out).not.toMatch(/class="status /);
    }
    const stopped = html(stopTurn(drafting));
    expect(stopped).toContain("未經引用檢查的草稿");
    expect(stopped).toContain("已停止接收回覆");
    expect(stopped).not.toMatch(/class="status /);
  });

  it("shows the basis in words and how many repairs the answer needed (審查次要項 5)", () => {
    const out = html(run([finalEvent([sentence("修正後的回答。")], "supported", { repair_attempts: 1 })]));
    expect(out).toContain("有依據（只用教材）");
    expect(out).not.toContain("textbook_only");
    expect(out).toContain("引用檢查後重新生成 1 次才通過");
    const plain = html(run([finalEvent([sentence("一次通過。")], "supported", { repair_attempts: 0 })]));
    expect(plain).not.toContain("重新生成");
  });

  it("marks each problem sentence with ⚠ and the same wording as /v1 (審查 I4)", () => {
    const check = (extra: object) => ({ missing_terms: [], question_terms: [], overlap: null, flagged: false, reasons: [], ...extra });
    const out = html(run([finalEvent([
      sentence("RAG 透過 fine-tuning 降低幻覺。", { check: check({ flagged: true, reasons: ["引用片段中找不到：fine-tuning"] }) }),
      sentence("部分支持的句子。", { check: check({ support: { verdict: "partial", note: "只提到一半" } }) }),
      sentence("沒有直接寫出的句子。", { check: check({ support: { verdict: "unsupported", note: "" } }) }),
      sentence("未完成核對的句子。", { check: check({ support: { verdict: "unverified", note: "" } }) }),
      sentence("沒有引用的推論。", { citations: [], markers: [], warnings: ["此句沒有引用，未經核對"] }),
      sentence("正常的句子。", { check: check({ support: { verdict: "supported", note: "" } }) }),
    ])]));
    expect(out).toContain("⚠ 引用可能不支持此句：引用片段中找不到：fine-tuning");
    expect(out).toContain("⚠ 模型核對：引用片段只支持此句的一部分（只提到一半）");
    expect(out).toContain("⚠ 模型核對：引用片段沒有直接寫出此句");
    expect(out).toContain("⚠ 模型核對：此句未完成核對");
    expect(out).toContain("⚠ 此句沒有引用，未經核對");
    expect(out.match(/⚠/g)).toHaveLength(5); // 正常的句子沒有 ⚠
    expect(out).not.toContain("引用核對有疑慮");
  });

  it("never shows a green answer when a cited sentence is in doubt (UI/UX 審查 C01)", () => {
    const check = (extra: object) => ({ missing_terms: [], question_terms: [], overlap: 0.5, flagged: false, reasons: [], ...extra });
    // mis-cited-sentence：後端判定有依據，但唯一一句被字詞核對標記、模型核對卻說支持
    const doubtful = html(run([finalEvent([
      sentence("RAG 透過 fine-tuning 降低幻覺。", { check: check({ flagged: true, reasons: ["引用片段中找不到：fine-tuning"], support: { verdict: "supported", note: "" } }) }),
    ])]));
    expect(doubtful).toContain('class="status supported" data-tone="warning"');
    expect(doubtful).toContain("有依據（只用教材）"); // 後端的判定文字原樣保留
    expect(doubtful).toContain("1 句驗證不一致");
    expect(doubtful).toContain("後端判定有依據，但有 1 句引用需要再確認");
    expect(doubtful).not.toContain('data-tone="success"');
    const clean = html(run([finalEvent([sentence("正常的句子。", { check: check({ support: { verdict: "supported", note: "" } }) })])]));
    expect(clean).toContain('class="status supported" data-tone="success"');
    expect(clean).toContain("1 句通過");
    // 執行狀態「完成」是中性色，不是綠色
    expect(clean).toMatch(/class="ui-badge ui-tone-neutral stage final"[^>]*>完成</);
  });

  it("says the lexical and model checks disagree without picking a side (UI/UX 審查 C02)", () => {
    const check = (extra: object) => ({ missing_terms: [], question_terms: [], overlap: 0.5, flagged: false, reasons: [], ...extra });
    const out = html(run([finalEvent([
      sentence("字詞標記、模型支持。", { check: check({ flagged: true, reasons: ["找不到某詞"], support: { verdict: "supported", note: "" } }) }),
      sentence("字詞沒標記、模型不支持。", { check: check({ support: { verdict: "unsupported", note: "" } }) }),
      sentence("兩者都有疑慮。", { check: check({ flagged: true, reasons: ["找不到某詞"], support: { verdict: "unsupported", note: "" } }) }),
    ])]));
    expect(out.match(/驗證結果不一致，需進一步確認/g)).toHaveLength(2);
    expect(out).toContain("2 句驗證不一致 · 1 句需確認");
  });
});

// ---- 檢索除錯頁 ----

const hit = (chunk_id: string, rank: number, bm25_rank: number | null, vector_rank: number | null, bm25_matched = bm25_rank !== null): Ranked =>
  ({ rank, score: 1 / (60 + rank), chunk_id, doc: "s1", page_label: "1-1", pdf_page: 1, text: `片段 ${chunk_id} 的內容`, bm25_rank, vector_rank, bm25_matched });
const RESULT = {
  bm25: [hit("a", 1, 1, null), hit("b", 2, 2, 8), hit("c", 3, 3, 4)],
  // d：BM25 分數為 0；f：BM25 有分數但名次在前 20 之外
  vector: [hit("d", 1, null, 1), hit("e", 2, 12, 2), hit("c", 3, 3, 4), hit("f", 4, null, 5, true)],
  fused: [hit("c", 1, 3, 4), hit("b", 2, 2, 8), hit("e", 3, 12, 2)],
};
const ids = (out: string) => [...out.matchAll(/class="ranked-select" data-chunk-id="([^"]+)"/g)].map((m) => m[1]);

describe("retrieval debug columns", () => {
  const aligned = align(RESULT);
  const column = (branch: (typeof BRANCHES)[number]) => renderToStaticMarkup(
    <Column branch={branch} rows={aligned[branch]} k={3} pool={20} vectorAvailable onHover={noop} onSelect={noop} />,
  );

  it("renders every column in exactly the order the API returned", () => {
    for (const branch of BRANCHES) expect(ids(column(branch))).toEqual(RESULT[branch].map((r) => r.chunk_id));
  });

  it("shows pool ranks and only calls a chunk single-branch when the other pool lacks it", () => {
    const bm25 = column("bm25");
    const rowOf = (out: string, id: string) => out.split("<li").find((li) => li.includes(`>${id}<`))!;
    expect(rowOf(bm25, "a")).toContain("僅 BM25");
    expect(rowOf(bm25, "a")).toContain("向量 前 20 名外");
    expect(rowOf(bm25, "b")).toContain("向量 #8"); // 不在向量前 3，但在前 20：計入 RRF，不是單一分支
    expect(rowOf(bm25, "b")).not.toContain("僅");
    expect(rowOf(column("fused"), "e")).toContain("BM25 #12");
    // 次要項 3：不在 BM25 候選池的兩種情況要分開寫
    const vector = column("vector");
    expect(rowOf(vector, "d")).toContain("BM25 未命中（0 分）");
    expect(rowOf(vector, "f")).toContain("BM25 前 20 名外");
    expect(rowOf(vector, "f")).not.toContain("未命中");
  });

  it("shows the full index id and embedding revision of the data that was searched (審查 I2)", () => {
    const id = "f".repeat(64);
    const out = renderToStaticMarkup(<DataVersion fromSearch version={{ index_id: id, method: "hybrid", vector_available: true,
      embedding: { name: "BAAI/bge-m3", revision: "5617a9f61b028005a4858fdac845db406aefb181", dimensions: 1024 } }} />);
    // 檢查顯示出來的文字（不是 title 屬性）：完整索引 ID 與 revision 都要看得到
    const visible = out.replace(/<[^>]+>/g, "");
    expect(visible).toContain(id);
    expect(visible).toContain("5617a9f61b028005a4858fdac845db406aefb181");
    expect(out).toContain("本次檢索的資料版本");
    const bm25Only = renderToStaticMarkup(<DataVersion fromSearch={false} version={{ index_id: id, method: "bm25", embedding: null }} />);
    expect(bm25Only).toContain("此索引沒有向量");
  });
});

describe("retrieval comparison table (UI/UX 審查 S06–S08)", () => {
  const aligned = align(RESULT);
  const out = renderToStaticMarkup(<ComparisonTable rows={comparisonRows(aligned)} k={3} pool={20} vectorAvailable
    onSelect={noop} docNames={new Map([["s1", "合成教材"]])} />);
  const rowOf = (id: string) => out.split("<li").find((li) => li.includes(`data-chunk-id="${id}"`))!;

  it("lists the union of all three top-k lists, RRF order first", () => {
    expect([...out.matchAll(/<li class="compare-row" data-chunk-id="([^"]+)"/g)].map((m) => m[1])).toEqual(["c", "b", "e", "a", "d", "f"]);
  });

  it("shows document name, page and content before the chunk id", () => {
    const row = rowOf("a");
    expect(row.indexOf("合成教材 · 頁碼 1-1")).toBeLessThan(row.indexOf("片段 a 的內容"));
    expect(row.indexOf("片段 a 的內容")).toBeLessThan(row.indexOf(">a<"));
  });

  it("separates out-of-top-k, out-of-pool and BM25 no-match, and labels every score with its scale", () => {
    expect(rowOf("b")).toContain("前 3 名外"); // 向量 #8：沒進前 3，但在候選池
    expect(rowOf("b")).toContain("候選池 #8");
    expect(rowOf("a")).toContain("前 20 名外"); // 不在向量候選池
    expect(rowOf("d")).toContain("未命中（0 分）");
    expect(rowOf("f")).not.toContain("未命中");
    for (const scale of ["BM25</span>", "cos</span>", "RRF</span>"]) expect(out).toContain(`score-scale">${scale}`);
  });
});

describe("CopyableIdentifier", () => {
  it("keeps the full value available while showing a shortened one", () => {
    const id = "d6feb1f02420613cb66934e3e751ff4f09236a39d55dd1314ead9f68742ca142";
    const out = renderToStaticMarkup(<CopyableIdentifier value={id} label="索引 ID" />);
    expect(out).toContain(`title="${id}"`);
    expect(out).toContain(`<span class="sr-only">${id}</span>`);
    expect(out).toContain("d6feb1f0…42ca142".replace("42ca142", "2ca142"));
    expect(out).toContain('aria-label="複製索引 ID"');
  });
});

describe("knowledge base option label (UI/UX 審查 S02)", () => {
  it("names the only document, otherwise counts documents without picking one", () => {
    expect(kbOptionLabel("syn", ["合成教材"])).toBe("syn · 合成教材");
    expect(kbOptionLabel("ipas", ["初級科目 1", "初級科目 2", "中級科目 1", "中級科目 2", "中級科目 3"])).toBe("ipas · 5 份文件");
    expect(kbOptionLabel("empty", [])).toBe("empty");
  });
});
