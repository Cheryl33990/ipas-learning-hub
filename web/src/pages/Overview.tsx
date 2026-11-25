import { useLayoutEffect, useRef, type MouseEvent } from "react";
import { api, unwrap, useLoad, type KnowledgeBaseSummary } from "../api/client";
import { formatRoute } from "../lib/route";
import { ChunkJump, ErrorBox, shortHash } from "./parts";
import "./documents.css";

export interface DocumentListPosition {
  kb: string;
  doc: string;
  scrollY: number;
}

interface Props {
  query: string;
  onQuery: (value: string) => void;
  remember: (position: DocumentListPosition) => void;
  position?: DocumentListPosition;
  onRestore: () => void;
}

function KnowledgeBaseCard({ kb, query, remember, position, onRestore }: Omit<Props, "onQuery"> & { kb: KnowledgeBaseSummary }) {
  const docs = useLoad(() => unwrap(api.GET("/api/kb/{kb}/docs", { params: { path: { kb: kb.kb } } })), [kb.kb]);
  const target = useRef<HTMLAnchorElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const restore = position?.kb === kb.kb ? position : undefined;
  useLayoutEffect(() => {
    if (!restore || docs.state === "loading") return;
    window.scrollTo(0, restore.scrollY);
    (target.current ?? heading.current)?.focus({ preventScroll: true });
    onRestore();
  }, [restore, docs.state, onRestore]);

  const all = docs.state === "ready" ? docs.data.documents : [];
  const search = query.trim().toLocaleLowerCase();
  const visible = all.filter(doc => doc.name.toLocaleLowerCase().includes(search) || doc.id.toLocaleLowerCase().includes(search));
  const pages = all.every(doc => doc.pages !== null) ? all.reduce((count, doc) => count + (doc.pages ?? 0), 0) : null;
  const open = (event: MouseEvent, doc: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    remember({ kb: kb.kb, doc, scrollY: window.scrollY });
  };

  return <section className="document-library">
    <div className="document-library-heading">
      <div><h2 ref={heading} tabIndex={-1}>知識庫 {kb.kb}</h2>
        <p className="muted">索引 ID <code title={kb.index_id}>{shortHash(kb.index_id, 16)}</code> · {kb.method}</p></div>
      <ChunkJump kb={kb.kb} />
    </div>
    <dl className="document-stats">
      <div><dt>文件</dt><dd>{kb.documents}</dd></div>
      <div><dt>已索引文字頁</dt><dd>{docs.state !== "ready" ? "—" : pages ?? "未記錄"}</dd></div>
      <div><dt>片段</dt><dd>{kb.chunks}</dd></div>
      <div><dt>Embedding</dt><dd>{kb.embedding?.name ?? "未載入"}</dd></div>
    </dl>
    {docs.state === "loading" && <p className="muted" role="status">載入文件清單…</p>}
    {docs.state === "error" && <ErrorBox error={docs.error} />}
    {docs.state === "ready" && (visible.length ? <>
      <p className="document-results muted" role="status">顯示 {visible.length}／{all.length} 份文件</p>
      <ul className="document-list" aria-label={`知識庫 ${kb.kb} 文件`}>
        {visible.map(doc => <li key={doc.id}>
          <div className="document-name"><span className="document-icon" aria-hidden="true">▤</span>
            <div><strong>{doc.name}</strong><div className="mono small muted">{doc.id}</div></div>
          </div>
          <dl className="document-row-meta">
            <div><dt>版本</dt><dd>{doc.version}</dd></div>
            <div><dt>已索引文字頁</dt><dd>{doc.pages ?? "未記錄"}</dd></div>
            <div><dt>片段</dt><dd>{doc.chunks}</dd></div>
          </dl>
          <div className="document-row-action">
            <span className={doc.pdf_url ? "pdf-status available" : "pdf-status"}>{doc.pdf_url ? "PDF 可檢視" : "PDF 未取得"}</span>
            <a ref={restore?.doc === doc.id ? target : undefined}
              aria-label={`查看文件詳細：${doc.name}`} onClick={event => open(event, doc.id)}
              href={formatRoute({ name: "document", kb: kb.kb, doc: doc.id })}>查看文件詳細 →</a>
          </div>
        </li>)}
      </ul>
    </> : <p className="notice" role="status">{search ? "沒有符合的文件，請換一個名稱或文件 ID。" : "目前沒有文件。"}</p>)}
  </section>;
}

export function Overview({ query, onQuery, ...props }: Props) {
  const kbs = useLoad(() => unwrap(api.GET("/api/kb")), []);
  return <div className="document-workspace">
    <header className="document-page-heading">
      <p className="document-eyebrow">知識庫</p><h1>文件管理</h1>
      <p className="muted">瀏覽版本、索引及原頁。本機 PDF 須與索引記錄的雜湊相符。</p>
    </header>
    <label className="document-search">搜尋文件
      <input type="search" placeholder="輸入文件名稱或 ID" value={query} onChange={event => onQuery(event.currentTarget.value)} />
    </label>
    {kbs.state === "loading" && <p className="muted" role="status">載入知識庫…</p>}
    {kbs.state === "error" && <ErrorBox error={kbs.error} />}
    {kbs.state === "ready" && (kbs.data.knowledge_bases.length
      ? kbs.data.knowledge_bases.map(kb => <KnowledgeBaseCard key={kb.kb} kb={kb} query={query} {...props} />)
      : <p className="notice">服務沒有載入任何知識庫。</p>)}
  </div>;
}
