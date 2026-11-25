// POST /api/chat 的串流 client：讀 ReadableStream，交給 SseParser，把 data 解析成 JSON 後回呼。
import type { ChatEvent } from "../lib/chat";
import { SseParser } from "../lib/sse";
import { ApiFailure } from "./client";

const KNOWN = new Set(["retrieval", "draft", "retry", "checking", "final", "error"]);

export async function streamChat(
  model: string,
  question: string,
  onEvent: (event: ChatEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  let response: Response;
  try {
    response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, question }),
      signal,
    });
  } catch (error) {
    if (signal.aborted) return;
    throw new ApiFailure(0, "連不到本機服務；請先啟動 serve（預設 127.0.0.1:8100）");
  }
  if (!response.ok || !response.body) {
    let message = `HTTP ${response.status}`;
    try {
      const body = await response.json();
      message = body?.error?.message ?? body?.detail?.[0]?.msg ?? message;
    } catch {
      // 非 JSON 錯誤（例如 proxy 連不到 serve）
    }
    throw new ApiFailure(response.status, message);
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  const parser = new SseParser();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      for (const ev of parser.feed(value)) {
        if (!KNOWN.has(ev.event)) continue;
        if (signal.aborted) return;
        onEvent({ event: ev.event, data: JSON.parse(ev.data) } as ChatEvent);
        if (ev.event === "final" || ev.event === "error") return;
      }
    }
  } catch (error) {
    if (signal.aborted) return;
    throw new ApiFailure(0, `串流中斷：${String(error)}`);
  } finally {
    void reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
