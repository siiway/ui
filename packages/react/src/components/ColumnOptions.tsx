import {
  Button,
  Checkbox,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components";
import { ColumnTripleRegular } from "@fluentui/react-icons";
import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent,
} from "react";
import { useUiStrings } from "../provider/context.js";

export interface ListColumn {
  /** Stable identifier. */
  id: string;
  /** Translated heading. */
  label: string;
  /** Default width in pixels. */
  width: number;
  /** Identification and action columns cannot be hidden. */
  required?: boolean;
}
export interface ColumnLayout {
  /** Preferred order, ignoring removed columns. */
  order?: string[];
  /** Hidden optional IDs. */
  hidden?: string[];
  /** Per-column pixel overrides. */
  widths?: Record<string, number>;
}
export interface ListSort {
  id: string;
  direction: "asc" | "desc";
}
export function nextSort(current: ListSort | undefined, id: string): ListSort | undefined {
  if (current?.id !== id) return { id, direction: "asc" };
  return current.direction === "asc" ? { id, direction: "desc" } : undefined;
}
export function isRowAction(event: { target: EventTarget; currentTarget: EventTarget }) {
  const target = event.target;
  if (
    !(target instanceof Element) ||
    !(event.currentTarget instanceof Element) ||
    !event.currentTarget.contains(target)
  )
    return true;
  const action = target.closest(
    "a,button,input,label,select,textarea,[contenteditable=true],[role=button],[role=checkbox],[role=menuitem],[role=switch],[data-row-action]",
  );
  return !!action && action !== event.currentTarget && event.currentTarget.contains(action);
}
function ordered(columns: ListColumn[], layout: ColumnLayout) {
  const byId = new Map(columns.map((c) => [c.id, c]));
  const ids = new Set([...(Array.isArray(layout.order) ? layout.order : []), ...byId.keys()]);
  return Array.from(ids).flatMap((id) => {
    const col = byId.get(id);
    return col ? [col] : [];
  });
}
export function visibleColumns(columns: ListColumn[], layout: ColumnLayout) {
  return ordered(columns, layout)
    .filter((c) => c.required || !Array.isArray(layout.hidden) || !layout.hidden.includes(c.id))
    .map((c) => {
      const w = layout.widths?.[c.id];
      return {
        ...c,
        width: Math.max(MIN_WIDTH, typeof w === "number" && Number.isFinite(w) ? w : c.width),
      };
    });
}
const MIN_WIDTH = 96;
export function columnTableStyle(columns: readonly ListColumn[], fixedWidth = 0) {
  const width = columns.reduce((sum, column) => sum + column.width, fixedWidth);
  return { tableLayout: "fixed", width, minWidth: width, maxWidth: width } as const;
}
type DropSide = "before" | "after";
type DropTarget = { id: string; side: DropSide };

const DRAG_BLOCKED =
  '[role="separator"],input,select,textarea,[contenteditable=true],a,[data-row-action]';

function isRtl(element: Element): boolean {
  return element.ownerDocument.defaultView?.getComputedStyle(element).direction === "rtl";
}

function escapeAttr(value: string): string {
  return typeof CSS !== "undefined" && typeof CSS.escape === "function"
    ? CSS.escape(value)
    : value.replace(/["\\]/g, "\\$&");
}

export function useColumnReorder(
  columns: ListColumn[],
  value: ColumnLayout,
  onChange: (layout: ColumnLayout) => void,
) {
  const styles = useStyles();
  const held = useRef<string | null>(null);
  const downTarget = useRef<Element | null>(null);
  const cancelled = useRef(false);
  const currentDrop = useRef<DropTarget | null>(null);
  const suppressUntil = useRef(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  useEffect(() => {
    if (!activeId) return;
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      cancelled.current = true;
      currentDrop.current = null;
      setDropTarget(null);
    }
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [activeId]);

  function clearDrop() {
    currentDrop.current = null;
    setDropTarget(null);
  }

  function finishDrag() {
    held.current = null;
    downTarget.current = null;
    cancelled.current = false;
    clearDrop();
    setActiveId(null);
  }

  function move(id: string, target: string, side: DropSide) {
    const order = ordered(columns, value).map((column) => column.id);
    const from = order.indexOf(id);
    const to = order.indexOf(target);
    if (from < 0 || to < 0 || from === to) return false;
    order.splice(from, 1);
    const anchor = order.indexOf(target);
    if (anchor < 0) return false;
    const at = side === "before" ? anchor : anchor + 1;
    if (at === from) return false;
    order.splice(at, 0, id);
    onChange({ ...value, order });
    return true;
  }

  function sideOf(event: DragEvent<HTMLElement>, source: string, target: string): DropSide | null {
    const order = ordered(columns, value).map((column) => column.id);
    const from = order.indexOf(source);
    const to = order.indexOf(target);
    if (from < 0 || to < 0) return null;
    const rect = event.currentTarget.getBoundingClientRect();
    const rtl = isRtl(event.currentTarget);
    const offset = (rtl ? -1 : 1) * (event.clientX - (rect.left + rect.width / 2));
    if (Math.abs(offset) <= 2) return from < to ? "after" : "before";
    return offset < 0 ? "before" : "after";
  }

  return (id: string, className?: string) => {
    const side = dropTarget?.id === id ? dropTarget.side : null;
    return {
      draggable: true,
      tabIndex: 0,
      "data-column-id": id,
      "data-drop-side": side ?? undefined,
      className: mergeClasses(
        className,
        side === "before" && styles.dropBefore,
        side === "after" && styles.dropAfter,
      ),
      onPointerDown(event: PointerEvent<HTMLElement>) {
        downTarget.current = event.target instanceof Element ? event.target : null;
      },
      onPointerUp() {
        downTarget.current = null;
      },
      onPointerCancel() {
        downTarget.current = null;
      },
      onDragStart(event: DragEvent<HTMLElement>) {
        const origin =
          downTarget.current ?? (event.target instanceof Element ? event.target : null);
        const blocked = origin?.closest(DRAG_BLOCKED);
        if (
          (blocked && blocked !== event.currentTarget && event.currentTarget.contains(blocked)) ||
          event.currentTarget.getAttribute("aria-disabled") === "true"
        ) {
          downTarget.current = null;
          event.preventDefault();
          return;
        }
        held.current = id;
        cancelled.current = false;
        clearDrop();
        setActiveId(id);
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", id);
      },
      onDragOver(event: DragEvent<HTMLElement>) {
        const source = held.current;
        if (!source) return;
        const side = cancelled.current || source === id ? null : sideOf(event, source, id);
        if (!side) {
          if (currentDrop.current) clearDrop();
          return;
        }
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        const current = currentDrop.current;
        if (current?.id !== id || current.side !== side) {
          const next = { id, side };
          currentDrop.current = next;
          setDropTarget(next);
        }
      },
      onDragLeave(event: DragEvent<HTMLElement>) {
        if (currentDrop.current?.id !== id) return;
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        clearDrop();
      },
      onDrop(event: DragEvent<HTMLElement>) {
        const source = held.current;
        if (!source) return;
        event.preventDefault();
        event.stopPropagation();
        const side = cancelled.current || source === id ? null : sideOf(event, source, id);
        finishDrag();
        if (side) move(source, id, side);
        suppressUntil.current = Date.now() + 250;
      },
      onDragEnd() {
        finishDrag();
        suppressUntil.current = Date.now() + 250;
      },
      onClickCapture(event: { preventDefault(): void; stopPropagation(): void }) {
        if (Date.now() >= suppressUntil.current) return;
        event.preventDefault();
        event.stopPropagation();
      },
      onKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
        if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.shiftKey)
          return;
        if ((event.target as Element).closest('[role="separator"],input,select,textarea,a')) return;
        if (!event.altKey || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key))
          return;
        event.preventDefault();
        event.stopPropagation();
        const visible = visibleColumns(columns, value);
        const index = visible.findIndex((column) => column.id === id);
        const step = (event.key === "ArrowLeft" ? -1 : 1) * (isRtl(event.currentTarget) ? -1 : 1);
        const target =
          event.key === "Home"
            ? visible[0]
            : event.key === "End"
              ? visible.at(-1)
              : visible[index + step];
        if (!target) return;
        const order = ordered(columns, value).map((column) => column.id);
        const from = order.indexOf(id);
        const to = order.indexOf(target.id);
        if (from < 0 || to < 0) return;
        const container = event.currentTarget.closest("table") ?? event.currentTarget.parentElement;
        if (move(id, target.id, to < from ? "before" : "after")) {
          requestAnimationFrame(() => {
            container
              ?.querySelector<HTMLElement>(`[data-column-id="${escapeAttr(id)}"]`)
              ?.focus({ preventScroll: true });
          });
        }
      },
    };
  };
}
const STILL = "@media (prefers-reduced-motion: reduce)";
const useStyles = makeStyles({
  panel: { maxHeight: "70vh", overflowY: "auto" },
  list: { display: "flex", flexDirection: "column", position: "relative", isolation: "isolate" },
  row: {
    transitionDuration: "200ms",
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    borderRadius: tokens.borderRadiusMedium,
    [STILL]: { transitionDuration: "0s" },
  },
  keyTarget: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    flex: 1,
    minWidth: 0,
    borderRadius: tokens.borderRadiusMedium,
    outlineStyle: "none",
    boxShadow: "none",
    transitionProperty: "box-shadow, background-color",
    transitionDuration: "150ms",
    ":hover": { backgroundColor: tokens.colorNeutralBackground2Hover },
    ":focus-visible": { boxShadow: `inset 0 0 0 1px ${tokens.colorBrandStroke1}` },
    [STILL]: { transitionDuration: "0s" },
  },
  grip: {
    position: "absolute",
    top: 0,
    bottom: 0,
    insetInlineEnd: 0,
    zIndex: 1,
    width: "16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "col-resize",
    touchAction: "none",
    outlineStyle: "none",
    ":hover > span, :focus-visible > span": { backgroundColor: tokens.colorBrandStroke1 },
  },
  gripLine: {
    width: "1px",
    height: "50%",
    borderRadius: "1px",
    backgroundColor: tokens.colorNeutralStroke2,
    transitionProperty: "background-color, transform",
    transitionDuration: "150ms",
    [STILL]: { transitionDuration: "0s" },
  },
  gripActive: { backgroundColor: tokens.colorBrandBackground2Hover },
  gripActiveLine: { backgroundColor: tokens.colorBrandStroke1, transform: "scaleX(3)" },
  dropBefore: {
    position: "relative",
    "::before": {
      content: '""',
      position: "absolute",
      insetBlock: 0,
      insetInlineStart: 0,
      width: "3px",
      backgroundColor: tokens.colorBrandStroke1,
      pointerEvents: "none",
      zIndex: 1,
    },
  },
  dropAfter: {
    position: "relative",
    "::after": {
      content: '""',
      position: "absolute",
      insetBlock: 0,
      insetInlineEnd: 0,
      width: "3px",
      backgroundColor: tokens.colorBrandStroke1,
      pointerEvents: "none",
      zIndex: 1,
    },
  },
});
export interface ColumnOptionsProps {
  /** Complete column list. */
  columns: ListColumn[];
  /** User layout. */
  value: ColumnLayout;
  /** Receives a new layout or an empty object on reset. */
  onChange: (layout: ColumnLayout) => void;
  /** Shows the button that resets column order, visibility, and widths. Defaults to `true`. */
  showReset?: boolean;
  /** Custom button label. Defaults to the localized Display options string. */
  label?: string;
}

export function ColumnOptions({
  columns,
  value,
  onChange,
  showReset = true,
  label,
}: ColumnOptionsProps) {
  const t = useUiStrings().columns;
  const styles = useStyles();
  const listRef = useRef<HTMLDivElement>(null);
  const all = ordered(columns, value);
  const hidden = new Set(Array.isArray(value.hidden) ? value.hidden : []);
  function move(index: number, at: number) {
    const ids = all.map((c) => c.id);
    if (at === index || index < 0 || index >= ids.length || at < 0 || at >= ids.length)
      return false;
    const order = ids.slice();
    const [id] = order.splice(index, 1);
    if (id === undefined) return false;
    order.splice(at, 0, id);
    onChange({ ...value, order });
    return true;
  }
  return (
    <Popover>
      <PopoverTrigger disableButtonEnhancement>
        <Button type="button" icon={<ColumnTripleRegular />}>
          {label ?? t.options}
        </Button>
      </PopoverTrigger>
      <PopoverSurface className={styles.panel}>
        <div ref={listRef} className={styles.list}>
          {all.map((c, i) => {
            return (
              <div key={c.id} className={styles.row}>
                <div
                  className={styles.keyTarget}
                  tabIndex={0}
                  role="group"
                  aria-label={c.label}
                  data-drag-item={c.id}
                  onKeyDown={(event: ReactKeyboardEvent<HTMLDivElement>) => {
                    const last = all.length - 1;
                    const at =
                      event.altKey && event.key === "Home"
                        ? 0
                        : event.altKey && event.key === "End"
                          ? last
                          : event.altKey ||
                              event.ctrlKey ||
                              event.metaKey ||
                              event.shiftKey ||
                              event.nativeEvent.isComposing
                            ? -1
                            : event.key === "ArrowUp"
                              ? i - 1
                              : event.key === "ArrowDown"
                                ? i + 1
                                : -1;
                    if (at < 0 || at > last || at === i) return;
                    event.preventDefault();
                    if (move(i, at)) {
                      requestAnimationFrame(() => {
                        listRef.current
                          ?.querySelector<HTMLElement>(`[data-drag-item="${escapeAttr(c.id)}"]`)
                          ?.focus({ preventScroll: true });
                      });
                    }
                  }}
                >
                  <Checkbox
                    style={{ flex: 1, minWidth: 0 }}
                    label={c.label}
                    checked={c.required || !hidden.has(c.id)}
                    disabled={c.required}
                    onChange={(_, data) => {
                      const next = new Set(hidden);
                      if (data.checked) next.delete(c.id);
                      else next.add(c.id);
                      onChange({ ...value, hidden: [...next] });
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        {showReset && (
          <Button type="button" onClick={() => onChange({})}>
            {t.reset}
          </Button>
        )}
      </PopoverSurface>
    </Popover>
  );
}
export interface ColumnResizeHandleProps {
  /** Column name. */
  label: string;
  /** Current width. */
  width: number;
  /** Receives pixels or undefined to restore the default. */
  onChange: (width: number | undefined) => void;
}
export function ColumnResizeHandle({ label, width, onChange }: ColumnResizeHandleProps) {
  const styles = useStyles();
  const t = useUiStrings();
  const held = useRef<{ x: number; width: number; moved: boolean; dir: number } | null>(null);
  const [active, setActive] = useState(false);
  function begin(event: PointerEvent<HTMLSpanElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = {
      x: event.clientX,
      width,
      moved: false,
      dir: isRtl(event.currentTarget) ? -1 : 1,
    };
    setActive(true);
  }
  function release(event: PointerEvent<HTMLSpanElement>) {
    held.current = null;
    setActive(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function travel(event: PointerEvent<HTMLSpanElement>) {
    const drag = held.current;
    if (!drag) return;
    const delta = (event.clientX - drag.x) * drag.dir;
    if (Math.abs(delta) > 3) drag.moved = true;
    if (!drag.moved) return;
    const next = Math.max(MIN_WIDTH, Math.round(drag.width + delta));
    if (next !== width) onChange(next);
  }
  function keys(event: ReactKeyboardEvent<HTMLSpanElement>) {
    event.stopPropagation();
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const dir = isRtl(event.currentTarget) ? -1 : 1;
      onChange(Math.max(MIN_WIDTH, width + (event.key === "ArrowLeft" ? -8 : 8) * dir));
    } else if (event.key === "Home") {
      event.preventDefault();
      onChange(undefined);
    }
  }
  return (
    <span
      className={mergeClasses(styles.grip, active && styles.gripActive)}
      role="separator"
      aria-orientation="vertical"
      tabIndex={0}
      aria-label={`${t.columns.resize}: ${label}`}
      aria-valuenow={width}
      aria-valuemin={MIN_WIDTH}
      aria-valuetext={`${width}px`}
      data-row-action=""
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => {
        event.stopPropagation();
        onChange(undefined);
      }}
      onPointerDown={begin}
      onPointerMove={travel}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={() => {
        held.current = null;
        setActive(false);
      }}
      onKeyDown={keys}
    >
      <span className={mergeClasses(styles.gripLine, active && styles.gripActiveLine)} />
    </span>
  );
}
