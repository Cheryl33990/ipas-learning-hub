import { useEffect, useRef, useState } from "react";
import { applyEvent, generationOf, isDone, newTurn, stopTurn, type ChatEvent, type Turn } from "../../src/lib/chat";
import { scopeLink, type Scope } from "./data";
import { WorkspaceStatus } from "./documents";
import { demoDocument, fixture } from "./fixture";

const demoQuestion = "多久更換濾芯？黃色燈亮時要立刻換嗎？";
const modes = { normal: "完成回答", retry: "重試後完成", error: "串流錯誤" } as const;
type Mode = keyof typeof modes;
const stages: Record<Turn["stage"], string> = {
  sending: "送出問題", retrieval: "已取得片段", drafting: "生成草稿", checking: "核對引用",
  final: "最終回答", stopped: "已停止顯示", error: "回答中斷",
};
const eventNames: Record<ChatEvent["event"], string> = {
  retrieval: "收到檢索結果", draft: "收到草稿", retry: "收到重試", checking: "開始核對", final: "收到最終回答", error: "收到錯誤",
};
const hits = fixture.map((item, index) => ({
  rank: index + 1, score: null, chunk_id: item.id, doc: demoDocument.id, page_label: item.label, pdf_page: item.page,
}));
const final: ChatEvent = {
  event: "final",
  data: {
    text: "## 保養建議\n\n- 每 **90 天**更換進氣濾芯。\n- 黃色燈代表氣流受限。手冊建議持續亮燈時檢查進氣路徑。",
    status: "supported", basis: "textbook", web_error: null,
    generation: {
      validation: "passed",
      segments: [
        { text: "每 **90 天**更換進氣濾芯。", citations: [fixture[0].id], markers: ["教材1"],
          check: { flagged: false, reasons: [], support: { verdict: "supported", note: "原頁有明確週期。" } } },
        { text: "黃色燈代表氣流受限。手冊建議持續亮燈時檢查進氣路徑。", citations: [fixture[1].id], markers: ["教材2"],
          check: { flagged: true, reasons: ["原始檢索片段只說明燈號意義。"], support: { verdict: "partial", note: "檢查條件需要同頁其他文字。" } } },
      ],
      sources: fixture.map((item, index) => ({
        id: item.id, marker: "教材" + (index + 1), source_type: "textbook", label: item.label, pdf_page: item.page,
      })),
    },
  },
};

function script(mode: Mode): [number, ChatEvent][] {
  const start: [number, ChatEvent][] = [
    [430, { event: "retrieval", data: { hits } }],
    [820, { event: "draft", data: { delta: "應每 **90 天**更換濾芯。正在整理黃色燈的條件。" } }],
  ];
  if (mode === "error") return [...start, [2100, { event: "error", data: { message: "合成串流中斷", text: "示範串流在傳回最終回答前中斷。可以重新播放這個情境。" } }]];
  if (mode === "retry") start.push(
    [1750, { event: "retry", data: { reason: "示範引用 ID 在目前的來源集合中不存在。" } }],
    [2200, { event: "draft", data: { delta: "重新整理後，保留濾芯週期和燈號提示。" } }],
  );
  return [...start, [2670, { event: "checking", data: {} }], [3480, final]];
}

// 這裡只呈現合成內容使用的 Markdown 子集，React 以文字處理輸入。
function emphasis(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/).map((part, index) => part.startsWith("**") ? <strong key={index}>{part.slice(2, -2)}</strong> : part);
}

export function ChatWorkspace({ scope }: { scope: Scope }) {
  const [mode, setMode] = useState<Mode>("normal");
  const [turn, setTurn] = useState<Turn>();
  const [inspector, setInspector] = useState(true);
  const [view, setView] = useState<"Citation" | "Retrieval" | "Execution">("Citation");
  const [source, setSource] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  const inspectorHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => () => timers.current.forEach(id => window.clearTimeout(id)), []);
  const ongoing = turn && !isDone(turn);
  const result = turn?.stage === "final" && turn.final ? generationOf(turn.final) : undefined;
  const citation = source === null ? undefined : fixture[source];
  const segment = citation && result?.segments.find(item => item.citations.includes(citation.id));
  function play() {
    if (ongoing) return;
    timers.current.forEach(id => clearTimeout(id));
    const id = (turn?.id ?? 0) + 1;
    const started = performance.now();
    setTurn(newTurn(id, "synthetic-demo", demoQuestion));
    setSource(null);
    setView("Citation");
    timers.current = script(mode).map(([delay, event]) => window.setTimeout(() => {
      setTurn(current => current?.id === id ? applyEvent(current, event, performance.now() - started) : current);
    }, delay));
  }
  function choose(index: number) {
    setSource(index);
    setInspector(true);
    setView("Citation");
    if (window.matchMedia("(max-width: 760px)").matches) {
      window.requestAnimationFrame(() => inspectorHeading.current?.focus());
    }
  }
  const showPdf = (index: number) => scopeLink(scope, {
    screen: "evidence", from: "chat", kb: "demo", doc: demoDocument.id, page: fixture[index]!.page, chunk: fixture[index]!.id,
  });

  return <>
    <div className="workspace-strip">
      <div><strong>聊天介面回放</strong><p>此處播放固定的保養手冊範例。要輸入自己的問題，請前往<a href="/#/chat" data-action="live-chat">正式聊天</a>。</p></div>
      <button className="inspector-toggle" type="button" aria-expanded={inspector} aria-controls="chat-inspector" onClick={() => setInspector(!inspector)}>
        {inspector ? "收合證據檢查器" : "展開證據檢查器"}</button>
    </div>
    <div className={`chat-layout ${inspector ? "with-inspector" : ""}`}>
      <section className="chat-workspace" aria-label="聊天工作區">
        {!turn ? <div className="chat-empty">
          <span className="chat-glyph" aria-hidden="true">◎</span><h2>回放一輪引用查證</h2>
          <p>播放一輪回答，查看檢索結果、引用核對和 PDF 原頁。</p>
        </div> : <article className="chat-turn">
          <div className="question"><span>問題</span><p>{turn.question}</p></div>
          <div className="chat-answer">
            <div className="answer-heading"><strong role="status" className={"stage " + turn.stage}>{stages[turn.stage]}</strong>
              <span className="muted">合成示範</span></div>
            {turn.retries.length > 0 && <p className="retry-note">已重試 · {turn.retries.at(-1)}</p>}
            {(ongoing || turn.stage === "stopped") && <div className="draft-block">
              {turn.draft ? <><strong>未核對草稿</strong><p>{emphasis(turn.draft)}</p></> : <p>{ongoing ? "等待下一個示範事件…" : "已停止接收示範事件。"}</p>}
            </div>}
            {turn.stage === "error" && <WorkspaceStatus kind="error" title="串流中斷" detail={turn.error?.text} retry={play} />}
            {turn.stage === "stopped" && <p className="muted">停止顯示只影響前端。真實後端推論沒有取消契約。</p>}
            {result && <div className="final-markdown">
              <h2>{turn.final?.text.split("\n")[0]?.replace(/^## /, "")}</h2>
              <ul>{result.segments.map((item, index) => <li key={item.text}>{emphasis(item.text)}{" "}
                <button type="button" className="citation-button" data-citation={index + 1} aria-pressed={source === index}
                  onClick={() => choose(index)}>{item.markers[0]}</button></li>)}</ul>
              <p className="muted">引用 ID 合法。字詞與模型判定在右側檢查器查閱。</p>
            </div>}
          </div>
        </article>}
        <form className="composer" onSubmit={event => { event.preventDefault(); play(); }}>
          <p className="muted">固定範例問題</p>
          <p className="demo-question">{demoQuestion}</p>
          <div className="composer-controls">
            <label className="control"><span>回放情境</span><select value={mode} disabled={!!ongoing} onChange={event => setMode(event.currentTarget.value as Mode)}>
              {Object.entries(modes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
            {ongoing ? <button type="button" onClick={() => { timers.current.forEach(id => clearTimeout(id)); setTurn(stopTurn(turn)); }}>停止顯示</button>
              : <button type="submit" className="action">{turn ? "重新播放範例" : "播放範例"} →</button>}
          </div>
        </form>
      </section>
      <aside id="chat-inspector" className="chat-inspector" hidden={!inspector}>
        <h2 ref={inspectorHeading} tabIndex={-1}>證據檢查器</h2>
        <div className="inspector-views" role="group" aria-label="檢查器檢視">
          {(["Citation", "Retrieval", "Execution"] as const).map(tab => <button type="button" key={tab} aria-pressed={tab === view} onClick={() => setView(tab)}>{tab}</button>)}
        </div>
        {view === "Citation" && (citation && segment ? <>
          <h3>{demoDocument.name}</h3><p className="muted">版本 {demoDocument.version} · PDF 第 {citation.page} 頁 · {citation.label}</p>
          <dl className="meta citation-meta">
            <div><dt>引用合法性</dt><dd>ID 屬於本輪來源</dd></div>
            <div><dt>字詞核對</dt><dd>{segment.check?.flagged ? segment.check.reasons.join("。") : "沒有標記"}</dd></div>
            <div><dt>模型核對</dt><dd>{citation.verdict} · {segment.check?.support?.note}</dd></div>
          </dl>
          <p className="muted">這些判定都不等同事實查核。</p>
          <a className="action secondary" data-action="chat-evidence" href={showPdf(source!)}>查看 PDF 與片段 →</a>
        </> : <WorkspaceStatus kind="empty" title="尚未選取引用" detail="點最終回答內的教材標籤以檢查來源。" />)}
        {view === "Retrieval" && (turn?.hits.length ? <ol className="retrieval-list">
          {turn.hits.map((hit, index) => <li key={hit.chunk_id}><span className="rank">#{hit.rank}</span>
            <div><strong>{demoDocument.name}</strong><p>{hit.page_label} · {hit.chunk_id}</p>
              <a href={showPdf(index)} data-action="chat-evidence">開啟片段 →</a></div></li>)}</ol>
          : <WorkspaceStatus kind="empty" title="尚未收到檢索結果" />)}
        {view === "Execution" && (turn && Object.keys(turn.times).length ? <>
          <p className="muted">相對送出時間，僅示範事件在瀏覽器抵達的時間。</p>
          <dl className="meta">{Object.entries(turn.times).map(([type, value]) => <div key={type}>
            <dt>{eventNames[type as ChatEvent["event"]]}</dt><dd>{Math.round(value)} ms</dd></div>)}</dl>
        </> : <WorkspaceStatus kind="empty" title="目前沒有事件" />)}
      </aside>
    </div>
  </>;
}
