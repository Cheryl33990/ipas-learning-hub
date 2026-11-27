// 共用 UI 元件（UI/UX 審查 2026-11-27 §3.2）。不引入第三方套件；外觀全部來自 tokens.css 與 ui.css。
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import "./tokens.css";
import "./ui.css";

const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

// ---- 圖示 ----

const iconPaths = {
  copy: "M9 9h10v11H9z M5 15V4h10",
  check: "M5 12l5 5 9-10",
  info: "M12 8h.01 M11 12h1v5h1 M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z",
  warning: "M12 4l9 16H3z M12 10v4 M12 17h.01",
  error: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M9 9l6 6 M15 9l-6 6",
  success: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M8 12l3 3 5-6",
  conflict: "M7 4v16 M17 4v16 M4 8h6 M14 16h6",
  dot: "M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6z",
} as const;
export type IconName = keyof typeof iconPaths;

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={iconPaths[name]} /></svg>;
}

// ---- Button ----

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "md" | "sm";

export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md", extra?: string) {
  return cx("ui-btn", variant !== "secondary" && `ui-btn--${variant}`, size === "sm" && "ui-btn--sm", extra);
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  ref?: React.Ref<HTMLButtonElement>;
};

export function Button({ variant, size, className, type = "button", ...rest }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, size, className)} {...rest} />;
}

/** 只有圖示的按鈕：label 是必填的可存取名稱，也作為滑鼠提示。 */
export function IconButton({ label, icon, size, variant = "secondary", className, ...rest }:
  Omit<ButtonProps, "children" | "aria-label"> & { label: string; icon: ReactNode }) {
  return <Button variant={variant} size={size} className={cx("ui-icon-btn", className)} aria-label={label} title={label} {...rest}>
    {icon}
  </Button>;
}

// ---- Field ----

/** 可見標籤＋控制項＋說明。控制項放在 label 內，名稱自動關聯。 */
export function Field({ label, hint, hintId, className, children }: {
  label: ReactNode; hint?: ReactNode; hintId?: string; className?: string; children: ReactNode;
}) {
  return <label className={cx("ui-field", className)}>
    <span className="ui-field__label">{label}</span>
    {children}
    {hint && <span className="ui-field__hint" id={hintId}>{hint}</span>}
  </label>;
}

// ---- Card / Badge / Alert ----

export function Card({ as: Tag = "section", className, children, ...rest }: {
  as?: "section" | "div" | "article" | "aside"; className?: string; children: ReactNode;
} & React.HTMLAttributes<HTMLElement>) {
  return <Tag className={cx("ui-card", className)} {...rest}>{children}</Tag>;
}

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

export function Badge({ tone = "neutral", icon, className, children, ...rest }: {
  tone?: Tone; icon?: IconName; className?: string; children: ReactNode;
} & React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cx("ui-badge", `ui-tone-${tone}`, className)} {...rest}>{icon && <Icon name={icon} size={14} />}{children}</span>;
}

const TONE_ICON: Record<Tone, IconName> = { neutral: "info", info: "info", success: "success", warning: "warning", danger: "error" };

export function Alert({ tone = "info", title, actions, role, className, children }: {
  tone?: Tone; title?: ReactNode; actions?: ReactNode; role?: "alert" | "status"; className?: string; children?: ReactNode;
}) {
  return <div className={cx("ui-alert", `ui-tone-${tone}`, className)} role={role}>
    <Icon name={TONE_ICON[tone]} size={18} />
    <div className="ui-alert__body">
      {title && <p className="ui-alert__title">{title}</p>}
      {children}
    </div>
    {actions && <div className="ui-alert__actions">{actions}</div>}
  </div>;
}

// ---- Accordion ----

export function Accordion({ summary, plain, className, open, children, ...rest }: {
  summary: ReactNode; plain?: boolean; className?: string; open?: boolean; children: ReactNode;
} & React.HTMLAttributes<HTMLDetailsElement>) {
  return <details className={cx("ui-accordion", plain && "ui-accordion--plain", className)} open={open} {...rest}>
    <summary>{summary}</summary>
    <div className="ui-accordion__body">{children}</div>
  </details>;
}

// ---- Headers ----

export function PageHeader({ eyebrow, title, description, actions, titleRef }: {
  eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode;
  titleRef?: React.Ref<HTMLHeadingElement>;
}) {
  return <header className="ui-page-header">
    <div className="ui-page-header__text">
      {eyebrow && <p className="ui-page-header__eyebrow">{eyebrow}</p>}
      <h1 ref={titleRef}>{title}</h1>
      {description && <p className="ui-page-header__desc">{description}</p>}
    </div>
    {actions && <div className="ui-page-header__actions">{actions}</div>}
  </header>;
}

export function SectionHeader({ title, level = 2, id, description, actions, titleRef, tabIndex }: {
  title: ReactNode; level?: 2 | 3; id?: string; description?: ReactNode; actions?: ReactNode;
  titleRef?: React.Ref<HTMLHeadingElement>; tabIndex?: number;
}) {
  const Heading = level === 2 ? "h2" : "h3";
  return <div className="ui-section-header">
    <div>
      <Heading id={id} ref={titleRef} tabIndex={tabIndex}>{title}</Heading>
      {description && <p className="ui-section-header__desc">{description}</p>}
    </div>
    {actions && <div className="ui-section-header__actions">{actions}</div>}
  </div>;
}

// ---- Tabs（WAI-ARIA tabs：←→ Home End 切換） ----

export function tabIds(base: string, value: string) {
  return { tab: `${base}-tab-${value}`, panel: `${base}-panel-${value}` };
}

export function Tabs<T extends string>({ label, idBase, tabs, value, onChange, className }: {
  label: string; idBase: string; tabs: readonly { value: T; label: ReactNode }[]; value: T;
  onChange: (value: T) => void; className?: string;
}) {
  const list = useRef<HTMLDivElement>(null);
  const move = (event: KeyboardEvent, index: number) => {
    const last = tabs.length - 1;
    const next = event.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : event.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
        : event.key === "Home" ? 0 : event.key === "End" ? last : null;
    if (next === null) return;
    event.preventDefault();
    onChange(tabs[next]!.value);
    list.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };
  return <div className={cx("ui-tabs", className)} role="tablist" aria-label={label} ref={list}>
    {tabs.map((tab, index) => {
      const ids = tabIds(idBase, tab.value);
      const selected = tab.value === value;
      return <button key={tab.value} type="button" role="tab" className="ui-tab" id={ids.tab}
        aria-selected={selected} aria-controls={ids.panel} tabIndex={selected ? 0 : -1}
        onClick={() => onChange(tab.value)} onKeyDown={event => move(event, index)}>{tab.label}</button>;
    })}
  </div>;
}

export function TabPanel({ idBase, value, active, children, className }: {
  idBase: string; value: string; active: boolean; children: ReactNode; className?: string;
}) {
  const ids = tabIds(idBase, value);
  return <div role="tabpanel" id={ids.panel} aria-labelledby={ids.tab} hidden={!active} className={className}>{active && children}</div>;
}

// ---- Toggletip ----

/** ⓘ 說明：按下（或 Enter／Space）開啟，Esc 或點外面關閉；觸控裝置也能用。 */
export function InfoTip({ label, align = "center", children }: { label: string; align?: "start" | "center" | "end"; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof globalThis.KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, [open]);
  return <span className="ui-tip" ref={root}>
    <button type="button" aria-label={label} title={label} aria-expanded={open} aria-controls={id} onClick={() => setOpen(v => !v)}>
      <Icon name="info" size={16} />
    </button>
    <span className="ui-tip__panel" id={id} role="note" hidden={!open} data-align={align}>{children}</span>
  </span>;
}

// ---- 狀態 ----

export function Skeleton({ label, lines = 3 }: { label: string; lines?: number }) {
  return <div className="ui-skeleton" role="status" aria-busy="true">
    <span className="ui-skeleton__label">{label}</span>
    {Array.from({ length: lines }, (_, i) => <i key={i} aria-hidden="true" />)}
  </div>;
}

export function EmptyState({ title, action, children }: { title: ReactNode; action?: ReactNode; children?: ReactNode }) {
  return <div className="ui-empty" role="status">
    <h3>{title}</h3>
    {children && <p>{children}</p>}
    {action}
  </div>;
}

// ---- CopyableIdentifier ----

/** 中段省略：保留開頭與結尾，方便對照；完整值在 title、螢幕閱讀器與剪貼簿。 */
export function middleEllipsis(value: string, head = 8, tail = 6): string {
  return value.length > head + tail + 1 ? `${value.slice(0, head)}…${value.slice(-tail)}` : value;
}

export function CopyableIdentifier({ value, label, full = false, head, tail, className }: {
  value: string; label: string; full?: boolean; head?: number; tail?: number; className?: string;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const shown = full ? value : middleEllipsis(value, head, tail);
  return <span className={cx("ui-id", className)}>
    {shown === value ? <code title={value}>{value}</code>
      : <code title={value}><span aria-hidden="true">{shown}</span><span className="sr-only">{value}</span></code>}
    <IconButton size="sm" label={`複製${label}`} icon={<Icon name={copied ? "check" : "copy"} size={14} />}
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => setCopied(true), () => setCopied(false));
      }} />
    <span className="ui-id__done" role="status">{copied ? "已複製" : ""}</span>
  </span>;
}
