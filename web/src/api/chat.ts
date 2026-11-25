// POST /api/chat 的串流 client：讀 ReadableStream，交給 SseParser，把 data 解析成 JSON 後回呼。
import type { ChatEvent } from "../lib/chat";
import { SseParser } from "../lib/sse";
import { ApiFailure } from "./client";

const KNOWN = new Set(["retrieval", "draft", "retry", "checking", "final", "error"]);

/**
 * 閒置上限：後端每 15 秒送一次心跳註解（server.HEARTBEAT_SECONDS），超過兩個週期仍完全沒收到資料，
 * 就當作連線已中斷（例如 serve 中途結束、而開發 proxy 沒有關閉瀏覽器端的連線），不讓畫面無限停在載入中。
 */
export const IDLE_TIMEOUT_MS = 40_000;

export function idleMessage(idleMs: number): string {
  return `超過 ${Math.round(idleMs / 1000)} 秒沒有收到伺服器的任何資料（含心跳），連線可能已中斷。可以重送此問題。`;
}

export async function streamChat(
  model: string,
  question: string,
  onEvent: (event: ChatEvent) => void,
  signal: AbortSignal,
  idleMs: number = IDLE_TIMEOUT_MS,
): Promise<void> {
  // 閒置計時：送出後開始計，每收到一段資料（含心跳）就重算；到期時中止請求並以失敗結束。
  const idle = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(() => idle.abort(), idleMs);
  };
  const stalled = new Promise<never>((_, reject) => {
    idle.signal.addEventListener("abort", () => reject(new ApiFailure(0, idleMessage(idleMs))), { once: true });
  });
  stalled.catch(() => undefined); // 沒有在等待時到期也不留下未處理的 rejection
  arm();
  try {
    let response: Response;
    try {
      response = await Promise.race([
        fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model, question }),
          signal: AbortSignal.any([signal, idle.signal]),
        }),
        stalled,
      ]);
    } catch (error) {
      if (signal.aborted) return;
      if (idle.signal.aborted) throw new ApiFailure(0, idleMessage(idleMs));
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
    arm();
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    const parser = new SseParser();
    try {
      for (;;) {
        const { done, value } = await Promise.race([reader.read(), stalled]);
        arm();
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
      if (idle.signal.aborted) throw new ApiFailure(0, idleMessage(idleMs));
      throw new ApiFailure(0, `串流中斷：${String(error)}`);
    } finally {
      void reader.cancel().catch(() => undefined);
      try {
        reader.releaseLock();
      } catch {
        // 仍有等待中的 read（閒置逾時）時，部分瀏覽器不允許釋放；cancel 已結束串流
      }
    }
  } finally {
    clearTimeout(timer);
  }
}
