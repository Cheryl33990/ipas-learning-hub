// 一題問答的狀態：依 /api/chat 的 SSE 事件更新。事件順序與意義見 ADR-001。
import type { components } from "../api/schema";

type S = components["schemas"];
export type RankedChunk = S["RankedChunk"];
export type FinalEvent = S["FinalEvent"];
export type ErrorEvent = S["ErrorEvent"];

export type ChatEvent =
  | { event: "retrieval"; data: S["RetrievalEvent"] }
  | { event: "draft"; data: S["DraftEvent"] }
  | { event: "retry"; data: S["RetryEvent"] }
  | { event: "checking"; data: S["CheckingEvent"] }
  | { event: "final"; data: FinalEvent }
  | { event: "error"; data: ErrorEvent };

export type Stage = "sending" | "retrieval" | "drafting" | "checking" | "final" | "error" | "stopped";

export interface Turn {
  id: number;
  model: string;
  question: string;
  stage: Stage;
  hits: RankedChunk[];
  /** 目前這次生成的草稿；retry 時清空 */
  draft: string;
  /** 每次 retry 的原因 */
  retries: string[];
  final?: FinalEvent;
  error?: { message: string; text: string };
  /** 各事件第一次出現時距送出的毫秒數 */
  times: Partial<Record<ChatEvent["event"], number>>;
}

const ENDED: Stage[] = ["final", "error", "stopped"];

export function newTurn(id: number, model: string, question: string): Turn {
  return { id, model, question, stage: "sending", hits: [], draft: "", retries: [], times: {} };
}

export function isDone(turn: Turn): boolean {
  return ENDED.includes(turn.stage);
}

/** 套用一個事件；結束（final／error／stopped）後的事件一律忽略。elapsed 是距送出的毫秒數。 */
export function applyEvent(turn: Turn, ev: ChatEvent, elapsed: number): Turn {
  if (isDone(turn)) return turn;
  const times = ev.event in turn.times ? turn.times : { ...turn.times, [ev.event]: elapsed };
  switch (ev.event) {
    case "retrieval":
      return { ...turn, times, stage: turn.stage === "sending" ? "retrieval" : turn.stage, hits: ev.data.hits };
    case "draft":
      return { ...turn, times, stage: "drafting", draft: turn.draft + ev.data.delta };
    case "checking":
      return { ...turn, times, stage: "checking" };
    case "retry":
      return { ...turn, times, stage: "drafting", draft: "", retries: [...turn.retries, ev.data.reason] };
    case "final":
      return { ...turn, times, stage: "final", final: ev.data };
    case "error":
      return { ...turn, times, stage: "error", error: { message: ev.data.message, text: ev.data.text } };
  }
}

/** 連線或 HTTP 層的失敗（不是後端送的 error 事件）。 */
export function failTurn(turn: Turn, message: string, elapsed?: number): Turn {
  if (isDone(turn)) return turn;
  return { ...turn, stage: "error", error: { message, text: message },
    times: elapsed === undefined ? turn.times : { ...turn.times, error: elapsed } };
}

export function stopTurn(turn: Turn): Turn {
  return isDone(turn) ? turn : { ...turn, stage: "stopped" };
}

// final.generation 是後端 rag.answer 的結果（OpenAPI 只標成物件）；畫面用到的欄位在此定義。
export interface SegmentCheck {
  missing_terms: string[];
  question_terms: string[];
  overlap: number | null;
  flagged: boolean;
  reasons: string[];
  support?: { verdict: "supported" | "partial" | "unsupported" | "unverified"; note: string };
}

export interface Segment {
  text: string;
  citations: string[];
  markers: string[];
  check: SegmentCheck | null;
  warnings?: string[];
}

export interface Source {
  id: string;
  marker: string;
  source_type: "textbook" | "external";
  label: string;
  url?: string;
  license?: string;
  source?: string;
  pdf_page?: number;
}

export interface Generation {
  status: "supported" | "insufficient";
  segments: Segment[];
  sources: Source[];
  repair_attempts?: number;
  verification?: { status: string; error?: string };
  validation?: string;
}

/** 與後端 rag.SUPPORT_WARNINGS 相同的文字，畫面與 /v1（AnythingLLM）的 ⚠ 說法一致。 */
export const SUPPORT_WARNINGS = {
  unsupported: "引用片段沒有直接寫出此句",
  partial: "引用片段只支持此句的一部分",
  unverified: "此句未完成核對",
} as const;

/** 與後端 rag.BASIS_LABELS 相同的依據說法；畫面不直接顯示 textbook_only 這類內部值。 */
export const BASIS_LABELS: Record<string, string> = {
  textbook_only: "只用教材",
  external_only: "只用外部資料（教材未涵蓋）",
  mixed: "教材＋外部資料",
  none: "無依據",
};

/** 與 rag.render_text 相同：來源是一般文件（標籤以「文件 」開頭）時把「教材」改稱「文件」；未知值原樣顯示。 */
export function basisLabel(basis: string, sources: Pick<Source, "label">[]): string {
  const label = BASIS_LABELS[basis] ?? basis;
  return sources.some((s) => s.label.startsWith("文件 ")) ? label.replaceAll("教材", "文件") : label;
}

/**
 * 一句回答要附的 ⚠ 說明（不含 ⚠ 符號），順序與 rag.render_text 相同：
 * 模型核對（部分支持、未直接支持、未完成核對分開寫）→ 字詞核對的原因 → 程式層的來源警告。
 */
export function segmentWarnings(segment: Segment): string[] {
  const out: string[] = [];
  const support = segment.check?.support;
  if (support && support.verdict !== "supported") {
    out.push(`模型核對：${SUPPORT_WARNINGS[support.verdict]}${support.note ? `（${support.note}）` : ""}`);
  }
  if (segment.check?.flagged) out.push(`引用可能不支持此句：${segment.check.reasons.join("；")}`);
  for (const warning of segment.warnings ?? []) out.push(warning);
  return out;
}

export function generationOf(final: FinalEvent): Generation {
  const g = final.generation as Partial<Generation>;
  return {
    ...(g as Generation),
    status: final.status,
    segments: Array.isArray(g.segments) ? g.segments : [],
    sources: Array.isArray(g.sources) ? g.sources : [],
  };
}
