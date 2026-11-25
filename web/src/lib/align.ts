// 檢索除錯頁的三欄對齊：每個片段在 BM25／向量／RRF 前 k 名中的名次，以及只出現在單一分支的片段。
import type { components } from "../api/schema";

export type Ranked = components["schemas"]["RankedChunk"];
export type Branch = "bm25" | "vector" | "fused";
export const BRANCHES: Branch[] = ["bm25", "vector", "fused"];

export interface AlignedRow extends Ranked {
  /** 這個片段在各欄前 k 名的名次；null 表示不在該欄前 k 名，或該欄不存在 */
  ranks: Record<Branch, number | null>;
  /** 只在一個檢索分支（BM25 或向量）的前 k 名出現 */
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
        : ranks.bm25 !== null && ranks.vector === null
          ? "bm25"
          : ranks.vector !== null && ranks.bm25 === null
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
