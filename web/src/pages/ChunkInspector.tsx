import { api, unwrap, useLoad, type ChunkDetail } from "../api/client";
import { formatRoute } from "../lib/route";
import { PagePanes } from "./PagePanes";
import { ErrorBox } from "./parts";
import { Skeleton } from "../ui";

/** 載入單一片段所在的頁，顯示 PDF 與片段標亮（引用面板與檢索除錯頁共用）。 */
export function ChunkInspector({
  kb,
  chunkId,
  layout = "stack",
  onOpenEvidence,
}: {
  kb: string;
  chunkId: string;
  layout?: "split" | "stack";
  onOpenEvidence?: (detail: ChunkDetail, opener: HTMLAnchorElement) => void;
}) {
  const detail = useLoad(
    () => unwrap(api.GET("/api/kb/{kb}/chunks/{chunk_id}", { params: { path: { kb, chunk_id: chunkId } } })),
    [kb, chunkId],
  );
  if (detail.state === "loading") return <Skeleton label="載入片段…" />;
  if (detail.state === "error") return <ErrorBox error={detail.error} />;
  const { chunk, page } = detail.data;
  return (
    <>
      <p className="small">
        <a href={formatRoute({ name: "chunk", kb, chunk: chunk.id })} onClick={event => {
          if (!onOpenEvidence || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onOpenEvidence(detail.data, event.currentTarget);
        }}>在證據工作區開啟</a>
        {chunk.range && (
          <span className="muted" title="解析後頁面文字中的字元位置（不是 PDF 座標）">
            {" · "}
            頁內字元 [{chunk.range.start}, {chunk.range.end})
          </span>
        )}
      </p>
      {page ? (
        <PagePanes page={page} selected={chunk.id} layout={layout} />
      ) : (
        <>
          <p className="notice">此索引沒有記錄 PDF 實體頁序。仍可查看片段文字。</p>
          <p className="plain-chunk">{chunk.text}</p>
        </>
      )}
    </>
  );
}
