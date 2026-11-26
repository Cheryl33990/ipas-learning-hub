// 檢索除錯頁的三欄與資料版本列。只依賴 align 結果，不載入 PDF，方便以元件測試檢查畫面。
import type { components } from "../api/schema";
import { BRANCHES, type AlignedRow, type Branch } from "../lib/align";

export const TITLE: Record<Branch, string> = { bm25: "BM25", vector: "向量", fused: "RRF 融合" };
const SCORE: Record<Branch, string> = {
  bm25: "BM25 分數",
  vector: "餘弦相似度",
  fused: "RRF 分數 Σ1/(60+名次)",
};

function score(x: number | null): string {
  if (x === null) return "—";
  return Math.abs(x) >= 1 ? x.toFixed(2) : x.toFixed(4);
}

/**
 * 其他欄的標籤：BM25／向量顯示該分支在 RRF 候選池中的名次，RRF 顯示是否在融合前 k 名。
 * BM25 不在候選池時再分兩種：分數大於 0 但名次在池外，或分數為 0（BM25 根本沒有命中）。
 */
function otherTag(r: AlignedRow, b: Branch, k: number, pool: number): { text: string; absent: boolean } {
  if (b === "fused") return r.ranks.fused === null ? { text: `${TITLE.fused} >${k}`, absent: true } : { text: `${TITLE.fused} #${r.ranks.fused}`, absent: false };
  const rank = b === "bm25" ? r.bm25_rank : r.vector_rank;
  if (b === "bm25" && rank === null && !r.bm25_matched) return { text: `${TITLE.bm25} 未命中（0 分）`, absent: true };
  return rank === null ? { text: `${TITLE[b]} 前 ${pool} 名外`, absent: true } : { text: `${TITLE[b]} #${rank}`, absent: false };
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
    <section className={`branch method-${branch}`} data-branch={branch}>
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

export interface DataVersionInfo {
  index_id: string;
  embedding: components["schemas"]["EmbeddingInfo"] | null;
  method: string;
  /** 這次檢索是否載入了向量；undefined 表示尚未檢索（版本取自知識庫清單） */
  vector_available?: boolean;
}

/** 這次檢索所用的資料版本：完整索引 ID 與嵌入模型 revision（審查 I2）。 */
export function DataVersion({ version, fromSearch }: { version: DataVersionInfo; fromSearch: boolean }) {
  const { index_id, embedding, method, vector_available } = version;
  return (
    <dl className="facts small search-version" aria-label={fromSearch ? "本次檢索的資料版本" : "知識庫目前的資料版本"}>
      <div className="fact">
        <dt>索引 ID</dt>
        <dd><code className="mono version-id" title={index_id}>{index_id}</code></dd>
      </div>
      <div className="fact">
        <dt>Embedding</dt>
        <dd>
          {embedding ? (
            <>
              {embedding.name} · revision <code className="mono version-id" title={embedding.revision}>{embedding.revision}</code> · {embedding.dimensions} 維
              {vector_available === false && "（本服務未載入向量模型，只比較 BM25）"}
            </>
          ) : (
            "此索引沒有向量（只能比較 BM25）"
          )}
        </dd>
      </div>
      <div className="fact">
        <dt>serve 回答時使用</dt>
        <dd>{method}</dd>
      </div>
    </dl>
  );
}
