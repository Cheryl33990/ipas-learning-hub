import { useEffect, useState } from "react";
import { api, unwrap, useLoad } from "./api/client";
import { formatRoute, parseRoute, type Route } from "./lib/route";
import { ChatPage } from "./pages/ChatPage";
import { Overview } from "./pages/Overview";
import { PageViewer } from "./pages/PageViewer";
import { ErrorBox } from "./pages/parts";

function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseRoute(window.location.hash));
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
  return (
    <div className="app">
      <header className="topbar">
        <a href={formatRoute({ name: "overview" })} className="brand">
          RAG 可觀測性
        </a>
        <nav className="links">
          <a href={formatRoute({ name: "overview" })} className={route.name === "chat" ? "" : "here"}>
            文件
          </a>
          <a href={formatRoute({ name: "chat" })} className={route.name === "chat" ? "here" : ""}>
            聊天
          </a>
        </nav>
        <span className="muted small">本機工具：只讀你自己下載到本機的教材與索引</span>
      </header>
      <main>
        {route.name === "overview" && <Overview />}
        {route.name === "chat" && <ChatPage />}
        {route.name === "page" && <PageViewer {...route} />}
        {route.name === "chunk" && <ChunkRedirect kb={route.kb} chunk={route.chunk} />}
      </main>
    </div>
  );
}
