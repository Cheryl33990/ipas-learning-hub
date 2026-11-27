import { useEffect, useState, type ReactNode } from "react";
import { DEFAULT_K, formatRoute, type Route } from "./lib/route";
import { Button, IconButton } from "./ui";

const iconPaths = {
  book: "M3 5h5a4 4 0 0 1 4 4v11a5 5 0 0 0-4-2H3z M21 5h-5a4 4 0 0 0-4 4v11a5 5 0 0 1 4-2h5z",
  overview: "M4 4h7v7H4z M14 4h6v7h-6z M4 14h7v6H4z M14 14h6v6h-6z",
  compare: "M5 20V12 M12 20V4 M19 20V8",
  diagnose: "M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13z M15 15l5 5 M8 10h5",
  documents: "M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6 M9 16h6",
  chat: "M4 5h16v11h-9l-5 4v-4H4z M8 10h8",
  moon: "M20 15a8 8 0 0 1-11-11a8 8 0 1 0 11 11z",
  sun: "M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10l2 2M5 19l2-2M17 7l2-2",
  panel: "M4 5h16v14H4z M10 5v14",
};

function Icon({ name }: { name: keyof typeof iconPaths }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={iconPaths[name]} /></svg>;
}

const themeKey = "ipas-workspace-theme";

/** 使用者選過就沿用；沒選過時跟隨系統的淺色／深色設定（審查 G08）。 */
function readTheme(): "light" | "dark" {
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === "dark" || saved === "light") return saved;
  } catch { /* 沒有儲存空間時改看系統設定 */ }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function WorkspaceShell({ route, searchKb, children, evidenceFromChat = false }: {
  route: Route; searchKb: string; children: ReactNode; evidenceFromChat?: boolean;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState(readTheme);
  const [chosen, setChosen] = useState(false);
  const dataset = "dataset" in route ? route.dataset : undefined;
  const dark = theme === "dark";

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    // 只在使用者按過切換鈕後才記住，否則之後系統改成深色時仍會跟隨
    if (chosen) try { localStorage.setItem(themeKey, theme); } catch { /* The theme still works without storage. */ }
  }, [theme, chosen]);

  const groups = [
    { title: "評估與分析", links: [
      { label: "評估總覽", icon: "overview", target: { name: "evaluation", dataset } },
      { label: "實驗比較", icon: "compare", target: { name: "eval", dataset } },
      { label: "檢索除錯", icon: "diagnose", target: { name: "search", kb: searchKb, k: DEFAULT_K } },
    ] },
    { title: "知識庫", links: [
      { label: "文件管理", icon: "documents", target: { name: "overview" } },
      { label: "RAG 聊天", icon: "chat", target: { name: "chat" } },
    ] },
  ] as const;

  return <div className={collapsed ? "workspace workspace-collapsed" : "workspace"}>
    <a className="workspace-skip" href="#workspace-main" onClick={event => {
      event.preventDefault();
      document.getElementById("workspace-main")?.focus();
    }}>跳至主要內容</a>
    <aside className="workspace-sidebar">
      <a aria-label="iPAS Learning Hub 評估總覽" className="workspace-brand" href={formatRoute({ name: "evaluation", dataset })}>
        <span className="workspace-symbol"><Icon name="book" /></span>
        <span className="workspace-brand-name">iPAS Learning Hub<small>RAG 可觀測性</small></span>
      </a>
      <nav aria-label="主要導覽" id="workspace-nav">
        {groups.map(group => <div className="workspace-nav-group" key={group.title}>
          <p>{group.title}</p>
          {group.links.map(({ target, icon, label }) => {
            const related = (target.name === "overview" && !evidenceFromChat
              && (route.name === "page" || route.name === "chunk" || route.name === "document"))
              || (target.name === "chat" && evidenceFromChat)
              || (target.name === "eval" && route.name === "research");
            const current = route.name === target.name ? "page" : related ? "location" : undefined;
            return <a key={icon} href={formatRoute(target)} aria-label={label} title={label} aria-current={current}>
              <Icon name={icon} /><span>{label}</span>
            </a>;
          })}
        </div>)}
      </nav>
      <Button size="sm" className="workspace-collapse" aria-controls="workspace-nav" aria-expanded={!collapsed}
        aria-label={collapsed ? "展開側欄" : "收合側欄"} onClick={() => setCollapsed(value => !value)}>
        <Icon name="panel" /><span>收合側欄</span>
      </Button>
    </aside>
    <div className="workspace-body">
      <header className="workspace-toolbar">
        <span>RAG 工作台</span>
        <div className="workspace-theme">
          <span className="sr-only" aria-live="polite">目前為{dark ? "暗色" : "淺色"}</span>
          <IconButton size="sm" label={`切換為${dark ? "淺色" : "暗色"}`} icon={<Icon name={dark ? "sun" : "moon"} />}
            onClick={() => { setChosen(true); setTheme(dark ? "light" : "dark"); }} />
        </div>
      </header>
      <main id="workspace-main" tabIndex={-1}>{children}</main>
    </div>
  </div>;
}
