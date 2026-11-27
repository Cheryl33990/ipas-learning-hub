// 只用鍵盤：Tab 能到達每個可見的可操作元素，焦點框看得到且與背景達 3:1（淺色與深色），主要流程（略過連結、聊天送出與開引用、
// 停止、檢索選片段、主題切換、評估篩選）都能完成。
import { expect, test, type Page } from "@playwright/test";
import { focusRingIssue, QUESTIONS, useTheme } from "./a11y";

/** 從頁首一路按 Tab，記錄每個停留點；回到已走過的元素就停止。 */
async function tabThrough(page: Page) {
  await page.evaluate(() => {
    // 從文件最前面開始走：Firefox 在 blur() 後仍從上一個焦點位置接著 Tab（hash 路由換頁不會重設），
    // 所以先讓開頭的暫時元素取得焦點，第一次 Tab 後移除
    const start = document.createElement("span");
    start.tabIndex = -1;
    start.dataset.kbStart = "";
    document.body.prepend(start);
    start.focus();
    document.querySelectorAll("[data-kb-key]").forEach((el) => el.removeAttribute("data-kb-key"));
    let i = 0;
    for (const el of document.querySelectorAll<HTMLElement>(
      // 未選取的分頁（role=tab、tabindex=-1）依 ARIA tabs 慣例用方向鍵到達，不在 Tab 順序內；方向鍵另有測試
      'a[href], button:not(:disabled):not([role="tab"][tabindex="-1"]), select:not(:disabled), textarea:not(:disabled), input:not(:disabled), summary, [tabindex]:not([tabindex="-1"])',
    )) {
      // checkVisibility 會排除收合的 details 內容（content-visibility: hidden）與 display: none
      if (el.checkVisibility() && el.getBoundingClientRect().width > 0 && !el.closest("[hidden],[inert]")) el.dataset.kbKey = String(i++);
    }
  });
  const expected = await page.locator("[data-kb-key]").count();
  const reached = new Set<string>();
  const withoutRing: string[] = [];
  const lowContrast: string[] = [];
  for (let i = 0; i < expected + 20; i++) {
    await page.keyboard.press("Tab");
    if (i === 0) await page.evaluate(() => document.querySelector("[data-kb-start]")?.remove());
    const now = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const ring = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none";
      return { key: el.dataset.kbKey ?? `untracked:${el.tagName}`, ring, label: (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30) };
    });
    if (!now) continue;
    if (reached.has(now.key)) break;
    reached.add(now.key);
    if (!now.ring) withoutRing.push(now.label);
    const issue = await focusRingIssue(page);
    if (issue) lowContrast.push(`${issue.text} ${issue.ratio}:1（${issue.color} on ${issue.background}）`);
  }
  const missed = await page.locator("[data-kb-key]").evaluateAll((els, got) =>
    els.filter((el) => !got.includes((el as HTMLElement).dataset.kbKey!)).map((el) => el.outerHTML.slice(0, 80)), [...reached]);
  return { missed, withoutRing, lowContrast };
}

const PAGES: [string, string][] = [
  ["文件管理", "/#/"],
  ["檢索除錯", "/#/kb/syn/search?q=" + encodeURIComponent("資料隱私與雜訊") + "&k=5"],
  ["評估總覽", "/#/evaluation"],
  ["實驗比較", "/#/eval"],
  ["評估研究", "/#/eval/research"],
  ["聊天", "/#/chat"],
];

for (const theme of ["light", "dark"] as const) for (const [name, path] of PAGES) {
  test(`every control is reachable by Tab with a visible focus ring (${theme}): ${name}`, async ({ page }) => {
    await useTheme(page, theme);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    const { missed, withoutRing, lowContrast } = await tabThrough(page);
    expect(missed, "Tab 到不了的元素").toEqual([]);
    expect(withoutRing, "取得焦點時沒有焦點框").toEqual([]);
    expect(lowContrast, "焦點框與背景對比不足 3:1").toEqual([]);
  });
}

test("skip link moves focus to the main content", async ({ page }) => {
  await page.goto("/#/chat");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "跳至主要內容" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#workspace-main")).toBeFocused();
});

test("chat: choose a model, ask with Ctrl+Enter and open a citation without a mouse", async ({ page }) => {
  await page.goto("/#/chat");
  const model = page.getByRole("combobox", { name: "模型" });
  await model.focus();
  await model.selectOption("mis-cited-sentence"); // 原生 select 以方向鍵選擇；Playwright 以 selectOption 代表同一操作
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox", { name: "問題" })).toBeFocused();
  await page.keyboard.type(QUESTIONS["mis-cited-sentence"]);
  await page.keyboard.press("Control+Enter");
  const turn = page.locator("article.turn").last();
  await expect(turn.locator(".stage")).toHaveText("完成", { timeout: 20_000 });
  // 從「查看本輪執行」往後 Tab 到引用標記，按 Enter 開啟；焦點移到證據檢查器
  await turn.getByRole("button", { name: "查看本輪執行" }).focus();
  for (let i = 0; i < 5 && !(await turn.locator(".marker").first().evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await expect(turn.locator(".marker").first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#chat-inspector-heading")).toBeFocused();
  await expect(page.locator(".citations")).toContainText("引用片段中找不到：fine-tuning");
  // 證據檢查器的分頁是 tabs：方向鍵切換（審查 C07）
  await page.getByRole("tab", { name: "引用" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "檢索" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("頁碼");
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "執行" })).toBeFocused();
  await expect(page.getByRole("tabpanel")).toContainText("不代表回答正確");
});

test("chat: stop a streaming answer from the keyboard", async ({ page }) => {
  await page.goto("/#/chat");
  await page.getByRole("combobox", { name: "模型" }).selectOption("slow");
  await page.getByRole("textbox", { name: "問題" }).fill("MAE 與 MSE 哪一個對離群值比較敏感？");
  await page.keyboard.press("Control+Enter");
  const stop = page.getByRole("button", { name: "停止顯示" });
  await expect(page.locator(".draft-text")).not.toBeEmpty({ timeout: 10_000 });
  await stop.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("article.turn .stage")).toHaveText("已停止顯示");
});

test("retrieval debug: select a chunk with the keyboard; focus highlights it in every column", async ({ page }) => {
  await page.goto("/#/kb/syn/search?q=" + encodeURIComponent("資料隱私與雜訊") + "&k=8");
  // 檢視方式是 tabs：方向鍵切到「三欄」
  await page.getByRole("tab", { name: "對照表" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "三欄" })).toBeFocused();
  await expect(page.getByRole("tab", { name: "三欄" })).toHaveAttribute("aria-selected", "true");
  const fused = page.locator('section.branch[data-branch="fused"] .ranked-select').first();
  const id = (await fused.getAttribute("data-chunk-id"))!;
  await fused.focus();
  await expect(page.locator(`li.hover .ranked-select[data-chunk-id="${id}"]`).first()).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(fused).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".inspector")).toContainText(id);
});

test("page view: chunks selectable by clicking highlighted text are also selectable from the keyboard", async ({ page }) => {
  // 逐頁檢視的解析文字標亮可以點擊切換片段；鍵盤用下方片段清單的按鈕達成同一件事
  await page.goto("/#/kb/syn/docs/syn/pages/1");
  const list = page.locator("ol.chunks button");
  await expect(list.first()).toBeVisible();
  await list.last().focus();
  await page.keyboard.press("Enter");
  await expect(list.last()).toHaveAttribute("aria-pressed", "true");
});

test("theme toggle and evaluation filters work with Space and Enter", async ({ page }) => {
  await page.goto("/#/eval");
  const before = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.getByRole("button", { name: /切換為/ }).focus();
  await page.keyboard.press("Space");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", before ?? "light");
  const filter = page.locator('[data-action="filter-insufficient"]');
  await filter.focus();
  await page.keyboard.press("Space");
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".outcome-feedback")).toContainText("依據不足");
  const summary = page.locator("summary", { hasText: "完整結果與題數" });
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "完整答案結果表" })).toBeVisible();
});
