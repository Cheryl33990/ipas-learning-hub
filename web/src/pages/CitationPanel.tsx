import { api, unwrap, useLoad } from "../api/client";
import type { Segment, Source } from "../lib/chat";
import { formatRoute } from "../lib/route";
import { PagePanes } from "./PagePanes";
import { ErrorBox } from "./parts";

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

function Checks({ segments, marker }: { segments: Segment[]; marker: string }) {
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
            <p className="small muted">此句沒有引用 {marker}。</p>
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

function TextbookSource({ kb, source }: { kb: string; source: Source }) {
  const detail = useLoad(
    () => unwrap(api.GET("/api/kb/{kb}/chunks/{chunk_id}", { params: { path: { kb, chunk_id: source.id } } })),
    [kb, source.id],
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
        <PagePanes page={page} selected={chunk.id} layout="stack" />
      ) : (
        <p className="notice">此索引沒有記錄片段的 PDF 頁；片段文字：{chunk.text}</p>
      )}
    </>
  );
}

export function CitationPanel({ kb, citation }: { kb?: string; citation?: Citation }) {
  if (!citation) return <p className="muted">點回答中的 [教材N]／[外部N] 查看來源、核對結果與 PDF 原頁。</p>;
  const { source, segments } = citation;
  return (
    <div className="citation">
      <h3>
        [{source.marker}] {source.label}
      </h3>
      <p className="mono small">{source.id}</p>
      <Checks segments={segments} marker={source.marker} />
      {source.source_type === "external" ? (
        <p>
          外部來源：{source.url ? <a href={source.url} target="_blank" rel="noreferrer noopener">{source.url}</a> : "沒有網址"}
          {source.license && <span className="small muted">（授權 {source.license}，回答是模型改寫，非原文）</span>}
        </p>
      ) : kb ? (
        <TextbookSource kb={kb} source={source} />
      ) : (
        <p className="notice">找不到這個模型對應的知識庫，無法開啟片段。</p>
      )}
    </div>
  );
}
