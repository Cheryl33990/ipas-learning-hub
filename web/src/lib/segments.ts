// 把同一頁的片段（依 API 的字元範圍）切成連續區段，供右側「解析後文字」精確標亮。
// 字元範圍是頁內 Unicode code point 位置；中文都在 BMP，JS 字串索引與之相同。
// 含 BMP 以外字元（例如 emoji）時兩者會錯開，此時 pageText 會因內容對不上而回傳 null，不硬標。

export interface CharRange {
  start: number;
  end: number;
}

export interface RangedChunk {
  id: string;
  range: CharRange | null;
  text: string;
}

export interface Segment {
  start: number;
  end: number;
  text: string;
  chunkIds: string[];
}

function codePoints(text: string): string[] {
  return Array.from(text);
}

/** 由片段重建整頁解析後的文字；任一片段沒有範圍、中間有缺口或重疊處內容不一致時回傳 null。 */
export function pageText(chunks: RangedChunk[]): string | null {
  if (chunks.length === 0 || chunks.some((c) => c.range === null)) return null;
  const sorted = [...chunks].sort((a, b) => a.range!.start - b.range!.start);
  let page: string[] = [];
  for (const chunk of sorted) {
    const { start, end } = chunk.range!;
    const chars = codePoints(chunk.text);
    if (start > page.length || end - start !== chars.length) return null;
    const overlap = page.slice(start);
    if (overlap.some((ch, i) => chars[i] !== ch)) return null;
    page = page.slice(0, start).concat(chars);
  }
  return page.join("");
}

/** 依所有片段的起訖點切成不重疊的區段；每個區段記下涵蓋它的片段（重疊區會有兩個以上）。 */
export function segments(chunks: RangedChunk[]): Segment[] {
  const text = pageText(chunks);
  if (text === null) return [];
  const chars = codePoints(text);
  const cuts = new Set<number>();
  for (const c of chunks) {
    cuts.add(c.range!.start);
    cuts.add(c.range!.end);
  }
  const points = [...cuts].sort((a, b) => a - b);
  const result: Segment[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const start = points[i]!;
    const end = points[i + 1]!;
    const chunkIds = chunks.filter((c) => c.range!.start <= start && end <= c.range!.end).map((c) => c.id);
    result.push({ start, end, text: chars.slice(start, end).join(""), chunkIds });
  }
  return result;
}
