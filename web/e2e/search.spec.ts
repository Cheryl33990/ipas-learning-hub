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
  await page.getByRole("tab", { name: "三欄" }).click();
  for (const branch of ["bm25", "vector", "fused"] as const) {
    const column = page.locator(`section.branch[data-branch="${branch}"]`);
    await expect(column.locator(".ranked-select").first()).toBeVisible();
    const shown = await column.locator(".ranked-select").evaluateAll((els) => els.map((el) => el.getAttribute("data-chunk-id")));
    expect(shown, branch).toEqual(body[branch].map((h: { chunk_id: string }) => h.chunk_id));
    // 每列先顯示內容預覽（審查 S06）：與 API 的片段全文一致
    const previews = await column.locator(".chunk-summary-text").allTextContents();
    expect(previews, branch).toEqual(body[branch].map((h: { text: string }) => h.text));
  }

  await page.getByText("索引與 RRF 詳細資訊").click();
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
  await expect(page.getByText("沒有向量分支，只能比較 BM25")).toBeVisible();
  await expect(page.locator(".compare-row").first().locator(".rank-cell.method-vector")).toContainText("無向量");
  await page.getByRole("tab", { name: "三欄" }).click();
  await expect(page.getByText("此索引或服務沒有載入向量，只能比較 BM25。").first()).toBeVisible();
  await expect(page.getByLabel("本次檢索的資料版本")).toContainText("此索引沒有向量");
});

test("comparison table (default view) lists every chunk once with its rank under each method", async ({ page, request }) => {
  const api = await request.post(`/api/kb/${KB}/search`, { data: { query: QUERY, k: K } });
  const body = await api.json();
  await page.goto(`/#/kb/${KB}/search?q=${encodeURIComponent(QUERY)}&k=${K}`);
  await expect(page.getByRole("tab", { name: "對照表" })).toHaveAttribute("aria-selected", "true");
  const rows = page.locator(".compare-row");
  const union = new Set([...body.fused, ...body.bm25, ...body.vector].map((h: { chunk_id: string }) => h.chunk_id));
  await expect(rows).toHaveCount(union.size);
  // RRF 第 1 名在第一列，名次與 API 一致
  const first = body.fused[0];
  const row = page.locator(`.compare-row[data-chunk-id="${first.chunk_id}"]`);
  await expect(rows.first()).toHaveAttribute("data-chunk-id", first.chunk_id);
  await expect(row.locator(".rank-cell.method-fused")).toContainText("#1");
  const bm25 = body.bm25.find((h: { chunk_id: string }) => h.chunk_id === first.chunk_id);
  await expect(row.locator(".rank-cell.method-bm25")).toContainText(bm25 ? `#${bm25.rank}` : "名外");
  // 選取後，檢查器以文件名稱與頁碼為標題，片段 ID 可複製
  await row.locator(".compare-select").click();
  await expect(page.locator("#search-inspector-heading")).toContainText(`頁碼 ${first.page_label}`);
  await expect(page.locator(".inspector").getByRole("button", { name: "複製片段 ID" })).toBeVisible();
  // 完整索引 ID 不在第一屏，展開後可見（審查 S03）
  await expect(page.getByLabel("本次檢索的資料版本")).toBeHidden();
  await page.getByText("索引與 RRF 詳細資訊").click();
  await expect(page.getByLabel("本次檢索的資料版本")).toContainText(body.index_id);
});
