import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { ChunkView, PageView } from "../api/client";
import { buildIndex, matchChunk, type Match, type TextItemLike } from "../lib/pdfMatch";
import { segments } from "../lib/segments";
import { PdfPane } from "./PdfPane";
import { EvidenceCitation, type Citation } from "./CitationChecks";

export const MATCH_LABEL: Record<Match["kind"], string> = {
  exact: "PDF 上完全對位",
  approximate: "PDF 上近似對位（頭尾錨點）",
  none: "無法在 PDF 上對位",
};

export function ChunkText({
  chunks,
  selected,
  onSelect,
  onTarget,
}: {
  chunks: ChunkView[];
  selected?: string;
  onSelect?: (id: string) => void;
  onTarget?: (element: HTMLElement | null) => void;
}) {
  const segs = useMemo(() => segments(chunks), [chunks]);
  const first = segs.find(segment => selected !== undefined && segment.chunkIds.includes(selected));
  if (segs.length === 0) {
    return (
      <div>
        <p className="notice">片段沒有可用的字元範圍（舊索引或內容無法重建整頁），只列出各段文字，不標亮。</p>
        {chunks.map((c) => (
          <p key={c.id} className={c.id === selected ? "plain-chunk selected-chunk" : "plain-chunk"}
            ref={c.id === selected ? onTarget : undefined} tabIndex={c.id === selected ? -1 : undefined}>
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
            ref={s === first ? onTarget : undefined}
            tabIndex={s === first ? -1 : undefined}
            className={classes}
            title={`[${s.start}, ${s.end}) ${s.chunkIds.join("、")}`}
            onClick={onSelect && (() => onSelect(s.chunkIds.find((id) => id !== selected) ?? s.chunkIds[0]!))}
          >
            {s.text}
          </span>
        );
      })}
    </p>
  );
}

/** 一頁的 PDF（盡量標亮）與解析後文字（精確標亮）。layout：split 左右並排，stack 上下排列。 */
export function PagePanes({
  page,
  selected,
  onSelect,
  layout = "split",
  citation,
}: {
  page: PageView;
  selected?: string;
  onSelect?: (id: string) => void;
  layout?: "split" | "stack";
  citation?: Citation;
}) {
  const [items, setItems] = useState<TextItemLike[] | null>(null);
  const [pdfUnavailable, setPdfUnavailable] = useState(false);
  const parsedHeading = useRef<HTMLHeadingElement>(null);
  const selectedText = useRef<HTMLElement | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 既有寫法：來源改變時重設本地狀態；改成 key 重掛載另案評估
    setItems(null);
    setPdfUnavailable(false);
  }, [page.doc, page.pdf_page, page.index_id]);
  const chunks = page.chunks;
  const matches = useMemo(() => {
    if (!items) return null;
    const index = buildIndex(items);
    return new Map(chunks.map((c) => [c.id, matchChunk(items, c.text, index)]));
  }, [items, chunks]);
  const current = selected && matches ? (matches.get(selected) ?? null) : null;

  return (
    <>
      {citation && <EvidenceCitation citation={citation} selected={selected} />}
      <div className={`${layout} evidence-panes`}>
        <section className="left">
          <h3>
            PDF 原頁
          </h3>
          <p className="muted evidence-page-label">PDF 實體頁序：第 {page.pdf_page} 頁 · 文件頁標：{page.page_label ?? "未記錄"}</p>
          {selected && <button type="button" className="evidence-jump-text"
            onClick={() => {
              const target = selectedText.current ?? parsedHeading.current;
              target?.focus({ preventScroll: true });
              target?.scrollIntoView({ block: "start" });
            }}>
            跳到所選片段的解析文字 ↓
          </button>}
          {page.pdf_url ? (
            <>
              {selected && (
                <p className={`match ${current?.kind ?? "pending"}`} role="status">
                  <strong>{pdfUnavailable ? "無法讀取 PDF 文字層" :
                    matches ? MATCH_LABEL[current?.kind ?? "none"] : "PDF 文字層載入中…"}</strong>{" "}
                  <code>{selected}</code>
                </p>
              )}
              {/* react-pdf 11 以 Suspense 載入；邊界保留工作區其他內容。 */}
              <Suspense fallback={<p className="muted">載入 PDF…</p>}>
                <PdfPane url={page.pdf_url.split("#")[0]!} page={page.pdf_page} match={current} onTextItems={setItems}
                  onUnavailable={() => {
                    setItems(null);
                    setPdfUnavailable(true);
                  }} />
              </Suspense>
            </>
          ) : (
            <div className="notice">
              <p><strong>找不到這份教材的 PDF 檔。</strong>右側仍可查看已索引的頁面文字與片段。</p>
              <details className="small"><summary>為什麼？</summary>本機沒有與索引記錄的 SHA-256 相符的 PDF；檔案不存在或版本不同時都不會顯示，以免標亮到錯誤的頁面。</details>
            </div>
          )}
        </section>
        <section className="right">
          <h3 ref={parsedHeading} tabIndex={-1}>解析後的頁面文字與片段</h3>
          {chunks.length === 0 ? (
            <p className="notice">此頁沒有納入索引的文字（例如封面、目錄或空白頁）。</p>
          ) : (
            <>
              <ChunkText chunks={chunks} selected={selected} onSelect={onSelect}
                onTarget={element => { selectedText.current = element; }} />
              <p className="legend small">
                <span className="sel">選取的片段</span> <span className="overlap">重疊</span>{" "}
                <span className="selected-overlap">選取且重疊</span>{" "}
                字元範圍以頁內位置表示（解析後文字，非 PDF 座標）。
              </p>
              <ol className="chunks">
                {chunks.map((c) => {
                  const description = <>
                    <span className="chunk-option-text">{c.text}</span>
                    <span className="mono small">{c.id}</span>{" "}
                    <span className="small muted">
                      {c.range ? ` [${c.range.start}, ${c.range.end})` : " 無範圍"}
                      {c.overlap_prev && ` 重疊 [${c.overlap_prev.start}, ${c.overlap_prev.end})`}
                      {` ${Array.from(c.text).length} 字`}
                    </span>
                    {matches && page.pdf_url && (
                      <span className={`badge ${matches.get(c.id)?.kind}`}>{MATCH_LABEL[matches.get(c.id)?.kind ?? "none"]}</span>
                    )}
                  </>;
                  return <li key={c.id} className={c.id === selected ? "active" : ""}>
                    {onSelect ? <button type="button" className="chunk-option" aria-pressed={c.id === selected} onClick={() => onSelect(c.id)}>{description}</button> : description}
                  </li>
                })}
              </ol>
            </>
          )}
        </section>
      </div>
    </>
  );
}
