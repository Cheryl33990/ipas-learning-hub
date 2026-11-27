import { useLayoutEffect, useRef, useState } from "react";
import { api, unwrap, useLoad, type DocumentInfo, type KnowledgeBaseSummary } from "../api/client";
import { formatRoute } from "../lib/route";
import { ChunkJump, ErrorBox } from "./parts";
import { Accordion, Alert, buttonClass, CopyableIdentifier, PageHeader, SectionHeader, Skeleton } from "../ui";

interface Props {
  kb: string;
  doc: string;
  selectedPage?: number;
  restoreFocus: boolean;
  summary?: KnowledgeBaseSummary;
}

function PageLabel({ kb, doc, page }: { kb: string; doc: string; page: number }) {
  const view = useLoad(() => unwrap(api.GET("/api/kb/{kb}/docs/{doc}/pages/{page}", {
    params: { path: { kb, doc, page } },
  })), [kb, doc, page]);
  return <p className="muted" role="status">文件頁標：{view.state === "ready"
    ? view.data.page_label ?? "此頁未記錄頁標"
    : view.state === "loading" ? "查詢中…" : "目前無法查詢"}</p>;
}

function OpenPage({ kb, info, selectedPage, restoreFocus }: {
  kb: string;
  info: DocumentInfo;
  selectedPage?: number;
  restoreFocus: boolean;
}) {
  const start = info.first_pdf_page;
  const end = info.last_pdf_page;
  const [value, setValue] = useState(String(selectedPage ?? start ?? ""));
  const button = useRef<HTMLButtonElement>(null);
  const hasRange = start !== null && end !== null;
  const page = Number(value);
  let reason = "";
  if (!hasRange) reason = "此索引沒有實體頁序。可在下方輸入片段 ID 查看文字。";
  else if (!/^\d+$/.test(value.trim()) || !Number.isSafeInteger(page)) reason = "請輸入有效的整數頁碼。";
  else if (page < start || page > end) reason = `請輸入第 ${start} 至第 ${end} 頁。`;

  useLayoutEffect(() => {
    if (restoreFocus) button.current?.focus();
  }, [restoreFocus]);

  return <section className="document-section" aria-labelledby="open-page-heading">
    <SectionHeader id="open-page-heading" title="開啟頁面證據" />
    <p className="muted" id="document-page-range">{hasRange
      ? `可選 PDF 實體頁序：第 ${start} 至第 ${end} 頁（含中間可能未索引的頁面）。`
      : "可選 PDF 實體頁序：未記錄。"}</p>
    <form className="document-page-form" noValidate onSubmit={event => {
      event.preventDefault();
      if (reason) return;
      const saved = formatRoute({ name: "document", kb, doc: info.id, selectedPage: page });
      window.history.replaceState(window.history.state, "", saved);
      window.location.hash = formatRoute({ name: "page", kb, doc: info.id, page, returnPage: page });
    }}>
      <label className="ui-field"><span className="ui-field__label">PDF 實體頁序</span>
        <input value={value} inputMode="numeric" disabled={!hasRange}
          aria-invalid={hasRange && !!reason}
          aria-describedby={reason ? "document-page-range document-page-error" : "document-page-range"}
          onChange={event => setValue(event.currentTarget.value)} />
      </label>
      <button type="submit" className={buttonClass("primary")} ref={button} aria-disabled={!!reason}>
        {info.pdf_url ? "開啟證據工作區" : "查看頁面片段"}
      </button>
    </form>
    {reason ? <p className="warn" id="document-page-error" role="status">{reason}</p>
      : <PageLabel key={page} kb={kb} doc={info.id} page={page} />}
    {!info.pdf_url && <Alert tone="warning">找不到這份文件的 PDF 檔，暫時無法顯示原頁；已索引的頁面文字與片段仍可查閱。</Alert>}
  </section>;
}

export function DocumentDetail({ kb, doc, selectedPage, restoreFocus, summary }: Props) {
  const docs = useLoad(() => unwrap(api.GET("/api/kb/{kb}/docs", { params: { path: { kb } } })), [kb]);
  const info = docs.state === "ready" ? docs.data.documents.find(item => item.id === doc) : undefined;
  return <div className="document-workspace">
    <a className="ui-back" href={formatRoute({ name: "overview" })}>← 返回文件管理</a>
    <PageHeader eyebrow={`知識庫 / ${kb}`} title={info?.name ?? "文件詳細"}
      description={<>文件代碼 <code>{doc}</code>{info && <> · 版本 {info.version}</>}</>} />
    {docs.state === "loading" && <Skeleton label="載入文件詳細…" />}
    {docs.state === "error" && <ErrorBox error={docs.error} />}
    {docs.state === "ready" && !info && <p className="notice" role="status">此知識庫找不到這份文件。</p>}
    {info && <>
      <OpenPage kb={kb} info={info} selectedPage={selectedPage} restoreFocus={restoreFocus} />
      <section className="document-section">
        <SectionHeader title="版本與索引" />
        <dl className="document-facts">
          <div><dt>文件版本</dt><dd>{info.version}</dd></div>
          <div><dt>已索引文字頁數</dt><dd>{info.pages ?? "未記錄"}</dd></div>
          <div><dt>片段數</dt><dd>{info.chunks}</dd></div>
          <div><dt>解析器</dt><dd>{info.parser}</dd></div>
          <div><dt>切塊大小／步長</dt><dd>{summary?.chunk_size ?? "未記錄"} / {summary?.chunk_stride ?? "未記錄"}</dd></div>
          <div><dt>Embedding</dt><dd>{info.embedding_model ?? "未記錄"}{info.embedding_revision && <> · <CopyableIdentifier value={info.embedding_revision} label="embedding revision" /></>}</dd></div>
          <div className="full"><dt>索引 ID</dt><dd><CopyableIdentifier full value={info.index_id} label="索引 ID" /></dd></div>
          <div className="full"><dt>SHA-256</dt><dd><CopyableIdentifier full value={info.sha256} label="文件 SHA-256" /></dd></div>
          <div className="full"><dt>勘誤摘要</dt><dd>{info.errata
            ? `${info.errata === "applied" ? "已套用" : info.errata === "not_applied" ? "未套用" : info.errata} · ${info.errata_applied} / ${info.errata_count} 筆套用到至少一頁`
            : "此索引未記錄勘誤資訊"}</dd></div>
        </dl>
      </section>
      <Accordion summary="依片段 ID 開啟"><ChunkJump kb={kb} /></Accordion>
    </>}
  </div>;
}
