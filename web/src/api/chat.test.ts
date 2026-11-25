import { afterEach, expect, it, vi } from "vitest";
import { streamChat } from "./chat";

afterEach(() => vi.unstubAllGlobals());

function mockStream() {
  let stream!: ReadableStreamDefaultController<Uint8Array>;
  const cancel = vi.fn();
  const body = new ReadableStream<Uint8Array>({
    start(controller) { stream = controller; },
    cancel,
  });
  vi.stubGlobal("fetch", vi.fn(async () => new Response(body)));
  const send = (value: string) => stream.enqueue(new TextEncoder().encode(value));
  return { stream, cancel, send };
}

it("releases the response after a terminal event and ignores any later frames", async () => {
  const { send, cancel } = mockStream();
  const onEvent = vi.fn();
  const pending = streamChat("test", "問題", onEvent, new AbortController().signal);
  send("event: draft\ndata: {\"delta\":\"草稿\"}\n\n");
  send("event: error\ndata: {\"message\":\"失敗\",\"text\":\"失敗\"}\n\nevent: draft\ndata: {\"delta\":\"晚到\"}\n\n");
  await pending;
  expect(onEvent.mock.calls.map(([event]) => event.event)).toEqual(["draft", "error"]);
  await vi.waitFor(() => expect(cancel).toHaveBeenCalledOnce());
});

it("does not publish a queued frame after the user stops showing a response", async () => {
  const { send, stream } = mockStream();
  const abort = new AbortController();
  const onEvent = vi.fn();
  const pending = streamChat("test", "問題", onEvent, abort.signal);
  send("event: draft\ndata: {\"delta\":\"晚到\"}\n\n");
  abort.abort();
  stream.close();
  await pending;
  expect(onEvent).not.toHaveBeenCalled();
});

// ---- 閒置逾時（審查 I1：serve 中途結束、proxy 不關閉連線時，畫面不可無限停在載入中） ----

it("fails a stream that stops sending anything, and releases it", async () => {
  vi.useFakeTimers();
  try {
    const { send, cancel } = mockStream();
    const onEvent = vi.fn();
    const outcome = streamChat("test", "問題", onEvent, new AbortController().signal, 1000).then(() => "resolved", (e) => e);
    send("event: draft\ndata: {\"delta\":\"半截\"}\n\n");
    await vi.advanceTimersByTimeAsync(999);
    expect(onEvent).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(2);
    const error = await outcome;
    expect(error).toBeInstanceOf(Error);
    expect(String(error.message)).toMatch(/超過 1 秒沒有收到伺服器的任何資料.*可以重送/);
    await vi.waitFor(() => expect(cancel).toHaveBeenCalled());
  } finally {
    vi.useRealTimers();
  }
});

it("treats heartbeat comments as activity, so a slow but alive stream is not cut", async () => {
  vi.useFakeTimers();
  try {
    const { send } = mockStream();
    const onEvent = vi.fn();
    const pending = streamChat("test", "問題", onEvent, new AbortController().signal, 1000);
    for (let i = 0; i < 5; i++) {
      await vi.advanceTimersByTimeAsync(800);
      send(": keepalive\n\n");
    }
    await vi.advanceTimersByTimeAsync(800);
    send("event: final\ndata: {\"text\":\"t\",\"status\":\"supported\",\"basis\":\"textbook_only\",\"generation\":{},\"web_error\":null}\n\n");
    await expect(pending).resolves.toBeUndefined();
    expect(onEvent.mock.calls.map(([event]) => event.event)).toEqual(["final"]);
  } finally {
    vi.useRealTimers();
  }
});

it("times out when the response never starts, and aborts the request", async () => {
  vi.useFakeTimers();
  try {
    let requestSignal: AbortSignal | undefined;
    vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) => {
      requestSignal = init.signal ?? undefined;
      return new Promise<Response>(() => undefined); // 永遠等不到回應標頭
    }));
    const outcome = streamChat("test", "問題", vi.fn(), new AbortController().signal, 1000).then(() => "resolved", (e) => e);
    await vi.advanceTimersByTimeAsync(1001);
    expect(String((await outcome).message)).toMatch(/超過 1 秒/);
    expect(requestSignal?.aborted).toBe(true);
  } finally {
    vi.useRealTimers();
  }
});

it("stays silent when the user stops before the idle limit", async () => {
  vi.useFakeTimers();
  try {
    const { stream } = mockStream();
    const abort = new AbortController();
    const outcome = streamChat("test", "問題", vi.fn(), abort.signal, 1000).then(() => "resolved", (e) => e);
    await vi.advanceTimersByTimeAsync(500);
    abort.abort();
    stream.close();
    await vi.advanceTimersByTimeAsync(2000);
    expect(await outcome).toBe("resolved");
  } finally {
    vi.useRealTimers();
  }
});

it("reports a broken response as a stream interruption", async () => {
  const { stream } = mockStream();
  const pending = streamChat("test", "問題", vi.fn(), new AbortController().signal);
  stream.error(new Error("connection lost"));
  await expect(pending).rejects.toThrow("串流中斷");
});
