import { useEffect, useRef, useState } from "react";
import { streamChat } from "../api/chat";
import { api, ApiFailure, unwrap, useLoad } from "../api/client";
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
      檢索 {seconds(t.retrieval)} · 第一段草稿 {seconds(t.draft)} · 檢查 {seconds(t.checking)} ·{" "}
      {turn.stage === "error" ? `失敗 ${seconds(t.error)}` : `完成 ${seconds(t.final)}`}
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
                className={`marker ${active === `${turn.id}:${id}` ? "on" : ""}`}
                onClick={() => cite(id)}
                title={byId.get(id)?.label}
              >
                [{s.markers[j]}]
              </button>
            ))}
            {flagged && <span className="warn small"> ⚠ 核對有疑慮，點引用看原因</span>}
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

function TurnView({
  turn,
  kb,
  onCite,
  active,
}: {
  turn: Turn;
  kb?: string;
  onCite: (c: Citation) => void;
  active?: string;
}) {
  return (
    <article className="turn">
      <p className="question">
        <strong>問：</strong>
        {turn.question} <span className="muted small">（{turn.model}）</span>
      </p>
      <p className={`stage ${turn.stage}`}>{STAGE[turn.stage]}</p>
      <Timeline turn={turn} />
      {turn.retries.map((r, i) => (
        <p key={i} className="notice small">
          第 {i + 1} 次回覆沒通過引用檢查，已丟棄草稿重新生成：{r}
        </p>
      ))}
      {!isDone(turn) && turn.draft && (
        <div className="draft">
          <p className="small muted">草稿，未經引用檢查；完成後會換成檢查過的回答。</p>
          <p className="draft-text">{turn.draft}</p>
        </div>
      )}
      {turn.stage === "stopped" && turn.draft && <p className="draft-text">{turn.draft}</p>}
      {turn.error && <pre className="error final-text">{turn.error.text}</pre>}
      <Answer turn={turn} onCite={onCite} active={active} />
      {turn.hits.length > 0 && (
        <details className="small">
          <summary>檢索到的片段（{turn.hits.length}）</summary>
          <ol>
            {turn.hits.map((h) => (
              <li key={h.chunk_id}>
                {kb ? <a href={formatRoute({ name: "chunk", kb, chunk: h.chunk_id })}>{h.chunk_id}</a> : h.chunk_id}
                <span className="muted"> 頁碼 {h.page_label}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </article>
  );
}

export function ChatPage({ onOpenEvidence }: { onOpenEvidence?: OpenCitationEvidence }) {
  const kbs = useLoad(() => unwrap(api.GET("/api/kb")), []);
  const models = kbs.state === "ready" ? kbs.data.knowledge_bases.flatMap((k) => k.models.map((m) => ({ model: m, kb: k.kb }))) : [];
  const [model, setModel] = useState("");
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]); // 只在記憶體；重新整理就清空
  const [citation, setCitation] = useState<{ key: string; kb?: string; value: Citation }>();
  const abort = useRef<AbortController | null>(null);
  const nextId = useRef(1);

  useEffect(() => {
    if (!model && models[0]) setModel(models[0].model);
  }, [model, models]);
  useEffect(() => () => abort.current?.abort(), []);

  const running = turns.some((t) => !isDone(t));
  const kbOf = (m: string) => models.find((x) => x.model === m)?.kb;
  const update = (id: number, change: (t: Turn) => Turn) => setTurns((all) => all.map((t) => (t.id === id ? change(t) : t)));

  async function ask() {
    const q = question.trim();
    if (!q || !model || running) return;
    const id = nextId.current++;
    const started = performance.now();
    const controller = new AbortController();
    abort.current = controller;
    setTurns((all) => [...all, newTurn(id, model, q)]);
    setQuestion("");
    try {
      await streamChat(
        model,
        q,
        (ev: ChatEvent) => update(id, (t) => applyEvent(t, ev, performance.now() - started)),
        controller.signal,
      );
      update(id, (t) => (isDone(t) ? t : failTurn(t, "串流結束但沒有收到 final 或 error 事件")));
    } catch (error) {
      update(id, (t) => failTurn(t, error instanceof ApiFailure ? error.message : String(error)));
    }
  }

  function stop() {
    abort.current?.abort();
    setTurns((all) => all.map(stopTurn));
  }

  if (kbs.state === "loading") return <p className="muted">載入模型清單…</p>;
  if (kbs.state === "error") return <ErrorBox error={kbs.error} />;

  return (
    <div className="chat-layout">
      <section className="chat">
        <h1>聊天</h1>
        <p className="muted small">
          每題各自獨立（後端只用最後一個問題）；紀錄只存在這個分頁，重新整理就清空。停止只會停止顯示，後端的模型呼叫仍會跑完。
        </p>
        {turns.map((t) => (
          <TurnView
            key={t.id}
            turn={t}
            kb={kbOf(t.model)}
            active={citation?.key}
            onCite={(value) => setCitation({ key: `${t.id}:${value.source.id}`, kb: kbOf(t.model), value })}
          />
        ))}
        <form
          className="ask"
          onSubmit={(e) => {
            e.preventDefault();
            void ask();
          }}
        >
          <select value={model} onChange={(e) => setModel(e.target.value)} disabled={running}>
            {models.map((m) => (
              <option key={m.model} value={m.model}>
                {m.model}（{m.kb}）
              </option>
            ))}
          </select>
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="輸入問題，Ctrl+Enter 送出"
            rows={3}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                void ask();
              }
            }}
          />
          {running ? (
            <button type="button" onClick={stop}>
              停止顯示
            </button>
          ) : (
            <button type="submit" disabled={!question.trim() || !model}>
              送出
            </button>
          )}
        </form>
      </section>
      <aside className="citations">
        <h2>引用</h2>
        <CitationPanel kb={citation?.kb} citation={citation?.value} onOpenEvidence={onOpenEvidence} />
      </aside>
    </div>
  );
}
