import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/TextLayer.css";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { Match, TextItemLike } from "../lib/pdfMatch";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

// 只提供 CMap（見 vite.config.ts）；不設定 standardFontDataUrl／wasmUrl
const OPTIONS = { cMapUrl: "/pdfjs/cmaps/", cMapPacked: true };

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

interface Props {
  url: string;
  page: number;
  /** 目前選取片段在 PDF 上的比對結果；null 表示文字層還沒載入 */
  match: Match | null;
  onTextItems: (items: TextItemLike[]) => void;
  onUnavailable: () => void;
}

/** 左側 PDF：顯示該頁，並在文字層上標出選取片段的比對結果（只是盡量標，見 lib/pdfMatch.ts）。 */
export function PdfPane({ url, page, match, onTextItems, onUnavailable }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.width) setWidth(Math.floor(entry.contentRect.width));
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- 既有寫法：來源改變時重設本地狀態；改成 key 重掛載另案評估
  useEffect(() => setError(null), [url, page]);

  const handleError = (error: Error) => {
    setError(error.message);
    onUnavailable();
  };

  const spans = useMemo(() => (match && match.kind !== "none" ? match.spans : []), [match]);
  const kind = match?.kind ?? "none";
  const render = useCallback(
    ({ str, itemIndex }: { str: string; itemIndex: number }) => {
      const mine = spans.filter((s) => s.item === itemIndex).sort((a, b) => a.start - b.start);
      if (mine.length === 0) return escapeHtml(str);
      let html = "";
      let at = 0;
      for (const s of mine) {
        html += escapeHtml(str.slice(at, s.start));
        html += `<mark class="pdf-hit ${kind}">${escapeHtml(str.slice(s.start, s.end))}</mark>`;
        at = s.end;
      }
      return html + escapeHtml(str.slice(at));
    },
    [spans, kind],
  );

  return (
    <div className="pdf" ref={box}>
      {error ? (
        <p className="error">PDF 無法顯示：{error}</p>
      ) : (
        <Document
          file={url}
          options={OPTIONS}
          loading={<p className="muted">載入 PDF…</p>}
          onLoadError={handleError}
        >
          <Page
            pageNumber={page}
            width={width}
            renderAnnotationLayer={false}
            customTextRenderer={render}
            loading={<p className="muted">繪製第 {page} 頁…</p>}
            onLoadError={handleError}
            onRenderError={handleError}
            onGetTextError={onUnavailable}
            onGetTextSuccess={(content) =>
              // itemIndex 對應 items 的完整序號（含沒有文字的標記項目），所以保留位置
              onTextItems(content.items.map((item) => ({ str: "str" in item ? item.str : "" })))
            }
          />
        </Document>
      )}
    </div>
  );
}
