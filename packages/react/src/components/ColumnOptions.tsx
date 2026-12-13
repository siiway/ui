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
import { ColumnTripleRegular, ReOrderDotsVerticalRegular } from "@fluentui/react-icons";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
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
const STILL = "@media (prefers-reduced-motion: reduce)";
const EASE = "cubic-bezier(0.33, 1, 0.68, 1)";
// The middle of every row, in page order: the list is measured as a drag
// begins, so a lifted row can travel in its own layer while the rest step
// aside by a row's height.
function rowCenters(list: HTMLElement | null): number[] {
  return list
    ? Array.from(list.children, (row) => {
        const box = row.getBoundingClientRect();
        return box.top + box.height / 2;
      })
    : [];
}
function rowPitch(centers: number[]): number {
  for (let i = 1; i < centers.length; i += 1) {
    const pitch = (centers[i] ?? 0) - (centers[i - 1] ?? 0);
    if (pitch > 0) return pitch;
  }
  return 0;
}
// Where the row lifted from `index`, dragged `dy` pixels, belongs now.
function dropIndex(centers: number[], pitch: number, index: number, dy: number): number {
  const own = centers[index];
  if (own === undefined || !pitch) return index;
  const reach = Math.round(dy / pitch);
  const ahead = centers.length - 1 - index;
  return Math.max(0, index + Math.max(-index, Math.min(ahead, reach)));
}
// How far a row that isn't lifted steps aside to leave room for it.
function shift(isMoving: boolean, from: number, index: number, to: number, pitch: number): number {
  if (isMoving || from < 0 || to < 0 || to === from) return 0;
  if (from < to && index > from && index <= to) return -pitch;
  if (from > to && index >= to && index < from) return pitch;
  return 0;
}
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
  handle: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    paddingInline: tokens.spacingHorizontalXS,
    color: tokens.colorNeutralForeground4,
    cursor: "grab",
    touchAction: "none",
    userSelect: "none",
    WebkitUserSelect: "none",
    WebkitTouchCallout: "none",
    transitionProperty: "color",
    transitionDuration: "150ms",
    ":hover": { color: tokens.colorNeutralForeground2 },
    [STILL]: { transitionDuration: "0s" },
  },
  handleActive: { cursor: "grabbing" },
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
}: {
  /** Complete column list. */
  columns: ListColumn[];
  /** User layout. */
  value: ColumnLayout;
  /** Receives a new layout or an empty object on reset. */
  onChange: (layout: ColumnLayout) => void;
}) {
  const t = useUiStrings().columns;
  const styles = useStyles();
  const list = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{
    id: string;
    start: number;
    dy: number;
    centers: number[];
    pitch: number;
  }>();
  const all = ordered(columns, value);
  const from = drag ? all.findIndex((c) => c.id === drag.id) : -1;
  const to = drag && from >= 0 ? dropIndex(drag.centers, drag.pitch, from, drag.dy) : -1;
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
  function grab(event: PointerEvent<HTMLSpanElement>, id: string) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.parentElement
      ?.querySelector<HTMLElement>("[data-drag-item]")
      ?.focus({ preventScroll: true });
    list.current?.setPointerCapture(event.pointerId);
    const centers = rowCenters(list.current);
    setDrag({ id, start: event.clientY, dy: 0, centers, pitch: rowPitch(centers) });
  }
  function follow(event: PointerEvent<HTMLDivElement>) {
    if (!drag || !list.current?.hasPointerCapture(event.pointerId)) return;
    setDrag({ ...drag, dy: event.clientY - drag.start });
  }
  function drop(keep: boolean) {
    const current = drag;
    setDrag(undefined);
    const index = all.findIndex((c) => c.id === current?.id);
    if (current && keep && index >= 0)
      move(index, dropIndex(current.centers, current.pitch, index, current.dy));
  }
  return (
    <Popover>
      <PopoverTrigger disableButtonEnhancement>
        <Button type="button" icon={<ColumnTripleRegular />}>
          {t.options}
        </Button>
      </PopoverTrigger>
      <PopoverSurface className={styles.panel}>
        <div
          className={styles.list}
          ref={list}
          onPointerMove={follow}
          onPointerUp={() => drop(true)}
          onPointerCancel={() => drop(false)}
          onLostPointerCapture={() => drop(false)}
        >
          {all.map((c, i) => {
            const moving = drag?.id === c.id;
            const dy = moving ? (drag?.dy ?? 0) : shift(moving, from, i, to, drag?.pitch ?? 0);
            return (
              <div
                key={c.id}
                className={styles.row}
                style={{
                  transform: `translateY(${dy}px)`,
                  willChange: moving ? "transform" : undefined,
                  transitionProperty: drag && !moving ? "transform" : "none",
                  transitionTimingFunction: EASE,
                  backgroundColor: moving
                    ? tokens.colorNeutralBackground1
                    : i === to
                      ? tokens.colorSubtleBackgroundHover
                      : undefined,
                  boxShadow: moving ? tokens.shadow16 : undefined,
                  zIndex: moving ? 1 : undefined,
                }}
              >
                <span
                  className={mergeClasses(styles.handle, moving && styles.handleActive)}
                  aria-hidden="true"
                  onPointerDown={(event) => grab(event, c.id)}
                >
                  <ReOrderDotsVerticalRegular />
                </span>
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
        <Button type="button" onClick={() => onChange({})}>
          {t.reset}
        </Button>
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
