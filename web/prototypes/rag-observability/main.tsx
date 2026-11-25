import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Accuracy, Intervals, Latency, Outcomes, PairedCounts, Section, Tradeoff } from "./charts";
import { evaluation, formatPct, formatPp, labels, readScope, scopeLink, type Evaluation, type Scope, type Screen } from "./data";
import { DocumentDetail, Documents } from "./documents";
import { ChatWorkspace } from "./chat";
import { demoDocument } from "./fixture";
import "./prototype.css";

const iconPaths = {
  book: "M3 5h5a4 4 0 0 1 4 4v11a5 5 0 0 0-4-2H3z M21 5h-5a4 4 0 0 0-4 4v11a5 5 0 0 1 4-2h5z",
  overview: "M4 4h7v7H4z M14 4h6v7h-6z M4 14h7v6H4z M14 14h6v6h-6z",
  compare: "M5 20V12 M12 20V4 M19 20V8",
  diagnose: "M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13z M15 15l5 5 M8 10h5",
  documents: "M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6 M9 16h6",
  chat: "M4 5h16v11h-9l-5 4v-4H4z M8 10h8",
  arrow: "M4 12h15 M13 6l6 6-6 6",
  back: "M20 12H5 M11 6l-6 6 6 6",
  moon: "M20 15a8 8 0 0 1-11-11a8 8 0 1 0 11 11z",
  panel: "M4 5h16v14H4z M10 5v14",
};

function Icon({ name }: { name: keyof typeof iconPaths }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={iconPaths[name]} /></svg>;
}

function useScope() {
  const [scope, setScope] = useState(() => readScope(location.hash));
  useEffect(() => {
    const change = () => setScope(readScope(location.hash));
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  return scope;
}

function Nav({ scope, collapsed, toggle }: { scope: Scope; collapsed: boolean; toggle: () => void }) {
  const active = scope.screen === "evidence" ? scope.from === "document" ? "documents" : scope.from
    : scope.screen === "document" ? "documents" : scope.screen;
  return <aside className="rail">
    <a className="brand" href={scopeLink(scope, { screen: "overview" })}>
      <span className="brand-icon"><Icon name="book" /></span><span>iPAS Learning Hub<small>RAG 可觀測性</small></span>
    </a>
    <nav aria-label="主要導覽" id="workspace-nav" className="primary-nav" data-fit>
      {([{ title: "評估與分析", pages: ["overview", "compare", "diagnose"] },
        { title: "知識庫", pages: ["documents", "chat"] }] as const).map(group => <div className="nav-group" key={group.title}>
        <p>{group.title}</p>
        {group.pages.map(page => <a key={page} href={scopeLink(scope, {
          screen: page, ...(page === "documents" && active !== "documents" ? { kb: "", query: "" } : {}),
        })}
          title={labels[page]} aria-label={labels[page]} aria-current={active === page ? scope.screen === page ? "page" : "location" : undefined}>
          <Icon name={page} /><span>{labels[page]}</span>
        </a>)}
      </div>)}
    </nav>
    <button className="rail-toggle" type="button" aria-controls="workspace-nav" aria-expanded={!collapsed}
      aria-label={collapsed ? "展開桌面側欄" : "收合桌面側欄"} onClick={toggle}>
      <Icon name="panel" /><span>收合側欄</span>
    </button>
  </aside>;
}

function Controls({ scope }: { scope: Scope }) {
  const update = (change: Partial<Scope>) => { location.hash = scopeLink(scope, change); };
  return <div className="toolbar">
    <span className="review-label">工作台原型</span>
    <div className="review-controls" data-fit>
      <button type="button" className="theme-btn" aria-pressed={scope.theme === "dark"}
        onClick={() => update({ theme: scope.theme === "light" ? "dark" : "light" })}><Icon name="moon" /><span>暗色</span></button>
    </div>
  </div>;
}

function Action({ scope, to, action, children, secondary = false }: {
  scope: Scope; to: Screen; action: string; children: string; secondary?: boolean;
}) {
  return <a className={secondary ? "action secondary" : "action"} href={scopeLink(scope, { screen: to })}
    data-action={action}>{children}<Icon name="arrow" /></a>;
}

function PageHead({ data, scope }: { data: Evaluation; scope: Scope }) {
  const isAnalysis = scope.screen === "overview" || scope.screen === "compare" || scope.screen === "diagnose";
  const subtitle: Record<Screen, string> = {
    overview: "三種檢索方法 · 固定 BM25 基準", compare: "比較答對率、成對差與延遲",
    diagnose: "從評估結果決定下一步查證的環節", documents: "瀏覽知識庫、版本與索引",
    document: "核對文件出處、索引設定與原始頁面", chat: "單輪回答、檢索片段與引用核對",
    evidence: "原頁、頁內片段與引用依據",
  };
  return <header className="page-head">
    <div>
      <div className="scope-caption">{isAnalysis ? "評估與分析" : scope.screen === "evidence" ? "PDF 證據" : "知識庫"}</div>
      <h1 id="screen-title" tabIndex={-1}>{labels[scope.screen]}</h1>
      <p>{subtitle[scope.screen]}</p>
    </div>
    {isAnalysis && <label className="dataset control"><span>評估版本</span><select data-dataset value={data.dataset}
      onChange={e => { location.hash = scopeLink(scope, { dataset: e.currentTarget.value as Scope["dataset"] }); }}>
      <option value="248">修正後 248 題</option><option value="243">原始 243 題</option>
    </select></label>}
  </header>;
}

function Summary({ data, scope }: { data: Evaluation; scope: Scope }) {
  const [low, high] = data.hybrid.accuracy_diff_ci95;
  return <section className="summary">
    <div className="summary-copy">
      <p className="summary-lead">混合相對 BM25 的選項答對率差</p>
      <div className="summary-value" data-fit><strong>{formatPp(data.hybrid.accuracy_diff)}</strong><span>個百分點</span></div>
      <p className="summary-ci">95% 信賴區間 <b>{formatPp(low)} ～ {formatPp(high)}</b></p>
    </div>
    <div className="summary-context">
      <div className="dataset-copy"><strong>{data.description}</strong><p>兩版本共用多數結果。比較僅在選定版本內進行。</p></div>
      <Action scope={scope} to="compare" action="compare">比較方法</Action>
      <button className="summary-method" type="button" onClick={() => document.querySelector<HTMLElement>(".methodology summary")?.focus()}>資料與方法</button>
    </div>
  </section>;
}

function Methodology({ data }: { data: Evaluation }) {
  return <Section title="資料與方法" className="methodology">
    <dl className="meta">
      <div><dt>樣本</dt><dd>{data.dataset} 題，{data.date}</dd></div>
      {data.dataset === "248" ? <><div><dt>原始結果沿用</dt><dd>225 題</dd></div><div><dt>切題修正後補跑</dt><dd>23 題</dd></div></>
        : <div><dt>納入管線試跑</dt><dd>3 題</dd></div>}
      <div><dt>判準</dt><dd>選項與官方答案一致</dd></div>
      <div><dt>估計方法</dt><dd>按題成對 bootstrap，2,000 次，seed 0</dd></div>
    </dl>
    <details className="chart-details"><summary>展開實驗設定與來源</summary>
      <dl className="meta source-meta">
        <div><dt>模型</dt><dd><code>{data.model}</code></dd></div>
        <div><dt>檢索與生成</dt><dd>k=5，temperature 0，外搜關閉</dd></div>
        <div><dt>索引</dt><dd><code>{data.index}</code></dd></div>
        <div><dt>Prompt SHA-256</dt><dd><code>{data.prompt}</code></dd></div>
        <div><dt>程式版本</dt><dd><code>{data.version}</code></dd></div>
        <div><dt>本機來源</dt><dd><code>{data.source}</code></dd></div>
        <div><dt>來源 SHA-256</dt><dd><code>{data.sha}</code></dd></div>
      </dl>
      <p className="muted">單一模型與單次原始執行。補跑版沿用 225 題結果。答對率衡量選項，引用忠實度需要獨立判讀。</p>
    </details>
  </Section>;
}

function Next({ scope }: { scope: Scope }) {
  return <section className="next">
    <div><h2>接下來查什麼</h2><p>區分歷史統計和可逐頁查證的證據。</p></div>
    <Action scope={scope} to="diagnose" action="diagnose" secondary>前往診斷</Action>
  </section>;
}

function Overview({ scope, data }: { scope: Scope; data: Evaluation }) {
  return <>
    <Summary data={data} scope={scope} />
    <div className="analysis-grid">
      <Intervals data={data} /><PairedCounts data={data} />
      <div className="performance-panel">
        <Accuracy data={data} />
        <details className="performance-details"><summary>查看五類回答結果</summary><Outcomes data={data} scope={scope} /></details>
      </div>
      <Tradeoff data={data} />
    </div>
    <Methodology data={data} />
    <Next scope={scope} />
  </>;
}

function Compare({ scope, data }: { scope: Scope; data: Evaluation }) {
  return <>
    <div className="comparison-scope"><span><strong>BM25</strong> · 固定基準</span><p>{data.description} 數值只比較同一版本。</p></div>
    <div className="compare-first"><Intervals data={data} /><Accuracy data={data} /></div>
    <div className="compare-second"><Outcomes data={data} scope={scope} /><Latency data={data} /></div>
    <div className="compare-second"><PairedCounts data={data} /><Methodology data={data} /></div>
    <Next scope={scope} />
  </>;
}

function Diagnose({ scope, data }: { scope: Scope; data: Evaluation }) {
  return <>
    <div className="comparison-scope"><span><strong>{data.dataset} 題</strong> · {formatPct(data.results[2]!.accuracy)} 混合選項答對率</span>
      <a href={scopeLink(scope, { screen: "compare" })} data-action="return-compare">返回實驗比較</a></div>
    <div className="diagnose-grid">
      <PairedCounts data={data} />
      <Section title="查證片段與引用">
        <p>這組歷史資料沒有可連到 PDF 的逐題映射。可用合成範例試走引用與原頁查證。</p>
        <Action scope={{ ...scope, kb: "demo", doc: demoDocument.id, from: "diagnose", page: 1, chunk: "" }} to="evidence" action="evidence">開啟合成證據示範</Action>
      </Section>
    </div>
  </>;
}

// Only the evidence route downloads the PDF viewer and worker.
const Evidence = lazy(() => import("./evidence").then(module => ({ default: module.Evidence })));

function App() {
  const scope = useScope();
  const data = evaluation(scope.dataset);
  const [collapsed, setCollapsed] = useState(false);
  const previousScreen = useRef(scope.screen);
  const scrollPositions = useRef<Partial<Record<Screen, number>>>({});
  const chatSource = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const restore = history.scrollRestoration;
    history.scrollRestoration = "manual";
    const remember = () => { scrollPositions.current[previousScreen.current] = window.scrollY; };
    window.addEventListener("scroll", remember, { passive: true });
    return () => {
      window.removeEventListener("scroll", remember);
      history.scrollRestoration = restore;
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = scope.theme;
    document.title = "iPAS Learning Hub｜" + labels[scope.screen];
    if (previousScreen.current !== scope.screen) {
      const source = previousScreen.current;
      previousScreen.current = scope.screen;
      const heading = document.getElementById("screen-title");
      heading?.focus({ preventScroll: true });
      const selectors: Partial<Record<Screen, string>> = source === "evidence"
        ? { diagnose: "[data-action=evidence]", document: "[data-action=document-evidence]", chat: "[data-action=chat-evidence]" }
        : source === "document" ? { documents: `[data-document="${CSS.escape(scope.doc)}"]` }
          : source === "diagnose" ? { compare: "[data-action=diagnose]" } : {};
      const selector = selectors[scope.screen];
      window.scrollTo(0, selector ? scrollPositions.current[scope.screen] ?? 0 : 0);
      if (!selector) return;
      const restore = () => {
        if (document.activeElement !== heading) return true;
        const target = scope.screen === "chat" && chatSource.current?.isConnected
          ? chatSource.current : document.querySelector<HTMLElement>(selector);
        if (!target) return false;
        window.scrollTo(0, scrollPositions.current[scope.screen] ?? 0);
        target.focus({ preventScroll: true });
        return true;
      };
      if (restore()) return;
      const observer = new MutationObserver(() => { if (restore()) observer.disconnect(); });
      const main = document.getElementById("prototype-main");
      if (main) observer.observe(main, { childList: true, subtree: true });
      return () => observer.disconnect();
    }
  }, [scope]);
  return <div className={"shell " + (collapsed ? "rail-collapsed" : "side-mode")}
    onClickCapture={event => {
      if (event.target instanceof Element && event.target.closest('a[href^="#/"]')) {
        scrollPositions.current[scope.screen] = window.scrollY;
        if (scope.screen === "chat") chatSource.current = event.target.closest<HTMLElement>("[data-action=chat-evidence]");
      }
    }}>
    <a className="skip" href="#prototype-main"
      onClick={e => { e.preventDefault(); document.getElementById("prototype-main")?.focus(); }}>跳至主要內容</a>
    <Nav scope={scope} collapsed={collapsed} toggle={() => setCollapsed(!collapsed)} />
    <div className="work">
      <Controls scope={scope} />
      <main id="prototype-main" data-screen={scope.screen} tabIndex={-1}>
        <PageHead data={data} scope={scope} />
        {scope.screen === "overview" && <Overview scope={scope} data={data} />}
        {scope.screen === "compare" && <Compare scope={scope} data={data} />}
        {scope.screen === "diagnose" && <Diagnose scope={scope} data={data} />}
        {scope.screen === "documents" && <Documents scope={scope} />}
        {scope.screen === "document" && <DocumentDetail scope={scope} />}
        <div hidden={scope.screen !== "chat"}><ChatWorkspace scope={scope} /></div>
        {scope.screen === "evidence" && <Suspense fallback={<p role="status">載入 PDF…</p>}><Evidence scope={scope} /></Suspense>}
      </main>
    </div>
  </div>;
}

createRoot(document.getElementById("prototype")!).render(<App />);
