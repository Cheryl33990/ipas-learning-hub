// 在 PDF 文字層上找片段的位置（盡量標亮）。
// 索引的頁面文字經過頁首移除、空白正規化與勘誤替換，和 PDF 文字層不是同一套座標，所以只能比對文字：
// 兩邊都去掉所有空白、做 NFKC 後比對；找不到就回報無法對位，不猜位置。

export interface TextItemLike {
  str: string;
}

/** 文字項目內的一段：item 是文字項目序號，[start, end) 是該項目字串內的位置。 */
export interface Span {
  item: number;
  start: number;
  end: number;
}

export type Match =
  | { kind: "exact"; spans: Span[] }
  | { kind: "approximate"; spans: Span[] }
  | { kind: "none" };

export const ANCHOR = 12;

interface KeyIndex {
  key: string;
  map: { item: number; offset: number }[];
}

function keyOf(text: string): string {
  return text.replace(/\s+/g, "").normalize("NFKC");
}

/** 把文字項目串成比對用的字串，並記下每個字元來自哪個項目的哪個位置。 */
export function buildIndex(items: TextItemLike[]): KeyIndex {
  let key = "";
  const map: KeyIndex["map"] = [];
  items.forEach((item, itemIndex) => {
    let offset = 0;
    for (const ch of item.str) {
      if (!/\s/.test(ch)) {
        for (const unit of ch.normalize("NFKC")) {
          // 以 UTF-16 單位記錄，與 key 的索引一致
          for (let i = 0; i < unit.length; i++) {
            key += unit[i];
            map.push({ item: itemIndex, offset });
          }
        }
      }
      offset += ch.length;
    }
  });
  return { key, map };
}

/** key 中 [from, to) 對回各文字項目的區段。 */
export function spansFor(index: KeyIndex, from: number, to: number, items: TextItemLike[]): Span[] {
  const spans: Span[] = [];
  for (let i = from; i < to; i++) {
    const { item, offset } = index.map[i]!;
    const width = Array.from(items[item]!.str.slice(offset))[0]?.length ?? 1;
    const last = spans[spans.length - 1];
    // 同一個文字項目內只隔著空白（比對時被忽略）就併成同一段，標亮才不會斷開
    if (last && last.item === item && !/\S/.test(items[item]!.str.slice(last.end, offset))) {
      last.end = Math.max(last.end, offset + width);
    } else {
      spans.push({ item, start: offset, end: offset + width });
    }
  }
  return spans;
}

/** 整段完全比對；找不到時用開頭與結尾各 ANCHOR 字當錨點近似對位；仍找不到回報 none。 */
export function matchChunk(items: TextItemLike[], chunkText: string, index = buildIndex(items)): Match {
  const target = keyOf(chunkText);
  if (!target) return { kind: "none" };
  const exact = index.key.indexOf(target);
  if (exact >= 0) return { kind: "exact", spans: spansFor(index, exact, exact + target.length, items) };
  if (target.length < ANCHOR * 2) return { kind: "none" };
  const head = index.key.indexOf(target.slice(0, ANCHOR));
  if (head < 0) return { kind: "none" };
  const tail = index.key.indexOf(target.slice(-ANCHOR), head + ANCHOR);
  if (tail < 0) return { kind: "none" };
  const end = tail + ANCHOR;
  // 錨點之間的長度與片段差太多（例如找到別處的同樣字串）時不採用
  if (end - head > target.length * 1.5 || end - head < target.length * 0.5) return { kind: "none" };
  return { kind: "approximate", spans: spansFor(index, head, end, items) };
}
