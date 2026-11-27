import { useMemo, useState } from "react";
import { api, unwrap, useLoad, type ApiFailure } from "../api/client";
import { formatRoute } from "../lib/route";
import { Accordion, Alert, Button } from "../ui";

/** HTTP 狀態對應的白話標題；後端訊息（通常已是中文且具體）放在內文，狀態碼放進技術細節（審查 G09）。 */
export function errorTitle(status: number | undefined): string {
  if (!status) return "無法連線到服務";
  if (status === 404) return "找不到資料";
  if (status >= 500) return "服務發生錯誤";
  return "要求無法處理";
}

export function ErrorBox({ error, children }: { error: ApiFailure; children?: React.ReactNode }) {
  return (
    <Alert tone="danger" role="alert" title={errorTitle(error.status)} actions={children}>
      <p>{error.message}</p>
      <Accordion plain summary="技術細節">
        <p className="mono">{error.status ? `HTTP ${error.status}` : "沒有收到 HTTP 回應（服務未啟動或連線中斷）"}</p>
      </Accordion>
    </Alert>
  );
}

/** 輸入片段 ID 跳到它所在的頁。 */
export function ChunkJump({ kb, label = "片段 ID" }: { kb: string; label?: string }) {
  const [value, setValue] = useState("");
  return (
    <form
      className="jump"
      onSubmit={(event) => {
        event.preventDefault();
        const chunk = value.trim();
        if (chunk) window.location.hash = formatRoute({ name: "chunk", kb, chunk });
      }}
    >
      <label className="ui-field">
        <span className="ui-field__label">{label}</span>
        <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="例如 intermediate2:6-34:1" />
      </label>
      <Button type="submit">跳到片段</Button>
    </form>
  );
}

/** 知識庫內文件代碼 → 文件名稱（來自 /api/kb/{kb}/docs）。載入前或失敗時回傳空表，畫面改顯示代碼。 */
export function useDocNames(kb?: string): Map<string, string> {
  const docs = useLoad(
    () => (kb ? unwrap(api.GET("/api/kb/{kb}/docs", { params: { path: { kb } } })) : Promise.resolve(null)),
    [kb],
  );
  return useMemo(() => new Map(docs.state === "ready" && docs.data ? docs.data.documents.map((d) => [d.id, d.name]) : []), [docs]);
}

/** 片段的人類可辨識資訊：文件名稱與頁碼、內容預覽；片段 ID 是次要資訊，可複製（審查 S06、C09）。 */
export function ChunkSummary({ doc, docName, pageLabel, text, chunkId, lines = 2 }: {
  doc: string; docName?: string; pageLabel: string; text: string; chunkId?: string; lines?: number;
}) {
  return <span className="chunk-summary">
    <span className="chunk-summary-source">{docName ?? doc} · 頁碼 {pageLabel || "未記錄"}</span>
    <span className="chunk-summary-text" style={{ "--lines": lines } as React.CSSProperties}>{text}</span>
    {chunkId && <span className="chunk-summary-id mono">{chunkId}</span>}
  </span>;
}
