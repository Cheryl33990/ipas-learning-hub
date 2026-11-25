import { api, unwrap, useLoad } from "../api/client";
import { formatRoute } from "../lib/route";
import { PagePanes } from "./PagePanes";
import { ErrorBox } from "./parts";

/** 載入單一片段所在的頁，顯示 PDF 與片段標亮（引用面板與檢索除錯頁共用）。 */
export function ChunkInspector({
  kb,
  chunkId,
  layout = "stack",
}: {
  kb: string;
  chunkId: string;
  layout?: "split" | "stack";
}) {
  const detail = useLoad(
    () => unwrap(api.GET("/api/kb/{kb}/chunks/{chunk_id}", { params: { path: { kb, chunk_id: chunkId } } })),
    [kb, chunkId],
  );
  if (detail.state === "loading") return <p className="muted">載入片段…</p>;
  if (detail.state === "error") return <ErrorBox error={detail.error} />;
  const { chunk, page } = detail.data;
  return (
    <>
      <p className="small">
        <a href={formatRoute({ name: "chunk", kb, chunk: chunk.id })}>在頁面檢視開啟</a>
        {chunk.range && (
          <span className="muted">
            {" "}
            頁內字元 [{chunk.range.start}, {chunk.range.end})
          </span>
        )}
      </p>
      {page ? (
        <PagePanes page={page} selected={chunk.id} layout={layout} />
      ) : (
        <p className="notice">此索引沒有記錄片段的 PDF 頁；片段文字：{chunk.text}</p>
      )}
    </>
  );
}
