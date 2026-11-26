// 聊天的一輪：問題、階段、未核對草稿、錯誤與最終回答。只依賴 lib/chat，不載入 PDF，方便以元件測試檢查
// 「未核對的草稿不得呈現成有依據」與「final 取代草稿」等畫面保證。
import { basisLabel, generationOf, isDone, segmentWarnings, type Stage, type Turn } from "../lib/chat";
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

function Answer({
  turn,
  onCite,
  active,
}: {
  turn: Turn;
  onCite: (citation: Citation) => void;
  active?: string;
}) {
  if (!turn.final) return null;
  const g = generationOf(turn.final);
  const byId = new Map(g.sources.map((s) => [s.id, s]));
  const repaired = g.repair_attempts ?? turn.retries.length;
  const cite = (id: string) => {
    const source = byId.get(id);
    if (source) onCite({ source, segments: g.segments.filter((s) => s.citations.includes(id)) });
  };
  return (
    <div className="answer">
      <p className={`status ${turn.final.status}`}>
        {turn.final.status === "supported" ? "有依據" : "依據不足"}（{basisLabel(turn.final.basis, g.sources)}）
      </p>
      {repaired > 0 && <p className="repaired small muted">引用檢查後重新生成 {repaired} 次才通過</p>}
      {g.segments.map((s, i) => {
        const flagged = s.check?.flagged || (s.check?.support && s.check.support.verdict !== "supported");
        return (
          <p key={i} className={`segment ${flagged ? "flagged" : ""}`}>
            {s.text}
            {s.citations.map((id, j) => (
              <button
                key={id}
                className="marker"
                aria-pressed={active === `${turn.id}:${id}`}
                onClick={() => cite(id)}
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
          </p>
        );
      })}
      {turn.final.web_error && <p className="warn small">⚠ 外部搜尋未完整：{turn.final.web_error}</p>}
      <details className="small">
        <summary>與 /v1（AnythingLLM）相同的完整文字</summary>
        <pre className="final-text">{turn.final.text}</pre>
      </details>
    </div>
  );
}

export function TurnView({ turn, onCite, active, onRetry, onInspect }: {
  turn: Turn;
  onCite: (citation: Citation) => void;
  active?: string;
  onRetry?: () => void;
  onInspect: () => void;
}) {
  return (
    <article className="turn">
      <p className="question"><strong>問：</strong>{turn.question} <span className="muted small">（{turn.model}）</span></p>
      <div className="turn-header">
        <p className={`stage ${turn.stage}`} role="status">{STAGE[turn.stage]}</p>
        <button type="button" className="small" onClick={onInspect}>查看本輪執行</button>
      </div>
      {turn.draft && (!isDone(turn) || turn.stage === "stopped") && (
        <div className="draft">
          <p className="small muted">未經引用檢查的草稿</p>
          <p className="draft-text">{turn.draft}</p>
        </div>
      )}
      {turn.stage === "stopped" && <p className="small muted">已停止接收回覆。後端可能仍在執行。</p>}
      {turn.error && <div className="error" role="alert"><p className="final-text">{turn.error.text}</p></div>}
      {onRetry && <button type="button" onClick={onRetry}>重送此問題</button>}
      <Answer turn={turn} onCite={onCite} active={active} />
    </article>
  );
}
