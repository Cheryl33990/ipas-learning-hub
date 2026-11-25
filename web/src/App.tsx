import { useEffect, useRef, useState } from "react";
import { api, unwrap, useLoad } from "./api/client";
import { formatRoute, parseRoute, type Route } from "./lib/route";
import { ChatPage } from "./pages/ChatPage";
import { EvalPage } from "./pages/EvalPage";
import { Overview } from "./pages/Overview";
import { PageViewer } from "./pages/PageViewer";
import { SearchPage } from "./pages/SearchPage";
import { ErrorBox } from "./pages/parts";

import { WorkspaceShell } from "./WorkspaceShell";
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
function ChunkRedirect({ kb, chunk }: { kb: string; chunk: string }) {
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
    return <p className="notice">此索引沒有記錄片段 {chunk} 的 PDF 頁，無法開到對應頁；片段文字：{detail.data.chunk.text}</p>;
  }
  return <p className="muted">查詢片段 {chunk}…</p>;
}

export function App() {
  const route = useRoute();
  const kbs = useLoad(() => unwrap(api.GET("/api/kb")), []);
  // 檢索除錯的連結：優先用目前頁面的知識庫，否則用服務載入的第一個
  const searchKb = "kb" in route ? route.kb : kbs.state === "ready" ? (kbs.data.knowledge_bases[0]?.kb ?? "ipas") : "ipas";
  const previous = useRef(route.name);
  useEffect(() => {
    if (previous.current !== route.name) {
      previous.current = route.name;
      window.scrollTo(0, 0);
      document.getElementById("workspace-main")?.focus({ preventScroll: true });
    }
  }, [route.name]);

  return <WorkspaceShell route={route} searchKb={searchKb}>
    {route.name === "overview" && <Overview />}
    {route.name === "chat" && <ChatPage />}
    {(route.name === "evaluation" || route.name === "eval")
      && <EvaluationWorkspace key={route.name} dataset={route.dataset} compare={route.name === "eval"} />}
    {route.name === "research" && <>
      <a href={formatRoute({ name: "eval", dataset: route.dataset })}>← 返回實驗比較</a>
      <EvalPage />
    </>}
    {route.name === "search" && <SearchPage kb={route.kb} q={route.q} k={route.k} />}
    {route.name === "page" && <PageViewer {...route} />}
    {route.name === "chunk" && <ChunkRedirect kb={route.kb} chunk={route.chunk} />}
  </WorkspaceShell>;
}
