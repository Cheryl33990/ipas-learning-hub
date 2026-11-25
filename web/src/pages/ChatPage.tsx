import { useEffect, useRef, useState } from "react";
import { streamChat } from "../api/chat";
import { api, unwrap, useLoad } from "../api/client";
import {
  applyEvent,
  failTurn,
  generationOf,
  isDone,
  newTurn,
  stopTurn,
  type ChatEvent,
  type Stage,
  type Turn,
} from "../lib/chat";
import { formatRoute } from "../lib/route";
import { CitationPanel } from "./CitationPanel";
import type { Citation, OpenCitationEvidence } from "./CitationChecks";
import { ErrorBox } from "./parts";

const STAGE: Record<Stage, string> = {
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

function Timeline({ turn }: { turn: Turn }) {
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
  const cite = (id: string) => {
    const source = byId.get(id);
    if (source) onCite({ source, segments: g.segments.filter((s) => s.citations.includes(id)) });
  };
  return (
    <div className="answer">
      <p className={`status ${turn.final.status}`}>
        {turn.final.status === "supported" ? "有依據" : "依據不足"}（{turn.final.basis}）
      </p>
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
            {flagged && <span className="warn small"> {s.check?.support?.verdict === "partial" ? "模型核對：部分支持" : "引用核對有疑慮"}</span>}
            {(s.warnings ?? []).map((w) => (
              <span key={w} className="warn small">
                {" "}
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

const VIEWS = ["引用", "檢索", "執行"] as const;
type View = (typeof VIEWS)[number];

function TurnView({ turn, onCite, active, onRetry, onInspect }: {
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

export function ChatPage({ onOpenEvidence }: { onOpenEvidence?: OpenCitationEvidence }) {
  const [loadAttempt, setLoadAttempt] = useState(0);
  const kbs = useLoad(() => unwrap(api.GET("/api/kb")), [loadAttempt]);
  const models = kbs.state === "ready" ? kbs.data.knowledge_bases.flatMap((k) => k.models.map((m) => ({ model: m, kb: k.kb }))) : [];
  const [requestedModel, setModel] = useState("");
  const model = models.find((item) => item.model === requestedModel)?.model ?? models[0]?.model ?? "";
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [inspectedId, inspect] = useState<number>();
  const [view, setView] = useState<View>("引用");
  const [citation, setCitation] = useState<{ turnId: number; value: Citation }>();
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [focusInspector, setFocusInspector] = useState(0);
  const inspectorHeading = useRef<HTMLHeadingElement>(null);
  const request = useRef<{ id: number; controller: AbortController } | null>(null);
  const nextId = useRef(1);

  useEffect(() => () => {
    request.current?.controller.abort();
    request.current = null;
  }, []);
  useEffect(() => {
    const heading = inspectorHeading.current;
    if (!focusInspector || !heading) return;
    heading.focus({ preventScroll: true });
    if (window.matchMedia("(max-width: 1000px)").matches) heading.scrollIntoView({ block: "start" });
  }, [focusInspector]);

  const running = turns.some((turn) => !isDone(turn));
  const inspectedTurn = turns.find((turn) => turn.id === inspectedId);
  const kbOf = (name: string) => models.find((item) => item.model === name)?.kb;
  const inspectedKb = inspectedTurn && kbOf(inspectedTurn.model);
  const activeCitation = citation?.turnId === inspectedId ? citation : undefined;
  const update = (id: number, change: (turn: Turn) => Turn) =>
    setTurns((all) => all.map((turn) => turn.id === id ? change(turn) : turn));

  function showInspector(id: number, tab: View) {
    inspect(id);
    setView(tab);
    setInspectorOpen(true);
    setFocusInspector((value) => value + 1);
  }

  async function ask(requestedQuestion: string, selectedModel: string, clearQuestion = false) {
    const q = requestedQuestion.trim();
    if (!q || !selectedModel || request.current) return;
    const id = nextId.current++;
    const started = performance.now();
    const controller = new AbortController();
    request.current = { id, controller };
    setTurns((all) => [...all, newTurn(id, selectedModel, q)]);
    inspect(id);
    setCitation(undefined);
    if (clearQuestion) setQuestion("");
    try {
      await streamChat(selectedModel, q, (event: ChatEvent) => {
        if (!controller.signal.aborted) update(id, (turn) => applyEvent(turn, event, performance.now() - started));
      }, controller.signal);
      if (!controller.signal.aborted) {
        update(id, (turn) => failTurn(turn, "連線在收到完整回覆前結束。可以重送此問題。", performance.now() - started));
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        update(id, (turn) => failTurn(turn, error instanceof Error ? error.message : String(error), performance.now() - started));
      }
    } finally {
      if (request.current?.id === id) request.current = null;
    }
  }

  function stop() {
    const active = request.current;
    if (!active) return;
    request.current = null;
    update(active.id, stopTurn);
    active.controller.abort();
  }

  return (
    <div className="document-workspace">
      <header className="document-page-heading">
        <h1>RAG 聊天</h1>
        <p>每題獨立送出。可檢視回答引用、檢索結果與本輪執行狀態。</p>
      </header>
      <div className="chat-layout">
        <section className="chat" aria-label="問題與回答">
          {kbs.state === "loading" && <p role="status">載入模型清單…</p>}
          {kbs.state === "error" && <ErrorBox error={kbs.error}><button type="button" onClick={() => setLoadAttempt((n) => n + 1)}>重試載入模型</button></ErrorBox>}
          {kbs.state === "ready" && !models.length && <p className="notice" role="status">目前沒有可用的聊天模型。</p>}
          {!turns.length && model && <p className="chat-empty">輸入問題後，即可查看回答與引用依據。</p>}
          {turns.map((turn) => (
            <TurnView key={turn.id} turn={turn}
              active={activeCitation && `${activeCitation.turnId}:${activeCitation.value.source.id}`}
              onInspect={() => showInspector(turn.id, "執行")}
              onCite={(value) => {
                setCitation({ turnId: turn.id, value });
                showInspector(turn.id, "引用");
              }}
              onRetry={!running && (turn.stage === "error" || turn.stage === "stopped")
                ? () => void ask(turn.question, turn.model)
                : undefined}
            />
          ))}
          <form className="ask" onSubmit={(event) => {
            event.preventDefault();
            void ask(question, model, true);
          }}>
            <label className="chat-field">模型
              <select value={model} onChange={(event) => setModel(event.target.value)} disabled={running || !models.length}>
                {!models.length && <option value="">無可用模型</option>}
                {models.map((item) => <option key={item.model} value={item.model}>{item.model}（{item.kb}）</option>)}
              </select>
            </label>
            <label className="chat-field">問題
              <textarea value={question} onChange={(event) => setQuestion(event.target.value)}
                placeholder="輸入問題，Ctrl+Enter 送出" rows={3}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    void ask(question, model, true);
                  }
                }} />
            </label>
            <div className="chat-actions">
              <button className="document-primary" type={running ? "button" : "submit"} disabled={!running && (!question.trim() || !model)}
                onClick={running ? stop : undefined}>{running ? "停止顯示" : "送出"}</button>
              <p className="small muted">重新整理會清除本分頁紀錄。停止顯示後，後端可能仍在執行。</p>
            </div>
          </form>
        </section>
        <aside className="citations" aria-labelledby="chat-inspector-heading">
          <div className="turn-header">
            <h2 id="chat-inspector-heading" ref={inspectorHeading} tabIndex={-1}>證據檢查器</h2>
            <button type="button" aria-expanded={inspectorOpen} aria-controls="chat-inspector-content"
              onClick={() => setInspectorOpen(!inspectorOpen)}>{inspectorOpen ? "收合" : "展開"}</button>
          </div>
          <div id="chat-inspector-content" hidden={!inspectorOpen}>
            <div className="chat-views" role="group" aria-label="檢查項目">
              {VIEWS.map((tab) => <button key={tab} type="button" aria-pressed={view === tab} onClick={() => setView(tab)}>{tab}</button>)}
            </div>
            {inspectedTurn && <p className="small muted chat-inspected-question">第 {inspectedTurn.id} 輪 · {inspectedTurn.question}</p>}
            {view === "引用" && <CitationPanel kb={inspectedKb} citation={activeCitation?.value} onOpenEvidence={onOpenEvidence} />}
            {view === "檢索" && (inspectedTurn && inspectedTurn.hits.length > 0
              ? <ol className="chat-hits">{inspectedTurn.hits.map((hit) => (
                <li key={hit.chunk_id}>
                  {inspectedKb ? <a href={formatRoute({ name: "chunk", kb: inspectedKb, chunk: hit.chunk_id })}>{hit.chunk_id}</a> : hit.chunk_id}
                  <span className="muted small"> 頁標 {hit.page_label || "未記錄"}</span>
                </li>
              ))}</ol>
              : <p className="muted">此輪目前沒有可顯示的檢索結果。</p>)}
            {view === "執行" && (inspectedTurn ? <>
              <p>{STAGE[inspectedTurn.stage]}</p>
              <p className="small muted">以下為瀏覽器從送出到收到事件的時間。</p>
              <Timeline turn={inspectedTurn} />
              {inspectedTurn.retries.length > 0 && <ol>{inspectedTurn.retries.map((reason, index) => (
                <li key={index}>引用檢查後重新生成：{reason}</li>
              ))}</ol>}
            </> : <p className="muted">送出問題後可查看執行紀錄。</p>)}
          </div>
        </aside>
      </div>
    </div>
  );
}
