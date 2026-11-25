import { useEffect, useState } from "react";
import { api, unwrap, useLoad } from "../api/client";
import { align, BRANCHES, overlap, type AlignedRow, type Branch } from "../lib/align";
import { formatRoute } from "../lib/route";
import { ChunkInspector } from "./ChunkInspector";
import { ErrorBox } from "./parts";

const TITLE: Record<Branch, string> = { bm25: "BM25", vector: "向量", fused: "RRF 融合" };
const SCORE: Record<Branch, string> = {
  bm25: "BM25 分數",
  vector: "餘弦相似度",
  fused: "RRF 分數 Σ1/(60+名次)",
};

function score(x: number | null): string {
  if (x === null) return "—";
  return Math.abs(x) >= 1 ? x.toFixed(2) : x.toFixed(4);
}

/** 其他欄的標籤：BM25／向量顯示該分支在 RRF 候選池中的名次，RRF 顯示是否在融合前 k 名。 */
function otherTag(r: AlignedRow, b: Branch, k: number, pool: number): { text: string; absent: boolean } {
  if (b === "fused") return r.ranks.fused === null ? { text: `${TITLE.fused} >${k}`, absent: true } : { text: `${TITLE.fused} #${r.ranks.fused}`, absent: false };
  const rank = b === "bm25" ? r.bm25_rank : r.vector_rank;
  return rank === null ? { text: `${TITLE[b]} 前 ${pool} 名外`, absent: true } : { text: `${TITLE[b]} #${rank}`, absent: false };
}

function Column({
  branch,
  rows,
  k,
  pool,
  vectorAvailable,
  hovered,
  selected,
  onHover,
  onSelect,
}: {
  branch: Branch;
  rows: AlignedRow[] | null;
  k: number;
  pool: number;
  vectorAvailable: boolean;
  hovered?: string;
  selected?: string;
  onHover: (id?: string) => void;
  onSelect: (id: string) => void;
}) {
  return (
    <section className="branch">
      <h3>
        {TITLE[branch]} <span className="muted small">{SCORE[branch]}</span>
      </h3>
      {rows === null ? (
        <p className="notice small">此索引或服務沒有載入向量，只能比較 BM25。</p>
      ) : rows.length === 0 ? (
        <p className="muted small">沒有任何片段（BM25 只列分數大於 0 的片段）。</p>
      ) : (
        <ol className="ranked">
          {rows.map((r) => {
            const others = BRANCHES.filter((b) => b !== branch && (vectorAvailable || b === "bm25"));
            const classes = [r.chunk_id === hovered ? "hover" : "", r.chunk_id === selected ? "sel" : "", r.onlyIn ? "only" : ""];
            return (
              <li
                key={r.chunk_id}
                className={classes.join(" ").trim()}
                onMouseEnter={() => onHover(r.chunk_id)}
                onMouseLeave={() => onHover(undefined)}
              >
                <span className="rank">#{r.rank}</span>
                <button type="button" className="mono ranked-select" aria-pressed={r.chunk_id === selected}
                  onFocus={() => onHover(r.chunk_id)} onBlur={() => onHover(undefined)}
                  onClick={() => onSelect(r.chunk_id)}>{r.chunk_id}</button>
                <span className="small muted"> 頁碼 {r.page_label}</span>
                <span className="small score">{score(r.score)}</span>
                <span className="tags small">
                  {others.map((b) => {
                    const tag = otherTag(r, b, k, pool);
                    return <span key={b} className={`tag ${tag.absent ? "absent" : ""}`}>{tag.text}</span>;
                  })}
                  {r.onlyIn && (
                    <span className="tag only" title={`只有 ${TITLE[r.onlyIn]} 的前 ${pool} 名含此片段，RRF 分數只來自這個分支`}>
                      僅 {TITLE[r.onlyIn]}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function go(kb: string, q: string, k: number) {
  window.location.hash = formatRoute({ name: "search", kb, q, k });
}

export function SearchPage({ kb, q, k }: { kb: string; q?: string; k: number }) {
  const kbs = useLoad(() => unwrap(api.GET("/api/kb")), []);
  const [query, setQuery] = useState(q ?? "");
  const [kValue, setK] = useState(String(k));
  const [hovered, setHovered] = useState<string>();
  const [selected, setSelected] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setQuery(q ?? "");
    setK(String(k));
    setSelected(undefined);
    setHovered(undefined);
  }, [kb, q, k]);

  const result = useLoad(
    () =>
      q
        ? unwrap(api.POST("/api/kb/{kb}/search", { params: { path: { kb } }, body: { query: q, k } }))
        : Promise.resolve(null),
    [kb, q, k, attempt],
  );
  const info = kbs.state === "ready" ? kbs.data.knowledge_bases.find((x) => x.kb === kb) : undefined;
  const aligned = result.state === "ready" && result.data ? align(result.data) : null;
  const shared = result.state === "ready" && result.data ? overlap(result.data) : null;

  return (
    <div className="document-workspace search-workspace">
      <header className="document-page-heading"><h1>檢索除錯</h1><p>比較即時檢索排名並查閱片段證據。</p></header>
      <p className="muted small">
        同一個問題在 BM25、向量與 RRF 融合下各自撈到哪些片段。RRF 由兩個分支各取前 20 名融合，所以融合欄可能出現兩欄前 {k}{" "}
        名以外的片段。每列標示該片段在 BM25／向量前 20 名中的名次（RRF 只計這些名次）；「僅 BM25」「僅 向量」表示另一分支的前 20 名沒有它。
        {info && ` serve 回答時使用：${info.method}；索引 ${info.index_id.slice(0, 12)}…`}
      </p>
      <form
        className="search-form document-section"
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(kValue);
          if (!query.trim() || !Number.isInteger(n) || n < 1 || n > 20) return;
          setSelected(undefined);
          if (q === query.trim() && n === k) setAttempt((value) => value + 1);
          else go(kb, query.trim(), n);
        }}
      >
        <select aria-label="知識庫" value={kb} onChange={(e) => go(e.target.value, query.trim(), k)}>
          {kbs.state === "ready" &&
            kbs.data.knowledge_bases.map((x) => (
              <option key={x.kb} value={x.kb}>
                {x.kb}
              </option>
            ))}
          {kbs.state !== "ready" && <option value={kb}>{kb}</option>}
        </select>
        <input aria-label="檢索問題" className="query" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="輸入問題" />
        <label>
          k <input className="page-input" type="number" required min={1} max={20} value={kValue} onChange={(e) => setK(e.target.value)} />
        </label>
        <button className="document-primary" type="submit" disabled={!query.trim()}>
          檢索
        </button>
      </form>
      {result.state === "loading" && q && <p className="muted" role="status">檢索中…</p>}
      {result.state === "error" && <ErrorBox error={result.error}><button type="button" onClick={() => setAttempt((value) => value + 1)}>重試檢索</button></ErrorBox>}
      {aligned && (
        <>
          <p className="small">
            {shared !== null
              ? `BM25 與向量的前 ${k} 名有 ${shared} 個片段重疊。`
              : "沒有向量分支。"}{" "}
            移到或聚焦任一片段會標亮各欄的相同片段。選取片段後可在下方查閱證據。
          </p>
          <div className="branches">
            {BRANCHES.map((b) => (
              <Column
                key={b}
                branch={b}
                rows={aligned[b]}
                k={k}
                pool={result.state === "ready" && result.data ? result.data.rrf_pool : 20}
                vectorAvailable={result.state === "ready" && !!result.data?.vector_available}
                hovered={hovered}
                selected={selected}
                onHover={setHovered}
                onSelect={setSelected}
              />
            ))}
          </div>
          {selected && (
            <section className="inspector">
              <h2 className="mono">{selected}</h2>
              <ChunkInspector kb={kb} chunkId={selected} layout="split" />
            </section>
          )}
        </>
      )}
    </div>
  );
}
