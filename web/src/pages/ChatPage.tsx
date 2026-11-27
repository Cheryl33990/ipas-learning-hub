import { useEffect, useRef, useState } from "react";
import { streamChat } from "../api/chat";
import { api, unwrap, useLoad } from "../api/client";
import {
  applyEvent,
  failTurn,
  isDone,
  newTurn,
  stopTurn,
  type ChatEvent,
  type Turn,
} from "../lib/chat";
import { formatRoute } from "../lib/route";
import { CitationPanel } from "./CitationPanel";
import type { Citation, OpenCitationEvidence } from "./CitationChecks";
import { STAGE, Timeline, TurnView } from "./ChatTurn";
import { ChunkSummary, ErrorBox, useDocNames } from "./parts";
import { Button, buttonClass, PageHeader, SectionHeader, TabPanel, Tabs } from "../ui";

const VIEWS = ["引用", "檢索", "執行"] as const;
const VIEW_TABS = VIEWS.map((value) => ({ value, label: value }));
type View = (typeof VIEWS)[number];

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
  const [citation, setCitation] = useState<{ turnId: number; value: Citation; marker: string }>();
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
  const docNames = useDocNames(inspectedKb);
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
    <div className="document-workspace chat-workspace">
      <PageHeader title="RAG 聊天" description="提出問題，閱讀回答，並逐句檢查引用依據。" />
      <div className={inspectorOpen ? "chat-layout" : "chat-layout inspector-collapsed"}>
        <section className="chat" aria-label="問題與回答">
          {kbs.state === "loading" && <p role="status" className="muted">載入模型清單…</p>}
          {kbs.state === "error" && <ErrorBox error={kbs.error}><Button onClick={() => setLoadAttempt((n) => n + 1)}>重試載入模型</Button></ErrorBox>}
          {kbs.state === "ready" && !models.length && <p className="notice" role="status">目前沒有可用的聊天模型。</p>}
          {!turns.length && model && <div className="chat-empty">
            <p><strong>從一個問題開始。</strong>回答的每一句會標出引用來源，點 [教材N] 可在右側檢查原文與核對結果。</p>
            <p className="small muted">紀錄只存在這個分頁，重新整理後會清除。</p>
          </div>}
          {turns.map((turn) => (
            <TurnView key={turn.id} turn={turn}
              active={activeCitation && `${activeCitation.turnId}:${activeCitation.marker}`}
              onInspect={() => showInspector(turn.id, "執行")}
              onCite={(value, marker) => {
                setCitation({ turnId: turn.id, value, marker });
                showInspector(turn.id, "引用");
              }}
              onRetry={!running && (turn.stage === "error" || turn.stage === "stopped")
                ? () => void ask(turn.question, turn.model)
                : undefined}
            />
          ))}
          <form className="composer" onSubmit={(event) => {
            event.preventDefault();
            void ask(question, model, true);
          }}>
            <div className="composer-bar">
              <label className="composer-model">
                <span className="ui-field__label">模型</span>
                <select value={model} onChange={(event) => setModel(event.target.value)} disabled={running || !models.length}>
                  {!models.length && <option value="">無可用模型</option>}
                  {models.map((item) => <option key={item.model} value={item.model}>{item.model}（{item.kb}）</option>)}
                </select>
              </label>
            </div>
            <label className="composer-question">
              <span className="sr-only">問題</span>
              <textarea value={question} onChange={(event) => setQuestion(event.target.value)}
                placeholder="輸入問題" rows={3} aria-describedby="composer-hint"
                onKeyDown={(event) => {
                  if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    void ask(question, model, true);
                  }
                }} />
            </label>
            <div className="composer-actions">
              <p className="small muted" id="composer-hint">
                {running ? "停止顯示後，後端可能仍在執行。" : !question.trim() ? "輸入問題後可送出 · Ctrl+Enter 送出" : "Ctrl+Enter 送出"}
              </p>
              <button className={buttonClass(running ? "secondary" : "primary")} type={running ? "button" : "submit"}
                disabled={!running && (!question.trim() || !model)}
                onClick={running ? stop : undefined}>{running ? "停止顯示" : "送出"}</button>
            </div>
          </form>
        </section>
        <aside className="citations" aria-labelledby="chat-inspector-heading">
          <SectionHeader id="chat-inspector-heading" titleRef={inspectorHeading} tabIndex={-1} title="證據檢查器"
            actions={<Button size="sm" variant="ghost" aria-expanded={inspectorOpen} aria-controls="chat-inspector-content"
              aria-label={inspectorOpen ? "收合證據檢查器" : "展開證據檢查器"}
              onClick={() => setInspectorOpen(!inspectorOpen)}>{inspectorOpen ? "收合" : "展開"}</Button>} />
          <div id="chat-inspector-content" hidden={!inspectorOpen}>
            <Tabs label="檢查項目" idBase="chat-inspector" tabs={VIEW_TABS} value={view} onChange={setView} />
            {inspectedTurn && <p className="small muted chat-inspected-question">第 {inspectedTurn.id} 輪 · {inspectedTurn.question}</p>}
            {VIEWS.map((tab) => <TabPanel key={tab} idBase="chat-inspector" value={tab} active={view === tab} className="chat-inspector-panel">
              {tab === "引用" && <CitationPanel kb={inspectedKb} citation={activeCitation?.value} onOpenEvidence={onOpenEvidence} />}
              {tab === "檢索" && (inspectedTurn && inspectedTurn.hits.length > 0
                ? <ol className="chat-hits">{inspectedTurn.hits.map((hit) => (
                  <li key={hit.chunk_id}>
                    <ChunkSummary doc={hit.doc} docName={docNames.get(hit.doc)} pageLabel={hit.page_label} text={hit.text} />
                    {inspectedKb
                      ? <a className="small" href={formatRoute({ name: "chunk", kb: inspectedKb, chunk: hit.chunk_id })}>開啟 <span className="mono">{hit.chunk_id}</span></a>
                      : <span className="mono small">{hit.chunk_id}</span>}
                  </li>
                ))}</ol>
                : <p className="muted">此輪目前沒有可顯示的檢索結果。</p>)}
              {tab === "執行" && (inspectedTurn ? <>
                <p><strong>{STAGE[inspectedTurn.stage]}</strong></p>
                <p className="small muted">「完成」表示串流正常結束，不代表回答正確；回答品質請看引用核對。以下為瀏覽器從送出到收到事件的時間。</p>
                <Timeline turn={inspectedTurn} />
                {inspectedTurn.retries.length > 0 && <ol>{inspectedTurn.retries.map((reason, index) => (
                  <li key={index}>引用檢查後重新生成：{reason}</li>
                ))}</ol>}
              </> : <p className="muted">送出問題後可查看執行紀錄。</p>)}
            </TabPanel>)}
          </div>
        </aside>
      </div>
    </div>
  );
}
