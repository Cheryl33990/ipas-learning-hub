import { useState } from "react";
import { api, unwrap, useLoad, type DocumentInfo, type KnowledgeBaseSummary } from "../../src/api/client";
import { Section } from "./charts";
import { scopeLink, type Scope } from "./data";
import { demoDocument } from "./fixture";

export const documentErrata = (doc: DocumentInfo) => doc.errata === null ? "舊索引未記錄"
  : doc.errata === "applied" ? `${doc.errata_applied} / ${doc.errata_count} 筆已套用` : `${doc.errata_count} 筆，未套用`;

export function WorkspaceStatus({ kind, title, detail, retry }: {
  kind: "loading" | "error" | "empty"; title: string; detail?: string; retry?: () => void;
}) {
  return <div className={`workspace-status ${kind}`} role={kind === "error" ? "alert" : "status"}>
    <strong>{title}</strong>{detail && <p>{detail}</p>}
    {retry && <button type="button" onClick={retry}>重試</button>}
  </div>;
}

export function Documents({ scope }: { scope: Scope }) {
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState(scope.query);
  const isDemo = scope.kb === "demo";
  const kbs = useLoad(
    () => isDemo ? Promise.resolve([] as KnowledgeBaseSummary[]) : unwrap(api.GET("/api/kb")).then(data => data.knowledge_bases),
    [attempt, isDemo],
  );
  const available = kbs.state === "ready" ? kbs.data : [];
  const selected = available.find(kb => kb.kb === scope.kb) ?? available[0];
  const documents = useLoad(
    () => isDemo ? Promise.resolve([demoDocument])
      : selected ? unwrap(api.GET("/api/kb/{kb}/docs", { params: { path: { kb: selected.kb } } })).then(result => result.documents)
        : Promise.resolve([]),
    [isDemo, selected?.kb, attempt],
  );
  const kb = isDemo ? "demo" : selected?.kb ?? "";
  const all = documents.state === "ready" ? documents.data : [];
  const visible = all.filter(doc => (doc.name + " " + doc.id).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const total = all.every(doc => doc.pages !== null) ? all.reduce((sum, doc) => sum + (doc.pages ?? 0), 0) : null;
  const loading = kbs.state === "loading" || documents.state === "loading";
  const error = kbs.state === "error" ? kbs.error : documents.state === "error" ? documents.error : null;
  const changeKb = (id: string) => {
    setQuery("");
    location.hash = scopeLink(scope, { kb: id, query: "" });
  };
  return <>
    <div className="workspace-strip"><div><strong>{isDemo ? "合成知識庫" : "本機知識庫"}</strong>
      <p>{isDemo ? "自製文件示範，未連到本機教材索引。" : "唯讀瀏覽目前載入的索引。"}</p></div>
      <button type="button" onClick={() => changeKb(isDemo ? "" : "demo")}>{isDemo ? "切回本機知識庫" : "開啟合成文件"}</button>
    </div>
    {loading && <WorkspaceStatus kind="loading" title="載入知識庫與文件…" />}
    {!loading && error && <WorkspaceStatus kind="error" title="無法載入本機資料" detail={error.message} retry={() => setAttempt(attempt + 1)} />}
    {!loading && !error && <>
      <div className="document-stats">
        <div><span>文件</span><strong>{all.length}</strong></div>
        <div><span>已索引文字頁</span><strong>{total ?? "未記錄"}</strong></div>
        <div><span>片段</span><strong>{all.reduce((sum, doc) => sum + doc.chunks, 0)}</strong></div>
        <div><span>Embedding</span><strong>{isDemo ? "合成資料" : selected?.embedding?.name ?? "未載入"}</strong></div>
      </div>
      <Section title="知識庫文件" note={isDemo ? "示範文件與聊天共用同一份 PDF" : selected ? `索引 ${selected.index_id.slice(0, 12)}…` : "目前未載入知識庫"}>
        <div className="document-controls">
          {!isDemo && <label className="control"><span>知識庫</span><select value={kb} onChange={event => changeKb(event.currentTarget.value)}>
            {available.length === 0 && <option value="">未載入</option>}
            {available.map(item => <option key={item.kb} value={item.kb}>{item.kb}</option>)}
          </select></label>}
          <label className="search-label"><span>搜尋文件</span><input type="search" value={query} placeholder="名稱或文件 ID" onChange={event => setQuery(event.currentTarget.value)} /></label>
        </div>
        {visible.length ? <div className="document-list">
          <div className="document-list-header"><span>文件</span><span>版本</span><span>索引頁</span><span>片段</span><span>PDF</span></div>
          {visible.map(doc => <a key={doc.id} data-document={doc.id}
            href={scopeLink(scope, { screen: "document", kb, doc: doc.id, query, chunk: "" })}>
            <span className="doc-name"><i aria-hidden="true">▤</i><span><strong>{doc.name}</strong><small>{doc.id}</small></span></span>
            <span><small>版本 </small>{doc.version}</span><span><small>索引頁 </small>{doc.pages ?? "未記錄"}</span>
            <span><small>片段 </small>{doc.chunks}</span><span className={doc.pdf_url || isDemo ? "doc-ready" : "muted"}>{doc.pdf_url || isDemo ? "可檢視" : "未取得"} ›</span>
          </a>)}
        </div> : <WorkspaceStatus kind="empty" title={query ? "沒有符合的文件" : "目前沒有文件"} detail={query ? "請換一個名稱或文件 ID。" : undefined} />}
      </Section>
    </>}
  </>;
}

export function DocumentDetail({ scope }: { scope: Scope }) {
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState("");
  const demo = scope.kb === "demo";
  const entry = useLoad(async () => {
    if (demo) return { document: scope.doc === demoDocument.id ? demoDocument : undefined, kb: undefined };
    if (!scope.kb) return { document: undefined, kb: undefined };
    const [docs, library] = await Promise.all([
      unwrap(api.GET("/api/kb/{kb}/docs", { params: { path: { kb: scope.kb } } })),
      unwrap(api.GET("/api/kb")),
    ]);
    return { document: docs.documents.find(doc => doc.id === scope.doc), kb: library.knowledge_bases.find(kb => kb.kb === scope.kb) };
  }, [demo, scope.kb, scope.doc, attempt]);
  const back = <a data-action="return-documents" className="back-link" href={scopeLink(scope, { screen: "documents" })}>← 返回文件清單</a>;
  if (entry.state === "loading") return <>{back}<WorkspaceStatus kind="loading" title="載入文件…" /></>;
  if (entry.state === "error") return <>{back}<WorkspaceStatus kind="error" title="無法載入文件" detail={entry.error.message} retry={() => setAttempt(attempt + 1)} /></>;
  const { document: doc, kb } = entry.data;
  if (!doc) return <>{back}<WorkspaceStatus kind="empty" title="找不到文件" detail="請從目前的文件清單重新選取。" /></>;
  const target = Number(page || doc.first_pdf_page);
  const valid = doc.first_pdf_page && doc.last_pdf_page && Number.isInteger(target) && target >= doc.first_pdf_page && target <= doc.last_pdf_page;
  return <>{back}<div className="workspace-strip"><div><h2>{doc.name}</h2><p>{doc.id} · 版本 {doc.version}{demo && " · 合成示範"}</p></div>
    {valid && <a className="action" data-action="document-evidence" href={scopeLink(scope, { screen: "evidence", from: "document", page: target, chunk: "" })}>開啟 PDF 與片段 →</a>}
    </div>
    <div className="details-layout">
      <Section title="版本與索引">
        <dl className="meta">
          <div><dt>版本</dt><dd>{doc.version}</dd></div>
          <div><dt>SHA-256</dt><dd><code>{demo ? "合成 PDF 在瀏覽器內生成" : doc.sha256}</code></dd></div>
          <div><dt>Parser</dt><dd>{doc.parser}</dd></div>
          <div><dt>索引 ID</dt><dd><code>{doc.index_id}</code></dd></div>
          <div><dt>Embedding</dt><dd>{doc.embedding_model ?? "未記錄"}</dd></div>
          <div><dt>Embedding revision</dt><dd><code>{doc.embedding_revision ?? "未記錄"}</code></dd></div>
          <div><dt>Chunking</dt><dd>{kb?.chunk_size && kb.chunk_stride ? `${kb.chunk_size} 字／步長 ${kb.chunk_stride}` : "未記錄固定設定"}</dd></div>
          <div><dt>勘誤摘要</dt><dd>{documentErrata(doc)}。現有 API 提供筆數摘要。</dd></div>
        </dl>
      </Section>
      <Section title="頁面與片段">
        <dl className="meta">
          <div><dt>已索引文字頁</dt><dd>{doc.pages ?? "未記錄"}</dd></div>
          <div><dt>片段</dt><dd>{doc.chunks}</dd></div>
          <div><dt>已索引頁序範圍</dt><dd>{doc.first_pdf_page ? `${doc.first_pdf_page}～${doc.last_pdf_page}` : "未記錄"}</dd></div>
          <div><dt>原始 PDF</dt><dd>{demo || doc.pdf_url ? "可檢視" : "沒有雜湊相符的本機檔案"}</dd></div>
        </dl>
        {doc.first_pdf_page && doc.last_pdf_page && <label className="control page-choose"><span>選擇實體頁序</span>
          <input type="number" min={doc.first_pdf_page} max={doc.last_pdf_page} value={page} placeholder={String(doc.first_pdf_page)}
            onChange={event => setPage(event.currentTarget.value)} /></label>}
        {!valid && page && <p className="muted" role="status">請輸入在已索引範圍內的整數頁碼。</p>}
      </Section>
    </div>
  </>;
}
