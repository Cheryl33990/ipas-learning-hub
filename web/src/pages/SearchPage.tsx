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

function Column({
  branch,
  rows,
  k,
  hovered,
  selected,
  onHover,
  onSelect,
}: {
  branch: Branch;
  rows: AlignedRow[] | null;
  k: number;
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
            const others = BRANCHES.filter((b) => b !== branch);
            const classes = [r.chunk_id === hovered ? "hover" : "", r.chunk_id === selected ? "sel" : "", r.onlyIn ? "only" : ""];
            return (
              <li
                key={r.chunk_id}
                className={classes.join(" ").trim()}
                onMouseEnter={() => onHover(r.chunk_id)}
                onMouseLeave={() => onHover(undefined)}
                onClick={() => onSelect(r.chunk_id)}
              >
                <span className="rank">#{r.rank}</span>
                <span className="mono">{r.chunk_id}</span>
                <span className="small muted"> 頁碼 {r.page_label}</span>
                <span className="small score">{score(r.score)}</span>
                <span className="tags small">
                  {others.map((b) => (
                    <span key={b} className={`tag ${r.ranks[b] === null ? "absent" : ""}`}>
                      {TITLE[b]} {r.ranks[b] === null ? `>${k}` : `#${r.ranks[b]}`}
                    </span>
                  ))}
                  {r.onlyIn && <span className="tag only">僅 {TITLE[r.onlyIn]}</span>}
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
  useEffect(() => {
    setQuery(q ?? "");
    setK(String(k));
    setSelected(undefined);
  }, [q, k]);

  const result = useLoad(
    () =>
      q
        ? unwrap(api.POST("/api/kb/{kb}/search", { params: { path: { kb } }, body: { query: q, k } }))
        : Promise.resolve(null),
    [kb, q, k],
  );
  const info = kbs.state === "ready" ? kbs.data.knowledge_bases.find((x) => x.kb === kb) : undefined;
  const aligned = result.state === "ready" && result.data ? align(result.data) : null;
  const shared = result.state === "ready" && result.data ? overlap(result.data) : null;

  return (
    <>
      <h1>檢索除錯</h1>
      <p className="muted small">
        同一個問題在 BM25、向量與 RRF 融合下各自撈到哪些片段。RRF 由兩個分支各取前 20 名融合，所以融合欄可能出現兩欄前 {k}{" "}
        名以外的片段（標為「&gt;{k}」）。
        {info && ` serve 回答時使用：${info.method}；索引 ${info.index_id.slice(0, 12)}…`}
      </p>
      <form
        className="search-form"
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(kValue);
          if (query.trim() && Number.isInteger(n) && n >= 1 && n <= 20) go(kb, query.trim(), n);
        }}
      >
        <select value={kb} onChange={(e) => go(e.target.value, query.trim(), k)}>
          {kbs.state === "ready" &&
            kbs.data.knowledge_bases.map((x) => (
              <option key={x.kb} value={x.kb}>
                {x.kb}
              </option>
            ))}
          {kbs.state !== "ready" && <option value={kb}>{kb}</option>}
        </select>
        <input className="query" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="輸入問題" />
        <label>
          k <input className="page-input" type="number" min={1} max={20} value={kValue} onChange={(e) => setK(e.target.value)} />
        </label>
        <button type="submit" disabled={!query.trim()}>
          檢索
        </button>
      </form>
      {result.state === "loading" && q && <p className="muted">檢索中…</p>}
      {result.state === "error" && <ErrorBox error={result.error} />}
      {aligned && (
        <>
          <p className="small">
            {shared !== null
              ? `BM25 與向量的前 ${k} 名有 ${shared} 個片段重疊。`
              : "沒有向量分支。"}{" "}
            滑過任一片段，三欄同一片段會一起標亮；點選後在下方開啟 PDF 與片段。
          </p>
          <div className="branches">
            {BRANCHES.map((b) => (
              <Column
                key={b}
                branch={b}
                rows={aligned[b]}
                k={k}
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
    </>
  );
}
