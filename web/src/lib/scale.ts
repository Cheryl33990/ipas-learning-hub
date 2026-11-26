// 圖表刻度由資料計算（審查次要項 2）：資料更新時軸範圍跟著變，資料點不會被裁掉。

/** 不小於 span／target 的「好讀」間距：1、2、2.5、5 乘以 10 的次方。 */
export function niceStep(span: number, target: number): number {
  const raw = span / Math.max(1, target);
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].find((m) => m * power >= raw * (1 - 1e-9))! * power;
}

export interface Scale {
  min: number;
  max: number;
  ticks: number[];
}

/** 涵蓋 [lo, hi] 的刻度：兩端對齊間距的整數倍，大約 target 段。 */
export function niceScale(lo: number, hi: number, target = 4): Scale {
  if (!(hi > lo)) hi = lo + (Math.abs(lo) || 1);
  const step = niceStep(hi - lo, target);
  const min = Math.floor(lo / step + 1e-9) * step;
  const max = Math.ceil(hi / step - 1e-9) * step;
  const n = Math.round((max - min) / step);
  const ticks = Array.from({ length: n + 1 }, (_, i) => Number((min + i * step).toFixed(10)));
  return { min: ticks[0]!, max: ticks[n]!, ticks };
}

/** 把值換成 [0, 1] 的位置。 */
export const position = (s: Scale, value: number) => (value - s.min) / (s.max - s.min);

/** 百分比刻度文字：0.875 → "87.5"，0.9 → "90"。 */
export const percentTick = (x: number) => String(Number((x * 100).toFixed(1)));
