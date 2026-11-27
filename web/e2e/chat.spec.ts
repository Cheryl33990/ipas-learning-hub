// 聊天頁端對端：每種 demo 情境都經過正式的串流與核對流程（只有模型是替身），檢查使用者最後看到的畫面，
// 並在整個串流期間監看 DOM：未核對草稿與「有依據／依據不足」狀態不得同時出現。
import { expect, test, type Page } from "@playwright/test";

// 與 src/ipas_hub/demo.py 的 SCENARIOS 題目相同；替身模型依題目選擇腳本，題目不符時回答會失敗。
const QUESTIONS = {
  "grounded-answer": "下列何者屬於監督式學習的常見任務？(A) 分群 (B) 降維 (C) 分類 (D) 關聯規則探勘",
  "repaired-citation": "MAE 與 MSE 哪一個對離群值比較敏感？",
  "fabricated-citation": "如何降低過擬合？",
  "mis-cited-sentence": "RAG 如何降低幻覺？",
  "out-of-scope": "量子電腦的量子位元是什麼？",
  drop: "下列何者屬於監督式學習的常見任務？(A) 分群 (B) 降維 (C) 分類 (D) 關聯規則探勘",
  slow: "MAE 與 MSE 哪一個對離群值比較敏感？",
} as const;
type Model = keyof typeof QUESTIONS;

declare global {
  interface Window {
    __watch: { unsafe: number; sawDraft: boolean };
  }
}

/** 送出一題，並從送出前就開始監看最後一輪的畫面。 */
async function ask(page: Page, model: Model) {
  await page.goto("/#/chat");
  await page.getByRole("combobox", { name: "模型" }).selectOption(model);
  await page.evaluate(() => {
    window.__watch = { unsafe: 0, sawDraft: false };
    const check = () => {
      const turn = [...document.querySelectorAll("article.turn")].at(-1);
      if (!turn) return;
      const draft = !!turn.querySelector(".draft");
      if (draft) window.__watch.sawDraft = true;
      if (draft && turn.querySelector(".answer .status")) window.__watch.unsafe++;
    };
    new MutationObserver(check).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  await page.getByRole("textbox", { name: "問題" }).fill(QUESTIONS[model]);
  await page.getByRole("button", { name: "送出" }).click();
  return page.locator("article.turn").last();
}

async function finish(page: Page, model: Model, stage: "完成" | "失敗") {
  const turn = await ask(page, model);
  await expect(turn.locator(".stage")).toHaveText(stage, { timeout: 20_000 });
  await expect(turn.locator(".draft")).toHaveCount(0);
  const watch = await page.evaluate(() => window.__watch);
  expect(watch.unsafe, "草稿與狀態同時出現的次數").toBe(0);
  return { turn, watch };
}

test("grounded answer: grounded status in words, uncited sentence marked with ⚠", async ({ page }) => {
  const { turn, watch } = await finish(page, "grounded-answer", "完成");
  expect(watch.sawDraft).toBe(true);
  await expect(turn.locator(".answer .status.supported")).toHaveText("有依據（只用教材）");
  await expect(turn.locator(".segment-warning")).toHaveText(["⚠ 此句沒有引用，未經核對"]);
  await expect(turn).not.toContainText("textbook_only");
});

test("repaired citation: answer says it needed one regeneration", async ({ page }) => {
  const { turn } = await finish(page, "repaired-citation", "完成");
  await expect(turn.locator(".answer .status.supported")).toBeVisible();
  await expect(turn.getByText("引用檢查後重新生成 1 次才通過")).toBeVisible();
});

test("fabricated citation: refuses to show an answer and offers a retry", async ({ page }) => {
  const { turn } = await finish(page, "fabricated-citation", "失敗");
  await expect(turn.getByRole("alert")).toContainText("⚠ 無法產生有依據的解答");
  await expect(turn.locator(".answer")).toHaveCount(0);
  await expect(turn.getByRole("button", { name: "重送此問題" })).toBeVisible();
});

test("mis-cited sentence: keeps the answer and gives the lexical reason with ⚠", async ({ page }) => {
  const { turn } = await finish(page, "mis-cited-sentence", "完成");
  await expect(turn.locator(".segment.flagged")).toHaveCount(1);
  await expect(turn.locator(".segment.flagged .segment-warning")).toHaveText(["⚠ 引用可能不支持此句：引用片段中找不到：fine-tuning"]);
  // 執行完成、後端判定有依據，但字詞核對與模型核對結論相反：不得顯示綠色（審查 C01、C02）
  await expect(turn.locator(".answer .status.supported")).toHaveAttribute("data-tone", "warning");
  await expect(turn.locator(".segment-conflict")).toHaveText("驗證結果不一致，需進一步確認");
  await expect(turn.locator(".answer-quality")).toContainText("1 句驗證不一致");
});

test("out of scope: insufficient basis without calling the model", async ({ page }) => {
  const { turn, watch } = await finish(page, "out-of-scope", "完成");
  expect(watch.sawDraft).toBe(false);
  await expect(turn.locator(".answer .status.insufficient")).toHaveText("依據不足（無依據）");
});

test("upstream drop mid-stream: fails, drops the draft, and names the interruption", async ({ page }) => {
  const { turn, watch } = await finish(page, "drop", "失敗");
  expect(watch.sawDraft).toBe(true);
  await expect(turn.getByRole("alert")).toContainText("串流在完成前中斷");
  await expect(turn.getByRole("alert")).not.toContainText("不是有效 JSON");
});

test("stop: the partial draft stays labelled unverified and can be resent", async ({ page }) => {
  const turn = await ask(page, "slow");
  await expect(turn.locator(".draft-text")).not.toBeEmpty({ timeout: 10_000 });
  await page.getByRole("button", { name: "停止顯示" }).click();
  await expect(turn.locator(".stage")).toHaveText("已停止顯示");
  await expect(turn.locator(".draft")).toContainText("未經引用檢查的草稿");
  await expect(turn.locator(".answer")).toHaveCount(0);
  await expect(turn.getByRole("button", { name: "重送此問題" })).toBeVisible();
  expect((await page.evaluate(() => window.__watch)).unsafe).toBe(0);
});
