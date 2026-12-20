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
import { useRef, useState, type DragEvent, type KeyboardEvent, type PointerEvent } from "react";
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
export function useColumnReorder(
  columns: ListColumn[],
  value: ColumnLayout,
  onChange: (layout: ColumnLayout) => void,
) {
  const held = useRef<string | null>(null);
  const suppressUntil = useRef(0);
  function move(id: string, target: string) {
    const order = ordered(columns, value).map((column) => column.id);
    const from = order.indexOf(id);
    const to = order.indexOf(target);
    if (from < 0 || to < 0 || from === to) return;
    order.splice(from, 1);
    order.splice(to, 0, id);
    onChange({ ...value, order });
  }
  return (id: string) => ({
    draggable: true,
    tabIndex: 0,
    "data-column-id": id,
    onDragStart(event: DragEvent<HTMLElement>) {
      if ((event.target as Element).closest('[role="separator"],input,select,textarea,a')) {
        event.preventDefault();
        return;
      }
      held.current = id;
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", id);
    },
    onDragOver(event: DragEvent<HTMLElement>) {
      if (!held.current) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
    },
    onDrop(event: DragEvent<HTMLElement>) {
      if (!held.current) return;
      event.preventDefault();
      event.stopPropagation();
      move(held.current, id);
      held.current = null;
      suppressUntil.current = Date.now() + 250;
    },
    onDragEnd() {
      held.current = null;
      suppressUntil.current = Date.now() + 250;
    },
    onClickCapture(event: { preventDefault(): void; stopPropagation(): void }) {
      if (Date.now() >= suppressUntil.current) return;
      event.preventDefault();
      event.stopPropagation();
    },
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if ((event.target as Element).closest('[role="separator"],input,select,textarea,a')) return;
      if (!event.altKey || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      const visible = visibleColumns(columns, value);
      const index = visible.findIndex((column) => column.id === id);
      const target =
        event.key === "Home"
          ? visible[0]
          : event.key === "End"
            ? visible.at(-1)
            : visible[index + (event.key === "ArrowLeft" ? -1 : 1)];
      if (target) move(id, target.id);
    },
  });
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
});
export function ColumnOptions({
  columns,
  value,
  onChange,
  showReset = true,
  label,
}: {
  showReset?: boolean;
  label?: string;
  /** Complete column list. */
  columns: ListColumn[];
  /** User layout. */
  value: ColumnLayout;
  /** Receives a new layout or an empty object on reset. */
  onChange: (layout: ColumnLayout) => void;
}) {
  const t = useUiStrings().columns;
  const styles = useStyles();
  const all = ordered(columns, value);
  const hidden = new Set(Array.isArray(value.hidden) ? value.hidden : []);
  function move(index: number, at: number) {
    const ids = all.map((c) => c.id);
    if (at === index || index < 0 || index >= ids.length || at < 0 || at >= ids.length) return;
    const order = ids.slice();
    const [id] = order.splice(index, 1);
    if (id === undefined) return;
    order.splice(at, 0, id);
    onChange({ ...value, order });
  }
  return (
    <Popover>
      <PopoverTrigger disableButtonEnhancement>
        <Button type="button" icon={<ColumnTripleRegular />}>
          {label ?? t.options}
        </Button>
      </PopoverTrigger>
      <PopoverSurface className={styles.panel}>
        <div className={styles.list}>
          {all.map((c, i) => {
            return (
              <div key={c.id} className={styles.row}>
                <div
                  className={styles.keyTarget}
                  tabIndex={0}
                  role="group"
                  aria-label={c.label}
                  data-drag-item={c.id}
                  onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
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
                    if (at < 0) return;
                    event.preventDefault();
                    move(i, at);
                  }}
                >
                  <Checkbox
                    style={{ flex: 1, minWidth: 0 }}
                    label={c.label}
                    checked={c.required || !hidden.has(c.id)}
                    disabled={c.required}
                    onChange={(_, data) => {
                      if (data.checked) hidden.delete(c.id);
                      else hidden.add(c.id);
                      onChange({ ...value, hidden: [...hidden] });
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
export function ColumnResizeHandle({
  label,
  width,
  onChange,
}: {
  /** Column name. */
  label: string;
  /** Current width. */
  width: number;
  /** Receives pixels or undefined to restore the default. */
  onChange: (width: number | undefined) => void;
}) {
  const styles = useStyles();
  const t = useUiStrings();
  const held = useRef<{ x: number; width: number; moved: boolean } | null>(null);
  const [active, setActive] = useState(false);
  function begin(event: PointerEvent<HTMLSpanElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = { x: event.clientX, width, moved: false };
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
    const delta = event.clientX - drag.x;
    if (Math.abs(delta) > 3) drag.moved = true;
    if (!drag.moved) return;
    const next = Math.max(MIN_WIDTH, Math.round(drag.width + delta));
    if (next !== width) onChange(next);
  }
  function keys(event: KeyboardEvent<HTMLSpanElement>) {
    event.stopPropagation();
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      onChange(Math.max(MIN_WIDTH, width + (event.key === "ArrowLeft" ? -8 : 8)));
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
