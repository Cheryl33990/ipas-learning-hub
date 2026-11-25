import { describe, expect, it } from "vitest";
import { applyEvent, failTurn, generationOf, newTurn, stopTurn, type ChatEvent, type Turn } from "./chat";
import { SseParser } from "./sse";

describe("SseParser", () => {
  const stream =
    ": keepalive\n\nevent: retrieval\ndata: {\"hits\":[]}\n\nevent: draft\ndata: {\"delta\":\"第一句\"}\n\n" +
    "event: final\r\ndata: {\"a\":1}\r\ndata: {\"b\":2}\r\n\r\n";
  const expected = [
    { event: "retrieval", data: '{"hits":[]}' },
    { event: "draft", data: '{"delta":"第一句"}' },
    { event: "final", data: '{"a":1}\n{"b":2}' },
  ];

  it("parses whole streams and ignores comments", () => {
    expect(new SseParser().feed(stream)).toEqual(expected);
  });

  it("gives the same events however the stream is split", () => {
    for (const size of [1, 2, 3, 7, 13]) {
      const parser = new SseParser();
      const out = [];
      for (let i = 0; i < stream.length; i += size) out.push(...parser.feed(stream.slice(i, i + size)));
      expect(out).toEqual(expected);
    }
  });

  it("waits for the blank line before dispatching", () => {
    const parser = new SseParser();
    expect(parser.feed("event: draft\ndata: {}")).toEqual([]);
    expect(parser.feed("\n")).toEqual([]);
    expect(parser.feed("\n")).toEqual([{ event: "draft", data: "{}" }]);
  });
});

function run(events: ChatEvent[]): Turn {
  return events.reduce((t, ev, i) => applyEvent(t, ev, i * 100), newTurn(1, "rag", "題目"));
}

const final = { event: "final", data: { text: "狀態：有依據", status: "supported", basis: "textbook_only", generation: {}, web_error: null } } as const;

describe("chat turn", () => {
  it("follows the normal flow and records first-seen times", () => {
    const t = run([
      { event: "retrieval", data: { hits: [] } },
      { event: "draft", data: { delta: "甲" } },
      { event: "draft", data: { delta: "乙" } },
      { event: "checking", data: {} },
      final,
    ]);
    expect(t.stage).toBe("final");
    expect(t.draft).toBe("甲乙");
    expect(t.times).toEqual({ retrieval: 0, draft: 100, checking: 300, final: 400 });
  });

  it("clears the draft on retry and keeps the reason", () => {
    const t = run([
      { event: "draft", data: { delta: "錯的草稿" } },
      { event: "checking", data: {} },
      { event: "retry", data: { reason: "引用了不存在的 id" } },
      { event: "draft", data: { delta: "新草稿" } },
    ]);
    expect(t.stage).toBe("drafting");
    expect(t.draft).toBe("新草稿");
    expect(t.retries).toEqual(["引用了不存在的 id"]);
  });

  it("ends on error and ignores later events", () => {
    const t = run([
      { event: "error", data: { message: "無法連線", text: "⚠ 無法產生有依據的解答" } },
      { event: "draft", data: { delta: "不該出現" } },
      final,
    ]);
    expect(t.stage).toBe("error");
    expect(t.draft).toBe("");
    expect(t.final).toBeUndefined();
  });

  it("stop and transport failures do not override a finished turn", () => {
    const done = run([final]);
    expect(stopTurn(done)).toBe(done);
    expect(failTurn(done, "x")).toBe(done);
    expect(stopTurn(newTurn(2, "rag", "q")).stage).toBe("stopped");
    expect(failTurn(newTurn(3, "rag", "q"), "連不到").error?.message).toBe("連不到");
  });

  it("reads generation defensively", () => {
    const g = generationOf({ ...final.data, generation: { segments: "bad" } });
    expect(g.segments).toEqual([]);
    expect(g.sources).toEqual([]);
    expect(g.status).toBe("supported");
  });
});
