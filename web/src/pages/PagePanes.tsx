import { Suspense, useEffect, useMemo, useState } from "react";
import type { ChunkView, PageView } from "../api/client";
import { buildIndex, matchChunk, type Match, type TextItemLike } from "../lib/pdfMatch";
import { segments } from "../lib/segments";
import { PdfPane } from "./PdfPane";

export const MATCH_LABEL: Record<Match["kind"], string> = {
  exact: "PDF 上完全對位",
  approximate: "PDF 上近似對位（頭尾錨點）",
  none: "無法在 PDF 上對位",
};

export function ChunkText({
  chunks,
  selected,
  onSelect,
}: {
  chunks: ChunkView[];
  selected?: string;
  onSelect?: (id: string) => void;
}) {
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
}: {
  page: PageView;
  selected?: string;
  onSelect?: (id: string) => void;
  layout?: "split" | "stack";
}) {
  const [items, setItems] = useState<TextItemLike[] | null>(null);
  useEffect(() => setItems(null), [page.doc, page.pdf_page, page.index_id]);
  const chunks = page.chunks;
  const matches = useMemo(() => {
    if (!items) return null;
    const index = buildIndex(items);
    return new Map(chunks.map((c) => [c.id, matchChunk(items, c.text, index)]));
  }, [items, chunks]);
  const current = selected && matches ? (matches.get(selected) ?? null) : null;

  return (
    <div className={layout}>
      <section className="left">
        <h3>
          PDF 第 {page.pdf_page} 頁{page.page_label && <span className="muted">（頁碼 {page.page_label}）</span>}
        </h3>
        {page.pdf_url ? (
          <>
            {/* react-pdf 11 以 Suspense 載入；沒有邊界時 React 會停在上一個畫面（整頁看起來卡在「載入中」） */}
            <Suspense fallback={<p className="muted">載入 PDF…</p>}>
              <PdfPane url={page.pdf_url.split("#")[0]!} page={page.pdf_page} match={current} onTextItems={setItems} />
            </Suspense>
            {selected && (
              <p className={`match ${current?.kind ?? "pending"}`}>
                {selected}：{matches ? MATCH_LABEL[current?.kind ?? "none"] : "PDF 文字層載入中…"}
              </p>
            )}
          </>
        ) : (
          <p className="notice">本機沒有與索引雜湊相符的 PDF，無法顯示原頁；片段照常列出。請以 cli fetch 下載同一版本。</p>
        )}
      </section>
      <section className="right">
        <h3>解析後的頁面文字與片段</h3>
        {chunks.length === 0 ? (
          <p className="notice">此頁沒有納入索引的文字（例如封面、目錄或空白頁）。</p>
        ) : (
          <>
            <ChunkText chunks={chunks} selected={selected} onSelect={onSelect} />
            <p className="legend small">
              <span className="sel">選取的片段</span> <span className="overlap">與相鄰片段重疊</span>{" "}
              字元範圍以頁內位置表示（解析後文字，非 PDF 座標）。
            </p>
            <ol className="chunks">
              {chunks.map((c) => (
                <li key={c.id} className={c.id === selected ? "active" : ""} onClick={onSelect && (() => onSelect(c.id))}>
                  <span className="mono">{c.id}</span>
                  <span className="small">
                    {c.range ? ` [${c.range.start}, ${c.range.end})` : " 無範圍"}
                    {c.overlap_prev && ` 重疊 [${c.overlap_prev.start}, ${c.overlap_prev.end})`}
                    {` ${Array.from(c.text).length} 字`}
                  </span>
                  {matches && page.pdf_url && (
                    <span className={`badge ${matches.get(c.id)?.kind}`}>{MATCH_LABEL[matches.get(c.id)?.kind ?? "none"]}</span>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </div>
  );
}
