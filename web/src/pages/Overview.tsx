import { api, unwrap, useLoad, type DocumentInfo, type KnowledgeBaseSummary } from "../api/client";
import { formatRoute } from "../lib/route";
import { ChunkJump, ErrorBox, shortHash } from "./parts";

function errata(doc: DocumentInfo): string {
  if (doc.errata === null) return "舊索引未記錄";
  if (doc.errata === "not_applied") return "未套用";
  return `已套用 ${doc.errata_applied}／${doc.errata_count} 筆`;
}

function KnowledgeBaseCard({ kb }: { kb: KnowledgeBaseSummary }) {
  const docs = useLoad(() => unwrap(api.GET("/api/kb/{kb}/docs", { params: { path: { kb: kb.kb } } })), [kb.kb]);
  return (
    <section className="card">
      <h2>
        {kb.kb} <span className="muted small">模型 {kb.models.join("、")}</span>
      </h2>
      <dl className="facts">
        <dt>index_id</dt>
        <dd className="mono" title={kb.index_id}>
          {shortHash(kb.index_id, 16)}
        </dd>
        <dt>檢索方法</dt>
        <dd>{kb.method}</dd>
        <dt>文件／片段</dt>
        <dd>
          {kb.documents} 份／{kb.chunks} 段
        </dd>
        <dt>切塊</dt>
        <dd>{kb.chunk_size && kb.chunk_stride ? `${kb.chunk_size} 字，步長 ${kb.chunk_stride}` : "舊索引未記錄"}</dd>
        <dt>embedding</dt>
        <dd>
          {kb.embedding ? (
            <>
              {kb.embedding.name} <span className="mono small">{shortHash(kb.embedding.revision, 10)}</span>（
              {kb.embedding.dimensions} 維）
            </>
          ) : (
            "無（只能 BM25）"
          )}
        </dd>
      </dl>
      <ChunkJump kb={kb.kb} />
      {docs.state === "loading" && <p className="muted">載入文件清單…</p>}
      {docs.state === "error" && <ErrorBox error={docs.error} />}
      {docs.state === "ready" && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>文件</th>
                <th>版本</th>
                <th>SHA-256</th>
                <th className="num">頁數</th>
                <th className="num">片段</th>
                <th>PDF 頁</th>
                <th>勘誤</th>
                <th>本機 PDF</th>
              </tr>
            </thead>
            <tbody>
              {docs.data.documents.map((doc) => (
                <tr key={doc.id}>
                  <td>
                    {doc.first_pdf_page ? (
                      <a href={formatRoute({ name: "page", kb: kb.kb, doc: doc.id, page: doc.first_pdf_page })}>{doc.name}</a>
                    ) : (
                      doc.name
                    )}
                    <div className="mono small muted">{doc.id}</div>
                  </td>
                  <td>{doc.version}</td>
                  <td className="mono small" title={doc.sha256}>
                    {shortHash(doc.sha256)}
                  </td>
                  <td className="num">{doc.pages ?? "—"}</td>
                  <td className="num">{doc.chunks}</td>
                  <td>{doc.first_pdf_page ? `${doc.first_pdf_page}–${doc.last_pdf_page}` : "舊索引未記錄"}</td>
                  <td>{errata(doc)}</td>
                  <td>{doc.pdf_url ? "可開啟" : <span className="warn">沒有相符的檔案</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function Overview() {
  const kbs = useLoad(() => unwrap(api.GET("/api/kb")), []);
  if (kbs.state === "loading") return <p className="muted">載入知識庫…</p>;
  if (kbs.state === "error") return <ErrorBox error={kbs.error} />;
  if (kbs.data.knowledge_bases.length === 0) return <p className="notice">服務沒有載入任何知識庫。</p>;
  return (
    <>
      <h1>文件總覽</h1>
      <p className="muted">
        「本機 PDF」只在本機檔案的 SHA-256 與索引記錄相同時才可開啟；教材請以 <code>cli fetch</code> 自行下載。
      </p>
      {kbs.data.knowledge_bases.map((kb) => (
        <KnowledgeBaseCard key={kb.kb} kb={kb} />
      ))}
    </>
  );
}
