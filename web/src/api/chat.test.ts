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

it("reports a broken response as a stream interruption", async () => {
  const { stream } = mockStream();
  const pending = streamChat("test", "問題", vi.fn(), new AbortController().signal);
  stream.error(new Error("connection lost"));
  await expect(pending).rejects.toThrow("串流中斷");
});
