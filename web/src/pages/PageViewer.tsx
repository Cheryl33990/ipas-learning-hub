import { Suspense, useEffect, useMemo, useState } from "react";
import { api, unwrap, useLoad, type ChunkView, type DocumentInfo } from "../api/client";
import { buildIndex, matchChunk, type Match, type TextItemLike } from "../lib/pdfMatch";
import { formatRoute } from "../lib/route";
import { segments } from "../lib/segments";
import { ChunkJump, ErrorBox } from "./parts";
import { PdfPane } from "./PdfPane";

const MATCH_LABEL: Record<Match["kind"], string> = {
  exact: "PDF 上完全對位",
  approximate: "PDF 上近似對位（頭尾錨點）",
  none: "無法在 PDF 上對位",
};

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

function ChunkText({ chunks, selected, onSelect }: { chunks: ChunkView[]; selected?: string; onSelect: (id: string) => void }) {
  const segs = useMemo(() => segments(chunks), [chunks]);
  if (segs.length === 0) {
    return (
      <div>
        <p className="notice">片段沒有可用的字元範圍（舊索引或內容無法重建整頁），只列出各段文字，不標亮。</p>
        {chunks.map((c) => (
          <p key={c.id} className="plain-chunk">
            <span className="mono small">{c.id}</span> {c.text}
          </p>
        ))}
      </div>
    );
  }
  return (
    <p className="page-text">
      {segs.map((s) => {
        const inSelected = selected !== undefined && s.chunkIds.includes(selected);
        const classes = [inSelected ? "sel" : "", s.chunkIds.length > 1 ? "overlap" : ""].join(" ").trim();
        return (
          <span
            key={s.start}
            className={classes}
            title={`[${s.start}, ${s.end}) ${s.chunkIds.join("、")}`}
            onClick={() => onSelect(s.chunkIds.find((id) => id !== selected) ?? s.chunkIds[0]!)}
          >
            {s.text}
          </span>
        );
      })}
    </p>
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
  const [items, setItems] = useState<TextItemLike[] | null>(null);
  useEffect(() => setItems(null), [kb, doc, page]);

  const info = docs.state === "ready" ? docs.data.documents.find((d) => d.id === doc) : undefined;
  const chunks = view.state === "ready" ? view.data.chunks : [];
  const selected = chunk && chunks.some((c) => c.id === chunk) ? chunk : chunks[0]?.id;
  const matches = useMemo(() => {
    if (!items) return null;
    const index = buildIndex(items);
    return new Map(chunks.map((c) => [c.id, matchChunk(items, c.text, index)]));
  }, [items, chunks]);

  const select = (id: string) => go(kb, doc, page, id);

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
      {view.state === "ready" && (
        <div className="split">
          <section className="left">
            <h3>
              PDF 第 {view.data.pdf_page} 頁{view.data.page_label && <span className="muted">（頁碼 {view.data.page_label}）</span>}
            </h3>
            {view.data.pdf_url ? (
              <>
                {/* react-pdf 11 以 Suspense 載入；沒有邊界時 React 會停在上一個畫面（整頁看起來卡在「載入中」） */}
                <Suspense fallback={<p className="muted">載入 PDF…</p>}>
                  <PdfPane
                    url={view.data.pdf_url.split("#")[0]!}
                    page={view.data.pdf_page}
                    match={selected && matches ? (matches.get(selected) ?? null) : null}
                    onTextItems={setItems}
                  />
                </Suspense>
                {selected && (
                  <p className={`match ${matches?.get(selected)?.kind ?? "pending"}`}>
                    {selected}：{matches ? MATCH_LABEL[matches.get(selected)?.kind ?? "none"] : "PDF 文字層載入中…"}
                  </p>
                )}
              </>
            ) : (
              <p className="notice">本機沒有與索引雜湊相符的 PDF，無法顯示原頁；右側片段照常列出。請以 cli fetch 下載同一版本。</p>
            )}
          </section>
          <section className="right">
            <h3>解析後的頁面文字與片段</h3>
            {chunks.length === 0 ? (
              <p className="notice">此頁沒有納入索引的文字（例如封面、目錄或空白頁）。</p>
            ) : (
              <>
                <ChunkText chunks={chunks} selected={selected} onSelect={select} />
                <p className="legend small">
                  <span className="sel">選取的片段</span> <span className="overlap">與相鄰片段重疊</span>{" "}
                  字元範圍以頁內位置表示（解析後文字，非 PDF 座標）。
                </p>
                <ol className="chunks">
                  {chunks.map((c) => (
                    <li key={c.id} className={c.id === selected ? "active" : ""} onClick={() => select(c.id)}>
                      <span className="mono">{c.id}</span>
                      <span className="small">
                        {c.range ? ` [${c.range.start}, ${c.range.end})` : " 無範圍"}
                        {c.overlap_prev && ` 重疊 [${c.overlap_prev.start}, ${c.overlap_prev.end})`}
                        {` ${Array.from(c.text).length} 字`}
                      </span>
                      {matches && view.data.pdf_url && (
                        <span className={`badge ${matches.get(c.id)?.kind}`}>{MATCH_LABEL[matches.get(c.id)?.kind ?? "none"]}</span>
                      )}
                    </li>
                  ))}
                </ol>
              </>
            )}
            <ChunkJump kb={kb} />
          </section>
        </div>
      )}
    </>
  );
}
