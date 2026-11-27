import { useEffect, useState } from "react";
import { api, unwrap, useLoad, type DocumentInfo } from "../api/client";
import { formatRoute } from "../lib/route";
import type { Citation } from "./CitationChecks";
import { PagePanes } from "./PagePanes";
import { ChunkJump, ErrorBox } from "./parts";
import { Accordion, Alert, Button, PageHeader, Skeleton } from "../ui";

function PageNav({ page, info, go }: { page: number; info?: DocumentInfo; go: (page: number) => void }) {
  const [value, setValue] = useState(String(page));
  // eslint-disable-next-line react-hooks/set-state-in-effect -- 既有寫法：來源改變時重設本地狀態；改成 key 重掛載另案評估
  useEffect(() => setValue(String(page)), [page]);
  const last = info?.last_pdf_page ?? undefined;
  return (
    <div className="nav">
      <Button disabled={page <= 1} onClick={() => go(page - 1)}>
        ← 上一頁
      </Button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(value);
          if (Number.isSafeInteger(n) && n >= 1) go(n);
        }}
      >
        <label className="page-nav-field">
          PDF 實體頁序 <input className="page-input" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} />
        </label>
        {last && <span className="muted">（已索引到第 {last} 頁）</span>}
      </form>
      <Button disabled={last !== undefined && page >= last} onClick={() => go(page + 1)}>
        下一頁 →
      </Button>
    </div>
  );
}

interface Props {
  kb: string;
  doc: string;
  page: number;
  chunk?: string;
  returnPage?: number;
  citation?: Citation;
}

function EvidencePage({ kb, doc, page, chunk, citation, info, href, onSelect }: Omit<Props, "returnPage"> & {
  info?: DocumentInfo;
  href: (page: number) => string;
  onSelect: (id: string) => void;
}) {
  const view = useLoad(
    () => unwrap(api.GET("/api/kb/{kb}/docs/{doc}/pages/{page}", { params: { path: { kb, doc, page } } })),
    [kb, doc, page],
  );
  const chunks = view.state === "ready" ? view.data.chunks : [];
  const selected = chunk && chunks.some((c) => c.id === chunk) ? chunk : chunks[0]?.id;
  if (view.state === "loading") return <Skeleton label={`載入第 ${page} 頁…`} lines={5} />;
  if (view.state === "error") return <ErrorBox error={view.error}>
    {info?.last_pdf_page && view.error.status === 404 && page > info.last_pdf_page && <>
      {" "}<a href={href(info.last_pdf_page)}>到最後一頁（第 {info.last_pdf_page} 頁）</a>
    </>}
  </ErrorBox>;
  return <>
    {chunk && selected !== chunk && <Alert tone="warning">此頁找不到指定的片段 <code>{chunk}</code>。</Alert>}
    <PagePanes page={view.data} selected={selected} onSelect={onSelect} citation={citation} />
  </>;
}

export function PageViewer({ kb, doc, page, chunk, returnPage, citation }: Props) {
  const docs = useLoad(() => unwrap(api.GET("/api/kb/{kb}/docs", { params: { path: { kb } } })), [kb]);
  const info = docs.state === "ready" ? docs.data.documents.find(d => d.id === doc) : undefined;
  const href = (page: number, chunk?: string) => formatRoute({ name: "page", kb, doc, page, chunk, returnPage });
  const go = (page: number, chunk?: string) => { window.location.hash = href(page, chunk); };

  return (
    <div className="document-workspace evidence-workspace">
      <a className="ui-back" href={citation ? formatRoute({ name: "chat" })
        : formatRoute({ name: "document", kb, doc, selectedPage: returnPage })}>
        {citation ? "← 返回聊天" : "← 返回文件詳細"}
      </a>
      <PageHeader eyebrow={`知識庫 / ${kb}`} title="證據工作區"
        description={<>{info?.name ?? doc}{info && <> · 版本 {info.version}</>}</>} />
      <PageNav page={page} info={info} go={go} />
      <EvidencePage key={page} kb={kb} doc={doc} page={page} chunk={chunk} citation={citation} info={info}
        href={href} onSelect={id => go(page, id)} />
      <Accordion summary="依片段 ID 開啟"><ChunkJump kb={kb} /></Accordion>
    </div>
  );
}
