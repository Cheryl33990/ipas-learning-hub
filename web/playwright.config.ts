// 端對端測試（審查 I3）：啟動合成 serve（demo 索引＋照情境腳本回覆的替身模型）與 Vite，
// 以真的瀏覽器跑聊天各情境與檢索除錯頁。埠與日常開發（8100／5173）分開，不重用已在執行的服務。
import { defineConfig, devices } from "@playwright/test";

const API_PORT = 8120;
const WEB_PORT = 5190;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://127.0.0.1:${WEB_PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  ],
  webServer: [
    {
      command: `uv run --no-sync python web/e2e/fixture_server.py --port ${API_PORT} --llm-port ${API_PORT + 1}`,
      cwd: "..",
      url: `http://127.0.0.1:${API_PORT}/api/kb`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npx vite --port ${WEB_PORT} --strictPort`,
      url: `http://127.0.0.1:${WEB_PORT}`,
      env: { IPAS_API: `http://127.0.0.1:${API_PORT}` },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
