import { useEffect, useState } from "react";
import { api, unwrap, useLoad } from "../../src/api/client";
import { PagePanes } from "../../src/pages/PagePanes";
import { scopeLink, type Scope } from "./data";
import { WorkspaceStatus } from "./documents";
import { demoDocument, demoPage, fixture, syntheticPdf } from "./fixture";

export function Evidence({ scope }: { scope: Scope }) {
  const demo = !scope.kb || scope.kb === "demo";
  const [url, setUrl] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [chosen, setChosen] = useState("");
  const legacyChunk = !demo && !scope.doc ? scope.chunk : "";
  useEffect(() => {
    if (!demo) return;
    const pdfUrl = URL.createObjectURL(syntheticPdf());
    setUrl(pdfUrl);
    return () => URL.revokeObjectURL(pdfUrl);
  }, [demo]);
  useEffect(() => setChosen(""), [scope.kb, scope.doc, scope.page, scope.chunk]);

  // 片段查詢與正式 ChunkInspector 共用 API，保留原型自己的返回路徑。
  const entry = useLoad(async () => {
    if (demo) return { page: demoPage(scope.page, url), doc: demoDocument, detached: undefined };
    const paths = { kb: scope.kb };
    const docs = unwrap(api.GET("/api/kb/{kb}/docs", { params: { path: paths } }));
    if (legacyChunk) {
      const [list, detail] = await Promise.all([docs,
        unwrap(api.GET("/api/kb/{kb}/chunks/{chunk_id}", { params: { path: { ...paths, chunk_id: legacyChunk } } }))]);
      return { page: detail.page, doc: list.documents.find(doc => doc.id === detail.chunk.doc), detached: detail.page ? undefined : detail.chunk };
    }
    const [list, page] = await Promise.all([docs,
      unwrap(api.GET("/api/kb/{kb}/docs/{doc}/pages/{page}", { params: { path: { ...paths, doc: scope.doc, page: scope.page } } }))]);
    return { page, doc: list.documents.find(doc => doc.id === scope.doc), detached: undefined };
  }, [demo, url, scope.kb, scope.doc, scope.page, legacyChunk, attempt]);

  const backScreen = scope.from === "document" && !scope.doc && (entry.state !== "ready" || !entry.data.doc) ? "documents" : scope.from;
  const back = <a className="back-link" href={scopeLink(scope, {
    screen: backScreen, doc: entry.state === "ready" ? entry.data.doc?.id ?? scope.doc : scope.doc,
  })} data-action="return">← 返回{scope.from === "chat" ? "聊天" : scope.from === "document" ? "文件" : "診斷"}</a>;
  if (entry.state === "loading" || demo && !url) return <>{back}<WorkspaceStatus kind="loading" title="載入原頁與片段…" /></>;
  if (entry.state === "error") return <>{back}<WorkspaceStatus kind="error" title="無法載入證據" detail={entry.error.message} retry={() => setAttempt(attempt + 1)} /></>;
  const { page, doc, detached } = entry.data;
  if (!page) return <>{back}<WorkspaceStatus kind="empty" title="沒有可檢視的 PDF 頁" detail={detached ? "舊索引未記錄此片段的頁序。" : "請選擇有效的頁碼。"} />
    {detached && <blockquote className="parsed-quote">{detached.text}</blockquote>}</>;
  const selected = page.chunks.find(chunk => chunk.id === (chosen || scope.chunk)) ?? page.chunks[0];
  const citation = demo && scope.from !== "document" ? fixture.find(item => item.id === (scope.chunk || selected?.id)) : undefined;
  const pageLink = (number: number) => scopeLink(scope, { page: number, doc: doc?.id ?? scope.doc, chunk: "" });

  return <>{back}
    <div className="workspace-strip evidence-strip">
      <div><h2>{doc?.name ?? page.doc}</h2><p>版本 {doc?.version ?? "未記錄"} · 實體第 {page.pdf_page} 頁 · 頁標 {page.page_label ?? "未記錄"}{demo ? " · 合成示範" : " · 本機索引"}</p></div>
      <div className="evidence-pages">
        {doc?.first_pdf_page && page.pdf_page > doc.first_pdf_page && <a className="action secondary" href={pageLink(page.pdf_page - 1)}>上一頁</a>}
        {doc?.last_pdf_page && page.pdf_page < doc.last_pdf_page && <a className="action secondary" href={pageLink(page.pdf_page + 1)}>下一頁</a>}
        {page.pdf_url && <a href={page.pdf_url.split("#")[0] + "#page=" + page.pdf_page} target="_blank" rel="noreferrer">開啟 PDF 原頁 ↗</a>}
      </div>
    </div>
    {citation && <div className="citation-line"><strong>合成引用 · {citation.verdict}</strong><p>{citation.explanation} 模型核對不等同事實查核。</p></div>}
    {page.chunks.length > 0 && <div className="source-buttons" role="group" aria-label="選擇片段">
      {page.chunks.map((chunk, index) => <button type="button" key={chunk.id} aria-pressed={selected?.id === chunk.id}
        onClick={() => setChosen(chunk.id)}>片段 {index + 1}</button>)}
    </div>}
    <div className="shared-panes">
      <PagePanes key={page.kb + "/" + page.doc + "/" + page.pdf_page} page={page} selected={selected?.id} />
    </div>
  </>;
}
