// The bordered list used by top-level list pages (apps, teams, domains,
// admin lists): a muted heading row and one grid row per item, its key facts
// in columns. Secondary columns drop away on narrow screens.
//
//   <DataList columns={[{ label: "Name", width: "2fr" }, …]}>
//     {items.map((x) => <DataListRow key={x.id} to={`/x/${x.id}`} cells={[…]} />)}
//   </DataList>
//
// A row with `to` is one link (keyboard, middle-click, new tab) and gets a
// chevron; it must not hold other controls. A row with controls passes
// `onClick` instead and keeps a real link in its first cell.

import {
  makeStyles,
  mergeClasses,
  Skeleton,
  SkeletonItem,
  tokens,
} from "@fluentui/react-components";
import { ChevronRightRegular } from "@fluentui/react-icons";
import { createContext, useContext, type ReactNode } from "react";
import { UiLink } from "../provider/context.js";
import { isRowAction } from "./ColumnOptions.js";

const NARROW = "@media (max-width: 768px)";

export interface DataListColumn {
  /** Heading text; empty for an unlabelled column (actions). */
  label: ReactNode;
  /** CSS grid track, e.g. "minmax(0, 2fr)" or "120px". */
  width: string;
  /** Hidden on narrow screens. */
  secondary?: boolean;
  /** Right-align the column (numbers, actions). */
  end?: boolean;
}

const useStyles = makeStyles({
  frame: {
    borderRadius: tokens.borderRadiusXLarge,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    background: tokens.colorNeutralBackground1,
    // A portrait phone gets no useful columns from a squeezed grid: let the
    // list keep a readable width and scroll sideways instead of flattening
    // cells to a couple of characters.
    overflowX: "auto",
    overflowY: "hidden",
    // Room for the focus ring beside the last column.
    paddingInline: "1px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "var(--cols)",
    gap: "16px",
    alignItems: "center",
    boxSizing: "border-box",
    // What the frame can scroll if the tracks add up to more than it.
    minWidth: "var(--min)",
    [NARROW]: {
      gridTemplateColumns: "var(--cols-narrow)",
      minWidth: "var(--min-narrow)",
      // Two tracks fit without a sideways scroll on a phone.
      gap: "12px",
    },
  },
  head: {
    padding: "10px 16px",
    fontSize: "12px",
    color: tokens.colorNeutralForeground3,
    minHeight: "40px",
  },
  row: {
    minHeight: "56px",
    padding: "10px 16px",
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    color: "inherit",
    textDecorationLine: "none",
  },
  clickable: {
    cursor: "pointer",
    ":hover": { background: tokens.colorNeutralBackground1Hover },
    ":focus-visible": {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: "-2px",
    },
  },
  selected: { background: tokens.colorNeutralBackground1Selected },
  cell: {
    minWidth: 0,
    fontSize: tokens.fontSizeBase300,
    color: tokens.colorNeutralForeground2,
    overflowWrap: "anywhere",
  },
  first: { color: tokens.colorNeutralForeground1 },
  secondary: { [NARROW]: { display: "none" } },
  // Flex alone: a text-align here would leak into controls in the cell
  // (it shoved a Switch knob out of its track).
  end: { display: "flex", justifyContent: "flex-end" },
  chevron: { fontSize: "14px", color: tokens.colorNeutralForeground3 },
});

const ColumnsContext = createContext<DataListColumn[]>([]);

const GAP = 16;
const NARROW_GAP = 12;
const CELL_MIN = 96;
const NAME_MIN = 144;
const CHEVRON = 14;
const ROW_PADDING = 32;
const LIST_MIN = 320;

/** A track's share of the grid's minimum width: a `px` track as it states,
 *  anything else (a proportion, `minmax`) as one cell's minimum, since what it
 *  holds can't be guessed at. */
function trackMin(track: string, cell: number): number {
  const fixed = /^(\d+(?:\.\d+)?)px$/.exec(track.trim());
  return fixed ? Math.max(cell, Number(fixed[1])) : cell;
}

/** The grid's tracks, and the width a row needs before its cells are too
 *  narrow to read: past it the frame scrolls sideways. A first column that
 *  holds only an avatar and a name needs less room than the rest. */
function tracks(columns: DataListColumn[], chevron: boolean, narrow: boolean) {
  const shown = columns.filter((c, i) => i === 0 || !narrow || !c.secondary);
  const cells = shown.reduce(
    (sum, c, i) => sum + trackMin(c.width, i === 0 ? NAME_MIN : CELL_MIN),
    0,
  );
  const tracks = shown.map((c) => c.width);
  if (chevron) tracks.push(`${CHEVRON}px`);
  const gap = narrow ? NARROW_GAP : GAP;
  const gaps = Math.max(0, tracks.length - 1);
  const minWidth = Math.max(LIST_MIN, cells + gap * gaps + ROW_PADDING + (chevron ? CHEVRON : 0));
  return { columns: tracks.join(" "), minWidth: `${minWidth}px` };
}

interface DataListProps {
  /** The columns, in order: `{ label, width, secondary?, end? }`. `width` is a
   *  CSS grid track, e.g. "minmax(0, 2fr)" or "120px". */
  columns: DataListColumn[];
  /** Rows link somewhere: keeps room for their chevron. */
  linked?: boolean;
  /** Replaces the column headings, e.g. a bulk-action bar. */
  head?: ReactNode;
  /** The rows, as `DataListRow`s. */
  children: ReactNode;
  /** Extra styles for the list's frame. */
  className?: string;
}

/** A list with columns, lighter than a table. */
export function DataList({ columns, linked, head, children, className }: DataListProps) {
  const styles = useStyles();
  const wide = tracks(columns, !!linked, false);
  const narrow = tracks(columns, !!linked, true);
  const vars = {
    "--cols": wide.columns,
    "--cols-narrow": narrow.columns,
    "--min": wide.minWidth,
    "--min-narrow": narrow.minWidth,
  } as React.CSSProperties;
  return (
    <ColumnsContext.Provider value={columns}>
      <div className={mergeClasses(styles.frame, className)} style={vars}>
        {head ?? (
          <div className={mergeClasses(styles.grid, styles.head)} aria-hidden>
            {columns.map((c, i) => (
              <span
                key={i}
                className={mergeClasses(
                  i > 0 && c.secondary && styles.secondary,
                  c.end && styles.end,
                )}
              >
                {c.label}
              </span>
            ))}
            {linked && <span />}
          </div>
        )}
        {children}
      </div>
    </ColumnsContext.Provider>
  );
}

interface DataListRowProps {
  /** One node per column, in order. */
  cells: ReactNode[];
  /** The whole row links here and shows a chevron. A linked row mustn't hold
   *  other controls. */
  to?: string;
  /** Router state passed with `to`, e.g. where the page was opened from. */
  state?: unknown;
  /** Called on a click, in place of `to`, e.g. to select the row. A row with
   *  controls uses this and keeps a real link in a cell (`DataListLink`). */
  onClick?: () => void;
  /** Shows the row as selected. */
  selected?: boolean;
}

/** One item in a `DataList`: a cell per column. */
export function DataListRow({ cells, to, state, onClick, selected }: DataListRowProps) {
  const styles = useStyles();
  const columns = useContext(ColumnsContext);
  const className = mergeClasses(
    styles.grid,
    styles.row,
    (to || onClick) && styles.clickable,
    selected && styles.selected,
  );
  const content = (
    <>
      {cells.map((cell, i) => (
        <div
          key={i}
          className={mergeClasses(
            styles.cell,
            i === 0 && styles.first,
            i > 0 && columns[i]?.secondary && styles.secondary,
            columns[i]?.end && styles.end,
          )}
        >
          {cell}
        </div>
      ))}
      {to && <ChevronRightRegular className={styles.chevron} />}
    </>
  );
  if (to)
    return (
      <UiLink to={to} state={state} className={className}>
        {content}
      </UiLink>
    );
  return (
    <div
      className={className}
      onClick={
        onClick
          ? (event) => {
              if (!event.defaultPrevented && !isRowAction(event)) onClick();
            }
          : undefined
      }
    >
      {content}
    </div>
  );
}

const useNameStyles = makeStyles({
  root: { display: "flex", alignItems: "center", gap: "12px", minWidth: 0 },
  text: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 },
  line: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    minWidth: 0,
    flexWrap: "wrap",
  },
  name: {
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
    overflowWrap: "anywhere",
  },
  sub: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

/** First-column content: an icon or avatar, the name, badges, a subtitle. */
export function DataListName({
  icon,
  name,
  badges,
  sub,
}: {
  /** An icon or avatar before the name. */
  icon?: ReactNode;
  /** The item's name. */
  name: ReactNode;
  /** Shown after the name, e.g. a `Badge`. */
  badges?: ReactNode;
  /** A muted line under the name, e.g. an ID. */
  sub?: ReactNode;
}) {
  const styles = useNameStyles();
  return (
    <div className={styles.root}>
      {icon}
      <div className={styles.text}>
        <div className={styles.line}>
          <span className={styles.name}>{name}</span>
          {badges}
        </div>
        {sub && (
          <span className={styles.sub} title={typeof sub === "string" ? sub : undefined}>
            {sub}
          </span>
        )}
      </div>
    </div>
  );
}

/** Placeholder rows in the list's own frame, so nothing moves when the
 *  items arrive. `icon` reserves the first column's avatar. */
export function DataListSkeleton({
  columns,
  linked,
  rows = 4,
  icon,
}: {
  /** The columns of the list it stands in for, headings included. */
  columns: DataListColumn[];
  /** Keeps room for the chevron, as on a linked `DataList`. */
  linked?: boolean;
  /** How many rows to show. */
  rows?: number;
  /** Reserves the first column's avatar, in this shape. */
  icon?: "square" | "circle";
}) {
  const nameStyles = useNameStyles();
  return (
    <Skeleton aria-busy>
      <DataList columns={columns} linked={linked}>
        {Array.from({ length: rows }).map((_, i) => (
          <DataListRow
            key={i}
            cells={columns.map((_, c) => {
              const bar = (
                <SkeletonItem
                  key={c}
                  size={12}
                  style={{ width: c === 0 ? `${40 + (i % 3) * 12}%` : "60%" }}
                />
              );
              return c === 0 && icon ? (
                <div key={c} className={nameStyles.root}>
                  <SkeletonItem shape={icon} size={32} />
                  {bar}
                </div>
              ) : (
                bar
              );
            })}
          />
        ))}
      </DataList>
    </Skeleton>
  );
}

const useLinkStyles = makeStyles({
  link: {
    color: tokens.colorNeutralForeground1,
    textDecorationLine: "none",
    ":hover": { textDecorationLine: "underline" },
    ":focus-visible": {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      borderRadius: "2px",
    },
  },
});

/** The real link inside a row that passes `onClick` (because it holds other
 *  controls), so the row still works with the keyboard, middle-click and
 *  "open in new tab". */
export function DataListLink({
  to,
  state,
  children,
}: {
  /** Where the link goes. */
  to: string;
  /** Router state passed with `to`. */
  state?: unknown;
  /** The link's text. */
  children: ReactNode;
}) {
  const styles = useLinkStyles();
  return (
    <UiLink to={to} state={state} className={styles.link} onClick={(e) => e.stopPropagation()}>
      {children}
    </UiLink>
  );
}
