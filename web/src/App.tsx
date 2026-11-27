import { useEffect, useRef, useState } from "react";
import { api, unwrap, useLoad } from "./api/client";
import { formatRoute, parseRoute, type Route } from "./lib/route";
import { ChatPage } from "./pages/ChatPage";
import { EvalPage } from "./pages/EvalPage";
import { Overview, type DocumentListPosition } from "./pages/Overview";
import { DocumentDetail } from "./pages/DocumentDetail";
import { EvidenceCitation, type Citation, type OpenCitationEvidence } from "./pages/CitationChecks";
import { PageViewer } from "./pages/PageViewer";
import { SearchPage } from "./pages/SearchPage";
import { ErrorBox } from "./pages/parts";

import { WorkspaceShell } from "./WorkspaceShell";
import { CopyableIdentifier, PageHeader, Skeleton } from "./ui";
import { EvaluationWorkspace } from "./pages/EvaluationWorkspace";

function currentRoute(): Route {
  return window.location.hash ? parseRoute(window.location.hash) : { name: "evaluation" };
}

function useRoute(): Route {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const onChange = () => setRoute(currentRoute);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

/** #/kb/<kb>/chunks/<id>：查出片段所在頁後改寫成頁面網址（取代歷史紀錄，上一頁不會卡在這裡）。 */
function ChunkRedirect({ kb, chunk, citation }: { kb: string; chunk: string; citation?: Citation }) {
  const detail = useLoad(
    () => unwrap(api.GET("/api/kb/{kb}/chunks/{chunk_id}", { params: { path: { kb, chunk_id: chunk } } })),
    [kb, chunk],
  );
  useEffect(() => {
    if (detail.state === "ready" && detail.data.page) {
      const target = formatRoute({ name: "page", kb, doc: detail.data.chunk.doc, page: detail.data.page.pdf_page, chunk });
      window.location.replace(target);
    }
  }, [detail, kb, chunk]);
  if (detail.state === "error") return <ErrorBox error={detail.error} />;
  if (detail.state === "ready" && !detail.data.page) {
    return <div className="document-workspace evidence-workspace">
      <a className="ui-back" href={citation ? formatRoute({ name: "chat" })
        : formatRoute({ name: "document", kb, doc: detail.data.chunk.doc })}>
        {citation ? "← 返回聊天" : "← 返回文件詳細"}
      </a>
      <PageHeader title="證據工作區" description={<CopyableIdentifier full value={chunk} label="片段 ID" />} />
      {citation && <EvidenceCitation citation={citation} selected={chunk} />}
      <p className="notice">此索引沒有記錄 PDF 實體頁序。仍可查看片段文字。</p>
      <section className="document-section"><h2>片段文字</h2><p className="plain-chunk">{detail.data.chunk.text}</p></section>
    </div>;
  }
  return <Skeleton label={`查詢片段 ${chunk}…`} />;
}

export function App() {
  const route = useRoute();
  const kbs = useLoad(() => unwrap(api.GET("/api/kb")), []);
  const [query, setQuery] = useState("");
  const listPosition = useRef<DocumentListPosition | undefined>(undefined);
  const [evidenceOrigin, setEvidenceOrigin] = useState<{
    citation: Citation; kb: string; doc: string; opener: HTMLAnchorElement; scrollY: number;
  }>();
  const openCitationEvidence: OpenCitationEvidence = (kb, { chunk, page }, citation, opener) => {
    setEvidenceOrigin({ citation, kb, doc: chunk.doc, opener, scrollY: window.scrollY });
    window.location.hash = formatRoute(page ? { name: "page", kb, doc: chunk.doc, page: page.pdf_page, chunk: chunk.id }
      : { name: "chunk", kb, chunk: chunk.id });
  };
  const activeCitation = evidenceOrigin && (
    (route.name === "page" && evidenceOrigin.kb === route.kb && evidenceOrigin.doc === route.doc)
    || (route.name === "chunk" && evidenceOrigin.kb === route.kb && evidenceOrigin.citation.source.id === route.chunk)
  ) ? evidenceOrigin.citation : undefined;
  // 檢索除錯的連結：優先用目前頁面的知識庫；否則用有向量的知識庫（才能比較三種方法，審查 S11），再退回第一個
  const loaded = kbs.state === "ready" ? kbs.data.knowledge_bases : [];
  const searchKb = "kb" in route ? route.kb : (loaded.find(kb => kb.embedding) ?? loaded[0])?.kb ?? "ipas";
  const previous = useRef(route.name);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 既有寫法：來源改變時重設本地狀態；改成 key 重掛載另案評估
    if (!activeCitation && evidenceOrigin && route.name !== "chat") setEvidenceOrigin(undefined);
    if (previous.current !== route.name) {
      previous.current = route.name;
      if (route.name === "chat" && evidenceOrigin) {
        window.scrollTo(0, evidenceOrigin.scrollY);
        evidenceOrigin.opener.focus({ preventScroll: true });
        setEvidenceOrigin(undefined);
        return;
      }
      if (route.name === "overview" && listPosition.current) return;
      if (route.name === "document" && route.selectedPage !== undefined) return;
      window.scrollTo(0, 0);
      document.getElementById("workspace-main")?.focus({ preventScroll: true });
    }
  }, [route, evidenceOrigin, activeCitation]);

  const summary = kbs.state === "ready" && "kb" in route
    ? kbs.data.knowledge_bases.find(kb => kb.kb === route.kb) : undefined;

  return <WorkspaceShell route={route} searchKb={searchKb} evidenceFromChat={!!activeCitation}>
    {/* eslint-disable-next-line react-hooks/refs -- 既有寫法：回到總覽時讀一次捲動位置，不需要觸發重繪 */}
    {route.name === "overview" && <Overview query={query} onQuery={setQuery} position={listPosition.current}
      remember={position => { listPosition.current = position; }} onRestore={() => { listPosition.current = undefined; }} />}
    {route.name === "document" && <DocumentDetail key={formatRoute(route)} {...route} summary={summary} restoreFocus={route.selectedPage !== undefined} />}
    {(route.name === "chat" || activeCitation) && <div hidden={route.name !== "chat"}><ChatPage onOpenEvidence={openCitationEvidence} /></div>}
    {(route.name === "evaluation" || route.name === "eval")
      && <EvaluationWorkspace key={route.name} dataset={route.dataset} compare={route.name === "eval"} />}
    {route.name === "research" && <>
      <a className="ui-back" href={formatRoute({ name: "eval", dataset: route.dataset })}>← 返回實驗比較</a>
      <div className="research-workspace"><EvalPage /></div>
    </>}
    {route.name === "search" && <SearchPage kb={route.kb} q={route.q} k={route.k} />}
    {route.name === "page" && <PageViewer key={formatRoute({ name: "document", kb: route.kb, doc: route.doc })}
      {...route} citation={activeCitation} />}
    {route.name === "chunk" && <ChunkRedirect key={formatRoute(route)} kb={route.kb} chunk={route.chunk} citation={activeCitation} />}
  </WorkspaceShell>;
}
