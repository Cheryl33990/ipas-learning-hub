import { Checks, type Citation, type OpenCitationEvidence } from "./CitationChecks";
import { ChunkInspector } from "./ChunkInspector";
import { CopyableIdentifier } from "../ui";

export function CitationPanel({ kb, citation, onOpenEvidence }: {
  kb?: string;
  citation?: Citation;
  onOpenEvidence?: OpenCitationEvidence;
}) {
  if (!citation) return <p className="muted">點回答中的 [教材N]／[外部N]，這裡會顯示來源、逐句核對結果與 PDF 原頁。</p>;
  const { source, segments } = citation;
  return (
    <div className="citation">
      <h3>
        [{source.marker}] {source.label}
      </h3>
      <p className="small citation-id"><CopyableIdentifier value={source.id} label="片段 ID" /></p>
      <Checks segments={segments} />
      {source.source_type === "external" ? (
        <p>
          外部來源：{source.url ? <a href={source.url} target="_blank" rel="noreferrer noopener">{source.url}</a> : "沒有網址"}
          {source.license && <span className="small muted">（授權 {source.license}，回答是模型改寫，非原文）</span>}
        </p>
      ) : kb ? (
        <ChunkInspector key={source.id} kb={kb} chunkId={source.id}
          onOpenEvidence={onOpenEvidence && ((detail, opener) => onOpenEvidence(kb, detail, citation, opener))} />
      ) : (
        <p className="notice">找不到這個模型對應的知識庫，無法開啟片段。</p>
      )}
    </div>
  );
}
