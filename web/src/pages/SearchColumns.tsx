// 檢索除錯頁的結果呈現：對照表（預設，一列一個片段、三種方法的名次並排）與三欄（各方法完整排名），以及資料版本。
// 只依賴 align 結果，不載入 PDF，方便以元件測試檢查畫面。
// 分數量尺不同（BM25 分數、餘弦相似度、RRF 分數），所以每個分數都帶量尺名稱，也不畫跨方法共用比例尺的圖（審查 S07）。
import type { components } from "../api/schema";
import { BRANCHES, type AlignedRow, type Branch } from "../lib/align";
import { CopyableIdentifier } from "../ui";
import { ChunkSummary } from "./parts";

export const TITLE: Record<Branch, string> = { bm25: "BM25", vector: "向量", fused: "RRF 融合" };
export const SCORE: Record<Branch, string> = {
  bm25: "BM25 分數",
  vector: "餘弦相似度",
  fused: "RRF 分數 Σ1/(60+名次)",
};
/** 分數旁的量尺標示：三種分數不能互相比較 */
const SCALE: Record<Branch, string> = { bm25: "BM25", vector: "cos", fused: "RRF" };

function score(x: number | null): string {
  if (x === null) return "—";
  return Math.abs(x) >= 1 ? x.toFixed(2) : x.toFixed(4);
}

export function ScoreValue({ branch, value }: { branch: Branch; value: number | null }) {
  return <span className="score" title={SCORE[branch]}><span className="score-scale">{SCALE[branch]}</span> {score(value)}</span>;
}

/**
 * 其他欄的標籤：BM25／向量顯示該分支在 RRF 候選池中的名次，RRF 顯示是否在融合前 k 名。
 * BM25 不在候選池時再分兩種：分數大於 0 但名次在池外，或分數為 0（BM25 根本沒有命中）。
 */
export function otherTag(r: AlignedRow, b: Branch, k: number, pool: number): { text: string; absent: boolean } {
  if (b === "fused") return r.ranks.fused === null ? { text: `${TITLE.fused} 前 ${k} 名外`, absent: true } : { text: `${TITLE.fused} #${r.ranks.fused}`, absent: false };
  const rank = b === "bm25" ? r.bm25_rank : r.vector_rank;
  if (b === "bm25" && rank === null && !r.bm25_matched) return { text: `${TITLE.bm25} 未命中（0 分）`, absent: true };
  return rank === null ? { text: `${TITLE[b]} 前 ${pool} 名外`, absent: true } : { text: `${TITLE[b]} #${rank}`, absent: false };
}

interface Selection {
  hovered?: string;
  selected?: string;
  onHover: (id?: string) => void;
  onSelect: (id: string) => void;
  docNames?: Map<string, string>;
}

export function Column({
  branch,
  rows,
  k,
  pool,
  vectorAvailable,
  hovered,
  selected,
  onHover,
  onSelect,
  docNames,
}: Selection & {
  branch: Branch;
  rows: AlignedRow[] | null;
  k: number;
  pool: number;
  vectorAvailable: boolean;
}) {
  return (
    <section className={`branch method-${branch}`} data-branch={branch} aria-label={`${TITLE[branch]} 排名`}>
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
            const classes = [r.chunk_id === hovered ? "hover" : "", r.chunk_id === selected ? "sel" : "", r.onlyIn ? `only method-${r.onlyIn}` : ""];
            return (
              <li
                key={r.chunk_id}
                className={classes.join(" ").trim()}
                onMouseEnter={() => onHover(r.chunk_id)}
                onMouseLeave={() => onHover(undefined)}
              >
                <span className="rank">#{r.rank}</span>
                <button type="button" className="ranked-select" data-chunk-id={r.chunk_id} aria-pressed={r.chunk_id === selected}
                  onFocus={() => onHover(r.chunk_id)} onBlur={() => onHover(undefined)}
                  onClick={() => onSelect(r.chunk_id)}>
                  <ChunkSummary doc={r.doc} docName={docNames?.get(r.doc)} pageLabel={r.page_label} text={r.text} chunkId={r.chunk_id} />
                </button>
                <ScoreValue branch={branch} value={r.score} />
                <span className="tags small">
                  {others.map((b) => {
                    const tag = otherTag(r, b, k, pool);
                    return <span key={b} className={`tag ${tag.absent ? "absent" : ""}`}>{tag.text}</span>;
                  })}
                  {r.onlyIn && (
                    <span className={`tag only method-${r.onlyIn}`} title={`只有 ${TITLE[r.onlyIn]} 的前 ${pool} 名含此片段，RRF 分數只來自這個分支`}>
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

// ---- 對照表 ----

export interface ComparisonRow {
  chunk: AlignedRow;
  /** 各方法前 k 名中的該列（含分數）；不在前 k 名為 null */
  hits: Record<Branch, AlignedRow | null>;
}

/** 三種方法前 k 名的聯集：先依 RRF 名次，再補 BM25、向量獨有的片段（各自依原名次）。 */
export function comparisonRows(aligned: Record<Branch, AlignedRow[] | null>): ComparisonRow[] {
  const byId = new Map<string, ComparisonRow>();
  for (const branch of ["fused", "bm25", "vector"] as const) {
    for (const row of aligned[branch] ?? []) {
      const entry = byId.get(row.chunk_id) ?? { chunk: row, hits: { bm25: null, vector: null, fused: null } };
      entry.hits[branch] = row;
      byId.set(row.chunk_id, entry);
    }
  }
  return [...byId.values()];
}

/** 一個方法在對照表的名次格。不在前 k 名時分三種說法，以文字與線型區分，不只靠顏色（審查 S08）。 */
function RankCell({ branch, row, k, pool, available }: { branch: Branch; row: ComparisonRow; k: number; pool: number; available: boolean }) {
  const hit = row.hits[branch];
  const label = <span className="rank-cell-method">{TITLE[branch]}</span>;
  if (!available) return <div className={`rank-cell method-${branch} na`}>{label}<span className="rank-cell-value">無向量</span></div>;
  if (hit) {
    return <div className={`rank-cell method-${branch} hit`}>{label}<strong className="rank-cell-value">#{hit.rank}</strong><ScoreValue branch={branch} value={hit.score} /></div>;
  }
  const c = row.chunk;
  const poolRank = branch === "bm25" ? c.bm25_rank : branch === "vector" ? c.vector_rank : null;
  const text = branch === "fused" ? `前 ${k} 名外`
    : poolRank !== null ? `前 ${k} 名外`
      : branch === "bm25" && !c.bm25_matched ? "未命中（0 分）" : `前 ${pool} 名外`;
  const kind = branch === "bm25" && poolRank === null && !c.bm25_matched ? "miss" : "out";
  return <div className={`rank-cell method-${branch} ${kind}`}>{label}<span className="rank-cell-value">{text}</span>
    {poolRank !== null && <span className="rank-cell-note">候選池 #{poolRank}</span>}</div>;
}

export function ComparisonTable({ rows, k, pool, vectorAvailable, selected, onSelect, docNames }: Omit<Selection, "onHover" | "hovered"> & {
  rows: ComparisonRow[]; k: number; pool: number; vectorAvailable: boolean;
}) {
  return <ol className="compare-list" aria-label="三種方法的名次對照">
    {rows.map((row) => {
      const id = row.chunk.chunk_id;
      return <li key={id} className={id === selected ? "compare-row sel" : "compare-row"} data-chunk-id={id}>
        <button type="button" className="compare-select" aria-pressed={id === selected} onClick={() => onSelect(id)}>
          <ChunkSummary doc={row.chunk.doc} docName={docNames?.get(row.chunk.doc)} pageLabel={row.chunk.page_label} text={row.chunk.text} chunkId={id} />
        </button>
        <div className="compare-ranks">
          {BRANCHES.map((branch) => <RankCell key={branch} branch={branch} row={row} k={k} pool={pool}
            available={branch === "bm25" || vectorAvailable} />)}
        </div>
      </li>;
    })}
  </ol>;
}

// ---- 資料版本 ----

export interface DataVersionInfo {
  index_id: string;
  embedding: components["schemas"]["EmbeddingInfo"] | null;
  method: string;
  /** 這次檢索是否載入了向量；undefined 表示尚未檢索（版本取自知識庫清單） */
  vector_available?: boolean;
}

export const METHOD_LABEL: Record<string, string> = { bm25: "BM25", vector: "向量", hybrid: "混合（RRF）" };

/** 這次檢索所用的資料版本：完整索引 ID 與嵌入模型 revision（審查 I2），可複製。 */
export function DataVersion({ version, fromSearch, rrf }: { version: DataVersionInfo; fromSearch: boolean; rrf?: { pool: number; k: number } }) {
  const { index_id, embedding, method, vector_available } = version;
  return (
    <dl className="facts small search-version" aria-label={fromSearch ? "本次檢索的資料版本" : "知識庫目前的資料版本"}>
      <div className="fact">
        <dt>索引 ID</dt>
        <dd><CopyableIdentifier full value={index_id} label="索引 ID" className="version-id" /></dd>
      </div>
      <div className="fact">
        <dt>Embedding</dt>
        <dd>
          {embedding ? (
            <>
              {embedding.name} · {embedding.dimensions} 維 · revision <CopyableIdentifier full value={embedding.revision} label="embedding revision" className="version-id" />
              {vector_available === false && "（本服務未載入向量模型，只比較 BM25）"}
            </>
          ) : (
            "此索引沒有向量（只能比較 BM25）"
          )}
        </dd>
      </div>
      <div className="fact">
        <dt>serve 回答時使用</dt>
        <dd>{METHOD_LABEL[method] ?? method} <span className="muted">（{method}）</span></dd>
      </div>
      {rrf && <div className="fact">
        <dt>RRF 參數</dt>
        <dd>每個分支取前 {rrf.pool} 名融合 · 常數 k = {rrf.k} · 分數 Σ 1/({rrf.k}+名次)</dd>
      </div>}
    </dl>
  );
}
/**
 * 下拉選單的知識庫名稱（API 沒有知識庫顯示名稱，不自行命名；選項值仍是原代碼）：
 * 只有一份文件時接文件名稱；多份時只寫份數，不挑其中一份代表整個知識庫（避免讀成「某份文件有 N 份」）。
 */
export function kbOptionLabel(kb: string, documents: string[]): string {
  if (documents.length === 1) return `${kb} · ${documents[0]}`;
  return documents.length > 1 ? `${kb} · ${documents.length} 份文件` : kb;
}

