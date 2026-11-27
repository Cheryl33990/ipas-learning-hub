// 聊天的一輪：問題、階段、未核對草稿、錯誤與最終回答。只依賴 lib/chat，不載入 PDF，方便以元件測試檢查
// 「未核對的草稿不得呈現成有依據」與「final 取代草稿」等畫面保證。
// 畫面把三件事分開（UI/UX 審查 C01）：執行狀態（串流是否正常結束）、回答依據（後端 status／basis 原文）、
// 引用核對（逐句結果彙總）。只有依據成立且每句都通過核對時才用綠色。
import {
  answerTone, basisLabel, citationSummary, CONFLICT_NOTE, generationOf, isDone, reviewSegment, segmentWarnings,
  type CitationSummary, type Stage, type Turn,
} from "../lib/chat";
import { Accordion, Badge, Button, Icon, type Tone } from "../ui";
import type { Citation } from "./CitationChecks";

export const STAGE: Record<Stage, string> = {
  sending: "送出中",
  retrieval: "已檢索，等待生成",
  drafting: "生成中（草稿）",
  checking: "檢查引用中",
  final: "完成",
  error: "失敗",
  stopped: "已停止顯示",
};

/** 執行狀態只說明串流有沒有正常結束；「完成」不代表回答正確，所以不用綠色。 */
const STAGE_TONE: Record<Stage, Tone> = {
  sending: "info", retrieval: "info", drafting: "info", checking: "info", final: "neutral", error: "danger", stopped: "neutral",
};

function seconds(ms?: number): string {
  return ms === undefined ? "—" : `${(ms / 1000).toFixed(1)} s`;
}

export function Timeline({ turn }: { turn: Turn }) {
  const t = turn.times;
  return (
    <p className="timeline small muted">
      檢索 {seconds(t.retrieval)} · 第一段草稿 {seconds(t.draft)} · 檢查 {seconds(t.checking)}{" "}
      {turn.stage === "error" && `失敗 ${seconds(t.error)}`}
      {turn.stage === "final" && `完成 ${seconds(t.final)}`}
      {turn.retries.length > 0 && ` · 修正 ${turn.retries.length} 次`}
    </p>
  );
}

/** 引用核對的彙總文字，例如「3 句通過 · 1 句驗證不一致」。 */
export function summaryText(s: CitationSummary): string {
  const parts = [
    s.passed && `${s.passed} 句通過`,
    s.conflict && `${s.conflict} 句驗證不一致`,
    s.review && `${s.review} 句需確認`,
    s.unverified && `${s.unverified} 句未核對`,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "沒有可核對的句子";
}

function Answer({
  turn,
  onCite,
  active,
}: {
  turn: Turn;
  onCite: (citation: Citation, marker: string) => void;
  active?: string;
}) {
  if (!turn.final) return null;
  const g = generationOf(turn.final);
  const byId = new Map(g.sources.map((s) => [s.id, s]));
  const repaired = g.repair_attempts ?? turn.retries.length;
  const summary = citationSummary(g.segments);
  const tone = answerTone(turn.final.status, summary);
  const doubts = summary.conflict + summary.review;
  const cite = (id: string, marker: string) => {
    const source = byId.get(id);
    if (source) onCite({ source, segments: g.segments.filter((s) => s.citations.includes(id)) }, marker);
  };
  return (
    <div className="answer">
      <div className="answer-quality" data-tone={tone}>
        <div className="answer-quality-item">
          <span className="answer-quality-label">依據</span>
          <p className={`status ${turn.final.status}`} data-tone={tone}>
            {turn.final.status === "supported" ? "有依據" : "依據不足"}（{basisLabel(turn.final.basis, g.sources)}）
          </p>
        </div>
        {g.segments.length > 0 && <div className="answer-quality-item">
          <span className="answer-quality-label">引用核對</span>
          <Badge tone={doubts ? "warning" : summary.unverified ? "info" : "success"}
            icon={summary.conflict ? "conflict" : doubts ? "warning" : summary.unverified ? "info" : "success"}>
            {summaryText(summary)}
          </Badge>
        </div>}
        {turn.final.status === "supported" && doubts > 0 && (
          <p className="answer-quality-note small">後端判定有依據，但有 {doubts} 句引用需要再確認，請先檢查標示的句子。</p>
        )}
      </div>
      {repaired > 0 && <p className="repaired small muted">引用檢查後重新生成 {repaired} 次才通過</p>}
      {g.segments.map((s, i) => {
        const flagged = s.check?.flagged || (s.check?.support && s.check.support.verdict !== "supported");
        const conflict = reviewSegment(s) === "conflict";
        return (
          <p key={i} className={`segment ${flagged ? "flagged" : ""}`}>
            {s.text}
            {s.citations.map((id, j) => (
              <button
                key={id}
                type="button"
                className="marker"
                aria-pressed={active === `${turn.id}:${i}:${id}`}
                onClick={() => cite(id, `${i}:${id}`)}
                title={byId.get(id)?.label}
              >
                [{s.markers[j]}]
              </button>
            ))}
            {/* 與 /v1 文字相同的 ⚠ 說明：模型核對、字詞核對原因、來源警告各自一行 */}
            {segmentWarnings(s).map((w) => (
              <span key={w} className="warn small segment-warning">
                ⚠ {w}
              </span>
            ))}
            {/* 畫面另外指出兩種核對結論相反（不屬於 /v1 文字，所以不用 ⚠） */}
            {conflict && <span className="segment-conflict small"><Icon name="conflict" size={14} />{CONFLICT_NOTE}</span>}
          </p>
        );
      })}
      {turn.final.web_error && <p className="warn small">⚠ 外部搜尋未完整：{turn.final.web_error}</p>}
      <Accordion plain summary="與 /v1（AnythingLLM）相同的完整文字">
        <pre className="final-text">{turn.final.text}</pre>
      </Accordion>
    </div>
  );
}

export function TurnView({ turn, onCite, active, onRetry, onInspect }: {
  turn: Turn;
  /** marker：被點的那個標記（句序:來源），只有它呈按下狀態（同一來源的其他標記不算，審查 C12） */
  onCite: (citation: Citation, marker: string) => void;
  active?: string;
  onRetry?: () => void;
  onInspect: () => void;
}) {
  return (
    <article className="turn">
      <div className="question">
        <span className="turn-role">你</span>
        <p>{turn.question}</p>
      </div>
      <div className="reply">
        <div className="turn-header">
          <span className="turn-role">回答</span>
          <span className="turn-exec">
            <span className="answer-quality-label">執行</span>
            <Badge tone={STAGE_TONE[turn.stage]} className={`stage ${turn.stage}`} role="status">{STAGE[turn.stage]}</Badge>
          </span>
          <span className="turn-model small muted">模型 <code>{turn.model}</code></span>
          <Button size="sm" variant="ghost" className="turn-inspect" onClick={onInspect}>查看本輪執行</Button>
        </div>
        {turn.draft && (!isDone(turn) || turn.stage === "stopped") && (
          <div className="draft">
            <p className="small muted">未經引用檢查的草稿</p>
            <p className="draft-text">{turn.draft}</p>
          </div>
        )}
        {turn.stage === "stopped" && <p className="small muted">已停止接收回覆。後端可能仍在執行。</p>}
        {turn.error && <div className="error" role="alert"><p className="final-text">{turn.error.text}</p></div>}
        {onRetry && <Button onClick={onRetry}>重送此問題</Button>}
        <Answer turn={turn} onCite={onCite} active={active} />
      </div>
    </article>
  );
}
