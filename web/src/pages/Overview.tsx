import { useLayoutEffect, useRef, type MouseEvent } from "react";
import { api, unwrap, useLoad, type KnowledgeBaseSummary } from "../api/client";
import { formatRoute } from "../lib/route";
import { ChunkJump, ErrorBox } from "./parts";
import { Accordion, Badge, CopyableIdentifier, EmptyState, PageHeader, Skeleton } from "../ui";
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

const METHOD: Record<string, string> = { bm25: "BM25", vector: "向量", hybrid: "混合（RRF）" };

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
        <p className="muted small">檢索方法 {METHOD[kb.method] ?? kb.method} · 索引 <CopyableIdentifier value={kb.index_id} label={`知識庫 ${kb.kb} 的索引 ID`} /></p></div>
    </div>
    <dl className="document-stats">
      <div><dt>文件</dt><dd>{kb.documents}</dd></div>
      <div><dt>已索引文字頁</dt><dd>{docs.state !== "ready" ? "—" : pages ?? "未記錄"}</dd></div>
      <div><dt>片段</dt><dd>{kb.chunks}</dd></div>
      <div><dt>Embedding</dt><dd>{kb.embedding?.name ?? "未載入"}</dd></div>
    </dl>
    {docs.state === "loading" && <Skeleton label="載入文件清單…" lines={2} />}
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
            <Badge tone={doc.pdf_url ? "success" : "warning"} icon={doc.pdf_url ? "success" : "warning"}
              title={doc.pdf_url ? undefined : "本機沒有與索引雜湊相符的 PDF；仍可查看已索引的頁面文字"}>
              {doc.pdf_url ? "PDF 可檢視" : "PDF 未取得"}
            </Badge>
            <a ref={restore?.doc === doc.id ? target : undefined}
              aria-label={`查看文件詳細：${doc.name}`} onClick={event => open(event, doc.id)}
              href={formatRoute({ name: "document", kb: kb.kb, doc: doc.id })}>查看文件詳細 →</a>
          </div>
        </li>)}
      </ul>
    </> : <EmptyState title={search ? "沒有符合的文件" : "目前沒有文件"}>{search ? "請換一個名稱或文件 ID。" : "這個知識庫還沒有索引任何文件。"}</EmptyState>)}
    <Accordion plain summary="依片段 ID 開啟">
      <ChunkJump kb={kb.kb} />
    </Accordion>
  </section>;
}

export function Overview({ query, onQuery, ...props }: Props) {
  const kbs = useLoad(() => unwrap(api.GET("/api/kb")), []);
  return <div className="document-workspace">
    <PageHeader eyebrow="知識庫" title="文件管理" description="查看各知識庫的文件、版本與 PDF 原頁。" />
    <label className="document-search ui-field">
      <span className="ui-field__label">搜尋文件</span>
      <input type="search" placeholder="輸入文件名稱或 ID" value={query} onChange={event => onQuery(event.currentTarget.value)} />
    </label>
    {kbs.state === "loading" && <Skeleton label="載入知識庫…" />}
    {kbs.state === "error" && <ErrorBox error={kbs.error} />}
    {kbs.state === "ready" && (kbs.data.knowledge_bases.length
      ? kbs.data.knowledge_bases.map(kb => <KnowledgeBaseCard key={kb.kb} kb={kb} query={query} {...props} />)
      : <EmptyState title="沒有知識庫">服務沒有載入任何知識庫。</EmptyState>)}
  </div>;
}
