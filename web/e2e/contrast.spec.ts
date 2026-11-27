// 淺色與深色主題的文字對比度（WCAG AA）與非文字對比（1.4.11）：每頁開到有代表性的狀態（選取片段、回答與 ⚠、錯誤、依據不足）再檢查。
import { expect, test, type Page } from "@playwright/test";
import { contrastIssues, nonTextIssues, QUESTIONS, useTheme } from "./a11y";

const PAGES: [string, string, ((page: Page) => Promise<void>)?][] = [
  ["文件管理", "/#/"],
  ["文件頁", "/#/", async (page) => {
    await page.locator('a[aria-label^="查看文件詳細"]').first().click();
    await expect(page.getByRole("heading", { name: "版本與索引" })).toBeVisible();
  }],
  ["檢索除錯（對照表＋選取片段＋說明）", "/#/kb/syn/search?q=" + encodeURIComponent("資料隱私與雜訊") + "&k=8", async (page) => {
    await page.locator(".compare-select").nth(1).click();
    await expect(page.locator(".compare-row.sel")).toBeVisible();
    await page.getByText("索引與 RRF 詳細資訊").click();
    await page.getByRole("button", { name: "名次標示說明" }).click();
  }],
  ["檢索除錯（三欄＋選取片段）", "/#/kb/syn/search?q=" + encodeURIComponent("資料隱私與雜訊") + "&k=8", async (page) => {
    await page.getByRole("tab", { name: "三欄" }).click();
    await page.locator(".ranked-select").nth(1).click();
    await expect(page.locator(".ranked li.sel").first()).toBeVisible();
    await page.locator(".ranked-select").nth(2).hover();
  }],
  ["檢索除錯（選取多欄共有的片段）", "/#/kb/syn/search?q=" + encodeURIComponent("資料隱私與雜訊") + "&k=8", async (page) => {
    await page.getByRole("tab", { name: "三欄" }).click();
    await page.locator('section.branch[data-branch="fused"] .ranked-select').first().click();
    await expect(page.locator(".ranked li.sel:not(.only)").first()).toBeVisible();
  }],
  ["逐頁檢視（選取片段）", "/#/kb/syn/docs/syn/pages/1", async (page) => {
    await page.locator("ol.chunks button").last().click();
    await expect(page.locator("ol.chunks button").last()).toHaveAttribute("aria-pressed", "true");
  }],
  ["評估總覽", "/#/evaluation"],
  ["實驗比較（篩選依據不足）", "/#/eval", async (page) => {
    await page.locator('[data-action="filter-insufficient"]').click();
    await expect(page.locator('[data-action="filter-insufficient"]')).toHaveAttribute("aria-pressed", "true");
  }],
  ["評估研究", "/#/eval/research"],
  ["聊天（四種結果＋證據檢查器）", "/#/chat", async (page) => {
    for (const [model, question] of Object.entries(QUESTIONS)) {
      await page.getByRole("combobox", { name: "模型" }).selectOption(model);
      await page.getByRole("textbox", { name: "問題" }).fill(question);
      await page.getByRole("button", { name: "送出" }).click();
      await expect(page.locator("article.turn").last().locator(".stage")).toHaveText(/完成|失敗/, { timeout: 20_000 });
    }
    await page.locator(".marker").first().click();
  }],
];

for (const theme of ["light", "dark"] as const) {
  for (const [name, path, open] of PAGES) {
    test(`text contrast meets WCAG AA in ${theme} theme: ${name}`, async ({ page }) => {
      await useTheme(page, theme);
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await open?.(page);
      expect(await contrastIssues(page)).toEqual([]);
    });
    test(`non-text contrast meets WCAG 1.4.11 in ${theme} theme: ${name}`, async ({ page }) => {
      await useTheme(page, theme);
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await open?.(page);
      expect(await nonTextIssues(page)).toEqual([]);
    });
  }
}
