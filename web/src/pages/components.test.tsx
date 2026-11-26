// 元件層的畫面保證（審查 I3）：以 react-dom/server 渲染成 HTML 檢查，不需要瀏覽器或額外套件。
// 檢查的是使用者看到的結果：未核對草稿不得呈現成有依據、final 取代草稿、各欄順序等於 API、⚠ 說明與 /v1 一致。
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { align, BRANCHES, type Ranked } from "../lib/align";
import { applyEvent, failTurn, newTurn, stopTurn, type ChatEvent, type Segment, type Turn } from "../lib/chat";
import { TurnView } from "./ChatTurn";
import { Column, DataVersion } from "./SearchColumns";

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
});

// ---- 檢索除錯頁 ----

const hit = (chunk_id: string, rank: number, bm25_rank: number | null, vector_rank: number | null, bm25_matched = bm25_rank !== null): Ranked =>
  ({ rank, score: 1 / (60 + rank), chunk_id, doc: "s1", page_label: "1-1", pdf_page: 1, bm25_rank, vector_rank, bm25_matched });
const RESULT = {
  bm25: [hit("a", 1, 1, null), hit("b", 2, 2, 8), hit("c", 3, 3, 4)],
  // d：BM25 分數為 0；f：BM25 有分數但名次在前 20 之外
  vector: [hit("d", 1, null, 1), hit("e", 2, 12, 2), hit("c", 3, 3, 4), hit("f", 4, null, 5, true)],
  fused: [hit("c", 1, 3, 4), hit("b", 2, 2, 8), hit("e", 3, 12, 2)],
};
const ids = (out: string) => [...out.matchAll(/ranked-select"[^>]*>([^<]+)</g)].map((m) => m[1]);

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
