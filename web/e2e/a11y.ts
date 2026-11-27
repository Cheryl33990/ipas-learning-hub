// 無障礙檢查的共用工具（不需額外套件）：WCAG 2.x 文字與非文字對比度、主題切換、頁面開啟步驟。
import { expect, type Page } from "@playwright/test";

export interface ContrastIssue {
  ratio: number;
  need: number;
  /** 文字檢查為該段文字；非文字檢查為項目類別（輸入框邊界、狀態、圖表標記）。 */
  text: string;
  element: string;
  color: string;
  background: string;
}

/**
 * 畫面上每段可見文字與實際背景（沿祖先疊加半透明底色）的對比度；一般文字需 4.5:1，大字（≥24px，或粗體 ≥18.66px）需 3:1。
 * 停用的控制項、隱藏內容、PDF 文字層（透明文字）不計。背景是圖片時無法計算，略過。
 */
export function contrastIssues(page: Page): Promise<ContrastIssue[]> {
  return audit(page, "text");
}

/**
 * WCAG 1.4.11 非文字對比（需 3:1），量畫面上辨識元件與理解圖表所需的視覺資訊：
 * - 輸入框、多行文字框、下拉選單：邊框或自身底色與外側背景，至少一項達 3:1，才看得出可輸入的範圍。
 * - 選取／按下／目前頁面的狀態：底色、任一側邊框或外框與外側背景，至少一項達 3:1；只靠字重或文字色不算。
 * - 圖表資料標記與圖例色塊：與所在背景達 3:1；堆疊長條相鄰兩段若直接相接，也需彼此達 3:1。
 * 純裝飾（卡片外框、格線）與另有文字標示的輔助色（欄位頂邊色條、標籤圓點）不在範圍內。焦點框由 keyboard.spec 量。
 */
export function nonTextIssues(page: Page): Promise<ContrastIssue[]> {
  return audit(page, "non-text");
}

/** 目前取得焦點的元素，其焦點框（outline）與框所在位置背景的對比；需 3:1。沒有焦點框時回傳 null（由呼叫端另行判定）。 */
export async function focusRingIssue(page: Page): Promise<ContrastIssue | null> {
  return (await audit(page, "focus"))[0] ?? null;
}

function audit(page: Page, kind: "text" | "non-text" | "focus"): Promise<ContrastIssue[]> {
  return page.evaluate((kind) => {
    type C = { r: number; g: number; b: number; a: number };
    const parse = (c: string): C | null => {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const v = m[1]!.split(/[ ,/]+/).filter(Boolean).map(Number);
      return { r: v[0]!, g: v[1]!, b: v[2]!, a: v.length > 3 ? v[3]! : 1 };
    };
    const lum = ({ r, g, b }: C) => {
      const f = (x: number) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const blend = (top: C, bottom: C): C => ({
      r: top.r * top.a + bottom.r * (1 - top.a), g: top.g * top.a + bottom.g * (1 - top.a), b: top.b * top.a + bottom.b * (1 - top.a), a: 1,
    });
    const ratioOf = (x: C, y: C) => {
      const [hi, lo] = [lum(x), lum(y)].sort((p, q) => q - p) as [number, number];
      return (hi + 0.05) / (lo + 0.05);
    };
    const rgb = (c: C) => `rgb(${[c.r, c.g, c.b].map(Math.round).join(", ")})`;
    const backgroundOf = (el: Element | null): C | null => {
      const layers: C[] = [];
      for (let a: Element | null = el; a; a = a.parentElement) {
        const s = getComputedStyle(a);
        if (s.backgroundImage !== "none") return null;
        const c = parse(s.backgroundColor);
        if (c && c.a > 0) {
          layers.push(c);
          if (c.a >= 1) break;
        }
      }
      return layers.reverse().reduce<C>((bg, layer) => blend(layer, bg), { r: 255, g: 255, b: 255, a: 1 });
    };
    const opacityOf = (el: Element) => {
      let o = 1;
      for (let a: Element | null = el; a; a = a.parentElement) o *= Number(getComputedStyle(a).opacity);
      return o;
    };
    /** 把元素自身的顏色（含元素與祖先的 opacity）疊到背景上。 */
    const over = (c: C | null, el: Element, bg: C): C | null => (c && c.a > 0 ? blend({ ...c, a: c.a * opacityOf(el) }, bg) : null);
    const shown = (el: Element) =>
      el.checkVisibility() && el.getBoundingClientRect().width > 0 && !el.closest("[hidden]");
    const describe = (el: Element) => `${el.tagName.toLowerCase()}.${[...el.classList].join(".")}`;

    const out: ContrastIssue[] = [];

    if (kind === "text") {
      const seen = new Set<Element>();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!el || seen.has(el) || !n.textContent?.trim()) continue;
        seen.add(el);
        const s = getComputedStyle(el);
        if (el.getBoundingClientRect().width === 0 || s.visibility === "hidden") continue;
        if (el.closest('[hidden],[aria-hidden="true"],.sr-only,option,svg,.react-pdf__Page__textContent')) continue;
        if (el.closest("button:disabled,select:disabled,textarea:disabled,input:disabled")) continue;
        const bg = backgroundOf(el);
        let fg = parse(s.color);
        if (!fg || !bg) continue;
        const opacity = Number(s.opacity);
        if (fg.a < 1 || opacity < 1) fg = blend({ ...fg, a: fg.a * opacity }, bg);
        const ratio = ratioOf(fg, bg);
        const size = parseFloat(s.fontSize);
        const need = size >= 24 || (Number(s.fontWeight) >= 700 && size >= 18.66) ? 3 : 4.5;
        if (ratio < need) {
          out.push({
            ratio: Math.round(ratio * 100) / 100, need, text: n.textContent.trim().slice(0, 30),
            element: describe(el), color: s.color, background: rgb(bg),
          });
        }
      }
      return out;
    }

    const report = (what: string, el: Element, ratio: number, color: C | null, against: C) => {
      if (ratio < 3) out.push({ ratio: Math.round(ratio * 100) / 100, need: 3, text: what, element: describe(el), color: color ? rgb(color) : "none", background: rgb(against) });
    };
    /** 元素外框（底色與四邊框）相對外側背景的最佳對比。 */
    const boundary = (el: Element) => {
      const outside = backgroundOf(el.parentElement);
      if (!outside) return null;
      const s = getComputedStyle(el);
      let best = 1;
      let bestColor: C | null = null;
      const own = over(parse(s.backgroundColor), el, outside);
      const candidates: (C | null)[] = [own];
      for (const side of ["Top", "Right", "Bottom", "Left"] as const) {
        const width = parseFloat(s.getPropertyValue(`border-${side.toLowerCase()}-width`));
        const style = s.getPropertyValue(`border-${side.toLowerCase()}-style`);
        if (width >= 1 && style !== "none" && style !== "hidden") candidates.push(over(parse(s.getPropertyValue(`border-${side.toLowerCase()}-color`)), el, outside));
      }
      if (parseFloat(s.outlineWidth) >= 1 && s.outlineStyle !== "none") candidates.push(over(parse(s.outlineColor), el, outside));
      for (const c of candidates) {
        if (!c) continue;
        const r = ratioOf(c, outside);
        if (r > best) [best, bestColor] = [r, c];
      }
      return { ratio: best, color: bestColor, outside };
    };

    if (kind === "focus") {
      const el = document.activeElement;
      if (!el || el === document.body) return out;
      const s = getComputedStyle(el);
      if (s.outlineStyle === "none" || parseFloat(s.outlineWidth) === 0) return out;
      // 外推的焦點框畫在父層背景上；內縮（負 offset）時畫在元素自身底色上
      const behind = backgroundOf(parseFloat(s.outlineOffset) < 0 ? el : el.parentElement);
      const ring = behind && over(parse(s.outlineColor), el, behind);
      if (behind && ring) {
        report("焦點框", el, ratioOf(ring, behind), ring, behind);
        if (out[0]) out[0].text = `焦點框：${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 20)}`;
      }
      return out;
    }

    for (const el of document.querySelectorAll('input:not([type="checkbox"],[type="radio"],[type="hidden"],[type="range"]), textarea, select')) {
      if (!shown(el) || (el as HTMLInputElement).disabled) continue;
      const b = boundary(el);
      if (b) report("輸入框邊界", el, b.ratio, b.color, b.outside);
    }

    const state = '[aria-pressed="true"], [aria-current]:not([aria-current="false"]), [aria-selected="true"], .ranked li.sel';
    for (const el of document.querySelectorAll(state)) {
      // 狀態由外層元素表示時（選取列裡的按鈕）只量外層
      if (!shown(el) || el.parentElement?.closest(state)) continue;
      const b = boundary(el);
      if (b) report("選取狀態", el, b.ratio, b.color, b.outside);
    }

    const marks = [
      ".track i", ".outcome-track i:not(.dim)", ".paired-track i", ".latency-track i", ".latency-track b",
      ".interval-svg .range", ".interval-svg .estimate", ".interval-svg .zero", ".tradeoff .plot-axis",
      ".tradeoff circle", ".tradeoff rect", ".swatch", ".method-shape",
    ].join(", ");
    for (const el of document.querySelectorAll(marks)) {
      if (!shown(el)) continue;
      const svg = el instanceof SVGElement;
      const bg = backgroundOf(svg ? (el as SVGElement).ownerSVGElement : el.parentElement);
      if (!bg) continue;
      const s = getComputedStyle(el);
      const colors = svg ? [s.fill, s.stroke] : [s.backgroundColor];
      let best = 1;
      let bestColor: C | null = null;
      for (const raw of colors) {
        const c = over(parse(raw), el, bg);
        if (c && ratioOf(c, bg) > best) [best, bestColor] = [ratioOf(c, bg), c];
      }
      report("圖表標記", el, best, bestColor, bg);
      // 堆疊長條：與緊鄰的前一段直接相接時，兩段之間也要分得出來
      const prev = el.previousElementSibling;
      if (!svg && bestColor && prev && el.parentElement?.matches(".outcome-track, .paired-track") && prev.getBoundingClientRect().width > 0
        && Math.abs(prev.getBoundingClientRect().right - el.getBoundingClientRect().left) < 0.5) {
        const p = over(parse(getComputedStyle(prev).backgroundColor), prev, bg);
        if (p) report("堆疊長條相鄰段", el, ratioOf(bestColor, p), bestColor, p);
      }
    }
    return out;
  }, kind);
}

/** 用畫面上的切換鈕設定主題（與使用者操作相同，並寫入偏好）。 */
export async function useTheme(page: Page, theme: "light" | "dark") {
  await page.goto("/#/");
  const toggle = page.getByRole("button", { name: /切換為(暗色|淺色)/ });
  if ((await page.evaluate(() => document.documentElement.dataset.theme)) !== theme) await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
}

export const QUESTIONS = {
  "grounded-answer": "下列何者屬於監督式學習的常見任務？(A) 分群 (B) 降維 (C) 分類 (D) 關聯規則探勘",
  "mis-cited-sentence": "RAG 如何降低幻覺？",
  "fabricated-citation": "如何降低過擬合？",
  "out-of-scope": "量子電腦的量子位元是什麼？",
} as const;
