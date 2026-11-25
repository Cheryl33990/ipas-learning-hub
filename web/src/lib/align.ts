// 檢索除錯頁的三欄對齊：每個片段在各欄前 k 名的位置，以及它在 RRF 候選池（各分支前 rrf_pool 名）中的名次。
// 「只在單一分支」以候選池判定（後端與 _fuse 同一份排名），不以前 k 名判定：
// 兩分支前 20 都有、只是一邊不在前 k 的片段，RRF 分數來自兩邊，不能標成單一分支。
import type { components } from "../api/schema";

export type Ranked = components["schemas"]["SearchHit"];
export type Branch = "bm25" | "vector" | "fused";
export const BRANCHES: Branch[] = ["bm25", "vector", "fused"];

export interface AlignedRow extends Ranked {
  /** 這個片段在各欄前 k 名的位置；null 表示不在該欄前 k 名，或該欄不存在 */
  ranks: Record<Branch, number | null>;
  /** 只有一個檢索分支的 RRF 候選池含此片段（RRF 分數只來自該分支）；沒有向量時為 null */
  onlyIn: "bm25" | "vector" | null;
}

export interface Branches {
  bm25: Ranked[];
  vector: Ranked[] | null;
  fused: Ranked[] | null;
}

export function align(b: Branches): Record<Branch, AlignedRow[] | null> {
  const index: Record<Branch, Map<string, number>> = {
    bm25: new Map(b.bm25.map((r) => [r.chunk_id, r.rank])),
    vector: new Map((b.vector ?? []).map((r) => [r.chunk_id, r.rank])),
    fused: new Map((b.fused ?? []).map((r) => [r.chunk_id, r.rank])),
  };
  const row = (r: Ranked): AlignedRow => {
    const ranks = {
      bm25: index.bm25.get(r.chunk_id) ?? null,
      vector: index.vector.get(r.chunk_id) ?? null,
      fused: index.fused.get(r.chunk_id) ?? null,
    };
    // 只有兩個檢索分支都存在時，「只在單一分支」才有意義
    const onlyIn =
      b.vector === null
        ? null
        : r.bm25_rank !== null && r.vector_rank === null
          ? "bm25"
          : r.vector_rank !== null && r.bm25_rank === null
            ? "vector"
            : null;
    return { ...r, ranks, onlyIn };
  };
  return {
    bm25: b.bm25.map(row),
    vector: b.vector ? b.vector.map(row) : null,
    fused: b.fused ? b.fused.map(row) : null,
  };
}

/** 兩個檢索分支前 k 名的重疊數（交集大小）；沒有向量時為 null。 */
export function overlap(b: Branches): number | null {
  if (!b.vector) return null;
  const vector = new Set(b.vector.map((r) => r.chunk_id));
  return b.bm25.filter((r) => vector.has(r.chunk_id)).length;
}
