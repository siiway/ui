import { Button, Portal, makeStyles, tokens } from "@fluentui/react-components";
import {
  DismissRegular,
  CheckmarkCircleFilled,
  WarningFilled,
  DismissCircleFilled,
  InfoFilled,
} from "@fluentui/react-icons";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useUiStrings } from "../provider/context.js";

export interface ToastNotice {
  /** Translated heading. */
  title: string;
  /** Optional long message. */
  body?: string;
  /** Visual status and announcement priority. */
  intent?: "success" | "warning" | "error" | "info";
  /** Optional interactive recovery action. */
  action?: ReactNode;
  /** Lifetime in milliseconds; `Infinity` keeps it until dismissed. */
  timeout?: number;
}

/** Sends a notice: `notify(title, intent)`, or `notify({ … })` for a body,
 *  an action or a timeout.
 *
 *  The first shape is a plain function type and comes first, so a component
 *  that only passes `notify` along can declare its prop as this same call
 *  (`(title: string, intent?: "success" | "error") => void`) and Prism's older
 *  callbacks still fit. Pass the second shape as an object. */
export interface NotifyToast {
  (title: string, intent?: ToastNotice["intent"]): void;
  (notice: ToastNotice): void;
}
const ToastContext = createContext<NotifyToast | null>(null);

export function useToast() {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error("useToast requires ToastProvider");
  return notify;
}

const DEFAULT_TIMEOUT = { info: 5000, success: 5000, warning: 8000, error: 8000 };
const intents = {
  success: [CheckmarkCircleFilled, tokens.colorStatusSuccessForeground1],
  warning: [WarningFilled, tokens.colorStatusWarningForeground1],
  error: [DismissCircleFilled, tokens.colorStatusDangerForeground1],
  info: [InfoFilled, tokens.colorBrandForeground1],
} as const;
const useStyles = makeStyles({
  stack: {
    position: "fixed",
    top: "max(88px, env(safe-area-inset-top))",
    insetInlineEnd: "16px",
    zIndex: 1000000,
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
    width: "min(360px, calc(100vw - 32px))",
    maxHeight: "calc(100dvh - max(88px, env(safe-area-inset-top)) - 16px)",
    pointerEvents: "none",
  },
  card: {
    display: "flex",
    gap: tokens.spacingHorizontalS,
    alignItems: "flex-start",
    padding: "12px",
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    position: "relative",
    borderRadius: tokens.borderRadiusLarge,
    boxShadow: tokens.shadow16,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    pointerEvents: "auto",
    overflow: "hidden",
    minHeight: "40px",
    boxSizing: "border-box",
  },
  content: {
    flex: 1,
    minWidth: 0,
    overflowWrap: "anywhere",
    alignSelf: "center",
  },
  action: {
    marginTop: tokens.spacingVerticalXS,
    "& button": {
      border: `1px solid ${tokens.colorNeutralStroke1}`,
    },
  },
  scroll: {
    maxHeight: "min(38dvh, 280px)",
    overflowY: "auto",
    overflowX: "hidden",
  },
  title: { fontWeight: tokens.fontWeightSemibold, lineHeight: tokens.lineHeightBase400 },
  body: {
    whiteSpace: "pre-wrap",
    marginTop: tokens.spacingVerticalXS,
    color: tokens.colorNeutralForeground2,
  },
  track: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "3px",
    backgroundColor: tokens.colorNeutralBackground4,
  },
  fill: { height: "100%", transformOrigin: "left" },
});
interface Item extends ToastNotice {
  id: number;
  count: number;
  intent: NonNullable<ToastNotice["intent"]>;
  timeout: number;
}
function Notice({ item, dismiss }: { item: Item; dismiss: (id: number) => void }) {
  const styles = useStyles();
  const strings = useUiStrings();
  const { id, timeout, intent, title, body, action, count } = item;
  const [Icon, color] = intents[intent];
  const bar = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const paused = hover || focus;
  const timed = Number.isFinite(timeout) && timeout >= 0;
  const clock = useRef({ count, remaining: timeout });
  useEffect(() => {
    if (!timed) return;
    if (clock.current.count !== count) clock.current = { count, remaining: timeout };
    const { remaining } = clock.current;
    const start = performance.now();
    const fill = bar.current;
    const fraction = timeout > 0 ? remaining / timeout : 0;
    if (fill) fill.style.transform = `scaleX(${fraction})`;
    if (paused) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    const animation = fill?.animate?.(
      [{ transform: `scaleX(${fraction})` }, { transform: "scaleX(0)" }],
      {
        duration: remaining,
        easing: reduced ? `steps(${Math.max(1, Math.ceil(remaining / 1000))}, end)` : "linear",
        fill: "forwards",
      },
    );
    const timer = setTimeout(() => dismiss(id), remaining);
    return () => {
      clearTimeout(timer);
      animation?.cancel();
      clock.current.remaining = Math.max(0, remaining - (performance.now() - start));
    };
  }, [id, count, timeout, timed, paused, dismiss]);
  return (
    <div
      role="listitem"
      className={styles.card}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocusCapture={() => setFocus(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false);
      }}
    >
      <Icon aria-hidden style={{ color, fontSize: 20, flexShrink: 0 }} />
      <div className={styles.content}>
        <div role={intent === "error" ? "alert" : "status"} aria-atomic="true">
          <div className={styles.title}>
            {title}
            {count > 1 && <span style={{ color, marginInlineStart: 8 }}>×{count}</span>}
          </div>
          {body && <div className={`${styles.body} ${styles.scroll}`}>{body}</div>}
        </div>
        {action != null && <div className={styles.action}>{action}</div>}
      </div>
      <Button
        type="button"
        appearance="transparent"
        size="small"
        aria-label={strings.close}
        icon={<DismissRegular />}
        onClick={() => dismiss(id)}
      />
      {timed && (
        <div aria-hidden className={styles.track} data-timer-status={paused ? "paused" : "running"}>
          <div ref={bar} className={styles.fill} style={{ backgroundColor: color }} />
        </div>
      )}
    </div>
  );
}

export interface ToastProviderProps {
  /** Application subtree that can send notices. */
  children: ReactNode;
  /** Maximum number of notices visible at once. Defaults to `5`. */
  maxVisible?: number;
  /** Collapses repeated identical notices into a single item with a counter. Defaults to `true`. */
  deduplicate?: boolean;
  /** Default lifetime in milliseconds before auto-dismissing. */
  defaultTimeout?: number;
  /** Distance from the top of the viewport in pixels. Defaults to `88`,
   *  never above the safe area; `0` sits at the top edge of the safe area. */
  topOffset?: number;
}

export function ToastProvider({
  children,
  maxVisible = 5,
  deduplicate = true,
  defaultTimeout,
  topOffset,
}: ToastProviderProps) {
  const styles = useStyles();
  const limit = Number.isFinite(maxVisible) ? Math.max(1, Math.floor(maxVisible)) : 5;
  const top =
    topOffset !== undefined && Number.isFinite(topOffset)
      ? `max(${Math.max(0, topOffset)}px, env(safe-area-inset-top))`
      : undefined;
  const seq = useRef(0);
  const [items, setItems] = useState<Item[]>([]);
  const dismiss = useCallback(
    (id: number) => setItems((prev) => prev.filter((row) => row.id !== id)),
    [],
  );
  const notify = useCallback<NotifyToast>(
    (notice: ToastNotice | string, intent?: ToastNotice["intent"]) => {
      const data: ToastNotice = typeof notice === "string" ? { title: notice, intent } : notice;
      const kind = data.intent ?? "info";
      const id = ++seq.current;
      setItems((prev) => {
        const existing = deduplicate
          ? prev.find(
              (row) =>
                row.title === data.title &&
                row.body === data.body &&
                row.intent === kind &&
                Boolean(row.action) === Boolean(data.action),
            )
          : undefined;
        return [
          {
            ...data,
            id: existing?.id ?? id,
            count: (existing?.count ?? 0) + 1,
            intent: kind,
            timeout: data.timeout ?? defaultTimeout ?? DEFAULT_TIMEOUT[kind],
          },
          ...prev.filter((row) => row !== existing),
        ].slice(0, limit);
      });
    },
    [deduplicate, defaultTimeout, limit],
  );
  return (
    <ToastContext.Provider value={notify}>
      {children}
      {items.length > 0 && (
        <Portal>
          <div
            role="list"
            className={styles.stack}
            style={top ? { top, maxHeight: `calc(100dvh - ${top} - 16px)` } : undefined}
          >
            {items.slice(0, limit).map((item) => (
              <Notice key={item.id} item={item} dismiss={dismiss} />
            ))}
          </div>
        </Portal>
      )}
    </ToastContext.Provider>
  );
}
