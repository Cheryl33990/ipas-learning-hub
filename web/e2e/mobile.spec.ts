// 手機寬度（375 px）：每一頁都不得出現整頁橫向捲動；表格等本身可捲動的容器不算。
import { devices, expect, test, type Page } from "@playwright/test";

test.use({ viewport: devices["iPhone 13 Mini"].viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

/** 超出視窗右緣、且沒有被可捲動或裁切的祖先容器包住的元素。 */
async function overflowing(page: Page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const out: string[] = [];
    for (const el of document.querySelectorAll("body *")) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.right <= vw + 1) continue;
      let a = el.parentElement;
      let clipped = false;
      while (a && a !== document.body) {
        if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowX)) { clipped = true; break; }
        a = a.parentElement;
      }
      if (!clipped) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join(".")}: ${(el.textContent ?? "").slice(0, 40)}`);
    }
    return { scrollWidth: document.documentElement.scrollWidth, clientWidth: vw, elements: out.slice(0, 5) };
  });
}

const PAGES: [string, string, (page: Page) => Promise<void>][] = [
  ["文件管理與文件頁", "/#/", async (page) => {
    await page.locator('a[aria-label^="查看文件詳細"]').first().click();
    await expect(page.getByRole("heading", { name: "版本與索引" })).toBeVisible();
  }],
  ["檢索除錯（對照表＋選取片段＋索引資訊）", "/#/kb/syn/search?q=" + encodeURIComponent("資料隱私與雜訊") + "&k=8", async (page) => {
    await page.locator(".compare-select").first().click();
    await page.getByText("索引與 RRF 詳細資訊").click();
    await expect(page.getByLabel("本次檢索的資料版本")).toBeVisible();
    // 窄螢幕仍在同一張卡片內看到三種方法的名次（審查 S10）
    await expect(page.locator(".compare-row").first().locator(".rank-cell")).toHaveCount(3);
  }],
  ["檢索除錯（三欄）", "/#/kb/syn/search?q=" + encodeURIComponent("資料隱私與雜訊") + "&k=8", async (page) => {
    await page.getByRole("tab", { name: "三欄" }).click();
    await page.locator(".ranked-select").first().click();
  }],
  ["評估總覽", "/#/evaluation", async (page) => { await expect(page.getByRole("heading", { level: 1 })).toBeVisible(); }],
  ["實驗比較", "/#/eval", async (page) => { await expect(page.getByRole("heading", { level: 1 })).toBeVisible(); }],
  // 這頁原本被「程式」版本字串（沒有斷行點）撐寬到 426 px
  ["評估研究", "/#/eval/research", async (page) => { await expect(page.getByRole("heading", { level: 1 })).toBeVisible(); }],
  ["聊天（回答＋證據檢查器）", "/#/chat", async (page) => {
    await page.getByRole("combobox", { name: "模型" }).selectOption("mis-cited-sentence");
    await page.getByRole("textbox", { name: "問題" }).fill("RAG 如何降低幻覺？");
    await page.getByRole("button", { name: "送出" }).click();
    await expect(page.locator("article.turn .stage")).toHaveText("完成", { timeout: 20_000 });
    await page.locator(".marker").first().click();
  }],
];

for (const [name, path, open] of PAGES) {
  test(`no horizontal page scroll at 375 px: ${name}`, async ({ page }) => {
    await page.goto(path);
    await open(page);
    const result = await overflowing(page);
    expect(result.elements, "超出視窗的元素").toEqual([]);
    expect(result.scrollWidth).toBeLessThanOrEqual(result.clientWidth);
  });
}
