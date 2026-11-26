// 檢索除錯頁端對端：畫面三欄等於同一請求的 API 回應、資料版本可見，且候選池標籤與 API 的名次一致。
import { expect, test } from "@playwright/test";

const KB = "syn";
const QUERY = "資料隱私與雜訊";
const K = 8;

test("three columns show exactly the API ranking, with the data version", async ({ page, request }) => {
  const api = await request.post(`/api/kb/${KB}/search`, { data: { query: QUERY, k: K } });
  expect(api.ok()).toBe(true);
  const body = await api.json();

  await page.goto(`/#/kb/${KB}/search?q=${encodeURIComponent(QUERY)}&k=${K}`);
  for (const branch of ["bm25", "vector", "fused"] as const) {
    const column = page.locator(`section.branch[data-branch="${branch}"]`);
    await expect(column.locator(".ranked-select").first()).toBeVisible();
    const shown = await column.locator(".ranked-select").allTextContents();
    expect(shown, branch).toEqual(body[branch].map((h: { chunk_id: string }) => h.chunk_id));
  }

  const version = page.getByLabel("本次檢索的資料版本");
  await expect(version).toContainText(body.index_id);
  await expect(version).toContainText("rev-e2e");

  // 每列的另一分支標籤：名次來自 API；不在 BM25 候選池時依 bm25_matched 分成兩種說法
  const vector = page.locator('section.branch[data-branch="vector"] li');
  for (const [i, hit] of body.vector.entries()) {
    const tags = vector.nth(i).locator(".tags");
    if (hit.bm25_rank !== null) await expect(tags).toContainText(`BM25 #${hit.bm25_rank}`);
    else await expect(tags).toContainText(hit.bm25_matched ? "BM25 前 20 名外" : "BM25 未命中（0 分）");
  }
});

test("a knowledge base without vectors only compares BM25", async ({ page }) => {
  await page.goto(`/#/kb/ipas-sample/search?q=${encodeURIComponent("監督式學習")}&k=3`);
  await expect(page.getByText("此索引或服務沒有載入向量，只能比較 BM25。").first()).toBeVisible();
  await expect(page.getByLabel("本次檢索的資料版本")).toContainText("此索引沒有向量");
});
