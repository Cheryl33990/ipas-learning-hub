// Design token 的靜態檢查（UI/UX 審查 G06、G07、G12）：
// - 樣式表用到的每個 var(--x) 都有定義（曾有 --ink、--soft 未定義，篩選按下狀態失效）；
// - 頁面樣式表不再自行定義按鈕、輸入框的外觀（統一由 ui/ui.css 提供）。
import { describe, expect, it } from "vitest";

// 以 Vite 的 glob 讀原始文字（不需要 Node 型別）；路徑相對於本檔
const cssSources = import.meta.glob<string>("../**/*.css", { query: "?raw", import: "default", eager: true });
const codeSources = import.meta.glob<string>(["../**/*.tsx", "!../**/*.test.tsx"], { query: "?raw", import: "default", eager: true });
const files = Object.entries(cssSources).map(([path, css]) => ({ path, css }));
const SRC = "";

describe("design tokens", () => {
  it("every var() used in a stylesheet or inline style is defined", () => {
    const defined = new Set(files.flatMap(({ css }) => [...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])));
    // 元件以 style={{ "--x": ... }} 設定的變數也算定義
    for (const source of Object.values(codeSources)) for (const m of source.matchAll(/["'](--[\w-]+)["']\s*:/g)) defined.add(m[1]);
    const missing = files.flatMap(({ path, css }) =>
      [...css.matchAll(/var\((--[\w-]+)\s*[,)]/g)].filter((m) => !defined.has(m[1])).map((m) => `${path.slice(SRC.length)}: ${m[1]}`));
    expect(missing).toEqual([]);
  });

  it("page stylesheets do not restyle form controls (they come from ui/ui.css)", () => {
    const pages = files.filter(({ path }) => !path.includes("/ui/"));
    const offenders = pages.flatMap(({ path, css }) =>
      css.split("}").filter((rule) => /(^|[\s,(>])(button|input|select|textarea)\s*[{,:)]/.test(rule.split("{")[0] ?? "")
        && /border-radius|min-height|background:/.test(rule)).map((rule) => `${path.slice(SRC.length)}: ${rule.split("{")[0]!.trim()}`));
    expect(offenders).toEqual([]);
  });
});
