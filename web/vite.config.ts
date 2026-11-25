import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

// 開發時把 API 與 PDF 轉到本機 serve（預設 8100，可用 IPAS_API 改）；只綁 127.0.0.1。
const target = process.env.IPAS_API ?? "http://127.0.0.1:8100";

// pdf.js 顯示中文 PDF 需要 CMap。只提供 cmaps（Adobe，BSD-3 類授權，連同 LICENSE），
// 不帶 standard_fonts 與 wasm 解碼器（授權各異），開發與建置都從 node_modules 提供，不進版控。
const CMAP_DIR = join("node_modules", "pdfjs-dist", "cmaps");
const CMAP_BASE = "/pdfjs/cmaps/";

function pdfjsCmaps(): Plugin {
  return {
    name: "pdfjs-cmaps",
    configureServer(server) {
      server.middlewares.use(CMAP_BASE, (req, res, next) => {
        const name = decodeURIComponent((req.url ?? "").replace(/^\//, "").split("?")[0] ?? "");
        if (!/^[\w.-]+$/.test(name)) return next();
        try {
          res.setHeader("Content-Type", "application/octet-stream");
          res.end(readFileSync(join(CMAP_DIR, name)));
        } catch {
          next();
        }
      });
    },
    generateBundle() {
      for (const name of readdirSync(CMAP_DIR)) {
        this.emitFile({ type: "asset", fileName: CMAP_BASE.slice(1) + name, source: readFileSync(join(CMAP_DIR, name)) });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), pdfjsCmaps()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: { "/api": target, "/files": target },
    // 評估儀表板在建置時匯入 repo 內 examples/ipas/eval/ 的已版控 JSON；只開放這個資料夾，不開放 data/
    fs: { allow: [".", "../examples/ipas/eval"] },
  },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
