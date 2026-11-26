// 無障礙檢查的共用工具（不需額外套件）：WCAG 2.x 文字對比度、主題切換、頁面開啟步驟。
import { expect, type Page } from "@playwright/test";

export interface ContrastIssue {
  ratio: number;
  need: number;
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
  return page.evaluate(() => {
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
    const backgroundOf = (el: Element): C | null => {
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
    const out: ContrastIssue[] = [];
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
      const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x) as [number, number];
      const ratio = (hi + 0.05) / (lo + 0.05);
      const size = parseFloat(s.fontSize);
      const need = size >= 24 || (Number(s.fontWeight) >= 700 && size >= 18.66) ? 3 : 4.5;
      if (ratio < need) {
        out.push({
          ratio: Math.round(ratio * 100) / 100, need, text: n.textContent.trim().slice(0, 30),
          element: `${el.tagName.toLowerCase()}.${[...el.classList].join(".")}`,
          color: s.color, background: `rgb(${[bg.r, bg.g, bg.b].map(Math.round).join(", ")})`,
        });
      }
    }
    return out;
  });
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
