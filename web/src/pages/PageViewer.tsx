import { useEffect, useState } from "react";
import { api, unwrap, useLoad, type DocumentInfo } from "../api/client";
import { formatRoute } from "../lib/route";
import { PagePanes } from "./PagePanes";
import { ChunkJump, ErrorBox } from "./parts";

function go(kb: string, doc: string, page: number, chunk?: string) {
  window.location.hash = formatRoute({ name: "page", kb, doc, page, ...(chunk ? { chunk } : {}) });
}

function PageNav({ kb, doc, page, info }: { kb: string; doc: string; page: number; info?: DocumentInfo }) {
  const [value, setValue] = useState(String(page));
  useEffect(() => setValue(String(page)), [page]);
  const last = info?.last_pdf_page ?? undefined;
  return (
    <div className="nav">
      <button disabled={page <= 1} onClick={() => go(kb, doc, page - 1)}>
        ← 上一頁
      </button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(value);
          if (Number.isInteger(n) && n >= 1) go(kb, doc, n);
        }}
      >
        <label>
          PDF 第 <input className="page-input" value={value} onChange={(e) => setValue(e.target.value)} /> 頁
        </label>
        {last && <span className="muted">（已索引到第 {last} 頁）</span>}
      </form>
      <button disabled={last !== undefined && page >= last} onClick={() => go(kb, doc, page + 1)}>
        下一頁 →
      </button>
    </div>
  );
}

interface Props {
  kb: string;
  doc: string;
  page: number;
  chunk?: string;
}

export function PageViewer({ kb, doc, page, chunk }: Props) {
  const docs = useLoad(() => unwrap(api.GET("/api/kb/{kb}/docs", { params: { path: { kb } } })), [kb]);
  const view = useLoad(
    () => unwrap(api.GET("/api/kb/{kb}/docs/{doc}/pages/{page}", { params: { path: { kb, doc, page } } })),
    [kb, doc, page],
  );
  const info = docs.state === "ready" ? docs.data.documents.find((d) => d.id === doc) : undefined;
  const chunks = view.state === "ready" ? view.data.chunks : [];
  const selected = chunk && chunks.some((c) => c.id === chunk) ? chunk : chunks[0]?.id;

  return (
    <>
      <div className="crumbs">
        <a href={formatRoute({ name: "overview" })}>文件總覽</a> / {kb} / {info?.name ?? doc}
        {info && <span className="muted small"> 版本 {info.version}</span>}
      </div>
      <PageNav kb={kb} doc={doc} page={page} info={info} />
      {view.state === "loading" && <p className="muted">載入第 {page} 頁…</p>}
      {view.state === "error" && (
        <ErrorBox error={view.error}>
          {info?.last_pdf_page && view.error.status === 404 && page > info.last_pdf_page && (
            <>
              {" "}
              <a href={formatRoute({ name: "page", kb, doc, page: info.last_pdf_page })}>到最後一頁（第 {info.last_pdf_page} 頁）</a>
            </>
          )}
        </ErrorBox>
      )}
      {view.state === "ready" && <PagePanes page={view.data} selected={selected} onSelect={(id) => go(kb, doc, page, id)} />}
      <ChunkJump kb={kb} />
    </>
  );
}
