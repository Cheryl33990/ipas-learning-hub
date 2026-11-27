import { CONFLICT_NOTE, reviewSegment, type Segment, type Source } from "../lib/chat";
import { Badge, CopyableIdentifier } from "../ui";
import type { ChunkDetail } from "../api/client";

const VERDICT: Record<string, string> = {
  supported: "直接支持",
  partial: "只支持一部分",
  unsupported: "沒有直接寫出此句",
  unverified: "未完成核對",
};

export interface Citation {
  source: Source;
  /** 引用這個來源的句子（可能不只一句） */
  segments: Segment[];
}

export type OpenCitationEvidence = (kb: string, detail: ChunkDetail, citation: Citation, opener: HTMLAnchorElement) => void;

export function EvidenceCitation({ citation, selected }: { citation: Citation; selected?: string }) {
  const hasCitationCheck = citation.segments.some(segment => segment.check);
  return <section className="document-section evidence-citation" aria-label="引用判定">
    <div>
      <h2>原引用</h2>
      <p>[{citation.source.marker}] {citation.source.label}</p>
      <p className="small"><CopyableIdentifier value={citation.source.id} label="片段 ID" /></p>
      {hasCitationCheck ? <Checks segments={citation.segments} /> : <p>未核對</p>}
      {citation.segments.some(segment => segment.citations.length > 1) &&
        <p className="small muted">核對以原回答句為單位，可能涵蓋同一句的其他引用。</p>}
    </div>
    <div aria-live="polite">
      <h2>目前檢視片段</h2>
      <p>{selected ? <CopyableIdentifier value={selected} label="片段 ID" /> : "此頁沒有片段"}</p>
      {selected && <p>{selected === citation.source.id && hasCitationCheck ? "判定見原引用" : "未核對"}</p>}
    </div>
  </section>;
}

export function Checks({ segments }: { segments: Segment[] }) {
  return (
    <div className="checks">
      {segments.map((s, i) => (
        <div key={i} className="check">
          <p className="cited-sentence">
            「{s.text}」 <span className="muted small">{s.markers.map((m) => `[${m}]`).join("")}</span>
          </p>
          {s.check ? (
            <ul className="small">
              <li>
                字詞核對：{s.check.flagged ? <span className="warn">⚠ {s.check.reasons.join("；")}</span> : "沒有標記"}
                {!s.check.flagged && s.check.overlap !== null && `（中文字詞重疊 ${s.check.overlap}）`}
              </li>
              <li>
                模型核對：
                {s.check.support ? (
                  <span className={s.check.support.verdict === "supported" ? "" : "warn"}>
                    {VERDICT[s.check.support.verdict] ?? s.check.support.verdict}
                    {s.check.support.note && `（${s.check.support.note}）`}
                  </span>
                ) : (
                  "未執行"
                )}
              </li>
            </ul>
          ) : (
            <p className="small muted">此引用句未核對。</p>
          )}
          {reviewSegment(s) === "conflict" && (
            <p className="check-conflict"><Badge tone="warning" icon="conflict">{CONFLICT_NOTE}</Badge></p>
          )}
          {(s.warnings ?? []).map((w) => (
            <p key={w} className="small warn">
              ⚠ {w}
            </p>
          ))}
        </div>
      ))}
      <p className="small muted">字詞核對與模型核對都不是事實查核；模型核對由同一個本機模型判定，也可能有誤。</p>
    </div>
  );
}
