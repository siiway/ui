import { useState, type ComponentProps } from "react";
import { Badge, Tooltip, makeStyles } from "@fluentui/react-components";
import { ArrowSortDownRegular, ArrowSortUpRegular } from "@fluentui/react-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ColumnOptions,
  ColumnResizeHandle,
  useColumnReorder,
  columnTableStyle,
  visibleColumns,
  nextSort,
  ListSearch,
  Pagination,
  type ColumnLayout,
  type ListSort,
  type LayoutColumn,
} from "@siiway/ui-react";
import { useText } from "../helpers";
import descriptionMd from "./ColumnOptionsDescription.md?raw";

interface Team {
  id: string;
  name: string;
  owner: string;
  members: number;
  projects: number;
  updated: string;
  status: "active" | "paused";
}

const TEAMS: Team[] = [
  {
    id: "infra",
    name: "Core Infrastructure",
    owner: "Ada Lovelace",
    members: 24,
    projects: 6,
    updated: "Aug 18, 2026",
    status: "active",
  },
  {
    id: "design",
    name: "Design Systems",
    owner: "Grace Hopper",
    members: 9,
    projects: 3,
    updated: "Aug 12, 2026",
    status: "active",
  },
  {
    id: "platform",
    name: "Developer Platform",
    owner: "Linus Wang",
    members: 17,
    projects: 5,
    updated: "Jul 30, 2026",
    status: "paused",
  },
  {
    id: "trust",
    name: "Trust & Safety",
    owner: "Margaret Chan",
    members: 12,
    projects: 2,
    updated: "Jul 21, 2026",
    status: "active",
  },
  {
    id: "docs",
    name: "Documentation",
    owner: "Katherine Lee",
    members: 6,
    projects: 4,
    updated: "Jun 29, 2026",
    status: "active",
  },
  {
    id: "growth",
    name: "Growth",
    owner: "Barbara Liskov",
    members: 11,
    projects: 8,
    updated: "Jun 04, 2026",
    status: "paused",
  },
];

const HEAD = {
  position: "relative",
  padding: "8px 12px",
  fontSize: "12px",
  fontWeight: 500,
  lineHeight: "20px",
  color: "var(--colorNeutralForeground2)",
  background: "var(--colorNeutralBackground2)",
  borderBottom: "1px solid var(--colorNeutralStroke2)",
  whiteSpace: "nowrap",
  verticalAlign: "middle",
} as const;

const CELL = {
  padding: "8px 12px",
  fontSize: "13px",
  lineHeight: "20px",
  color: "var(--colorNeutralForeground2)",
  borderBottom: "1px solid var(--colorNeutralStroke3)",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
} as const;

const TOOLBAR = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "8px",
} as const;

const FRAME = {
  overflowX: "auto",
  overscrollBehaviorX: "contain",
  WebkitOverflowScrolling: "touch",
  border: "1px solid var(--colorNeutralStroke2)",
  borderRadius: "8px",
} as const;

const TABLE = {
  borderCollapse: "collapse",
  fontSize: "13px",
} as const;

const useStyles = makeStyles({
  header: {
    "&:hover [data-sort-arrow]": { opacity: 1 },
    "&:focus-within [data-sort-arrow]": { opacity: 1 },
    "&[aria-sort='ascending'] [data-sort-arrow]": { opacity: 1 },
    "&[aria-sort='descending'] [data-sort-arrow]": { opacity: 1 },
  },
  sortArrow: {
    flexShrink: 0,
    opacity: 0,
    transitionProperty: "opacity",
    transitionDuration: "120ms",
    transitionTimingFunction: "ease",
    "@media (prefers-reduced-motion: reduce)": {
      transitionDuration: "0ms",
    },
  },
});

type ExampleProps = ComponentProps<typeof ColumnOptions> & {
  showSummary?: boolean;
  showPageSize?: boolean;
  showJump?: boolean;
  showFirstLast?: boolean;
  hideOnSinglePage?: boolean;
};
export const Default: StoryObj<ExampleProps> = {
  args: {
    showSummary: true,
    showPageSize: true,
    showJump: true,
    showFirstLast: true,
    hideOnSinglePage: true,
    showReset: true,
  },
  render: function Default({
    showSummary,
    showPageSize,
    showJump,
    showFirstLast,
    hideOnSinglePage,
    ...args
  }) {
    const t = useText();
    const styles = useStyles();
    const [layout, setLayout] = useState<ColumnLayout>({});
    const [sort, setSort] = useState<ListSort>();
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);
    const [size, setSize] = useState(25);
    const columns: LayoutColumn[] = args.columns ?? [
      { id: "name", label: t("Team", "团队"), width: 200, required: true },
      { id: "owner", label: t("Owner", "所有者"), width: 168 },
      { id: "members", label: t("Members", "成员"), width: 96 },
      { id: "projects", label: t("Projects", "项目"), width: 96 },
      { id: "updated", label: t("Updated", "更新时间"), width: 136 },
      { id: "status", label: t("Status", "状态"), width: 104 },
    ];
    const kept = visibleColumns(columns, layout);
    const reorderColumn = useColumnReorder(columns, layout, setLayout);
    const rows = TEAMS.filter((team) =>
      `${team.name} ${team.owner}`.toLowerCase().includes(query.trim().toLowerCase()),
    ).sort((left, right) => {
      if (!sort) return 0;
      const order = compare(left[sort.id as keyof Team], right[sort.id as keyof Team]);
      return sort.direction === "asc" ? order : -order;
    });
    const cell = (team: Team, id: string) => {
      if (id === "name") return team.name;
      if (id === "owner") return team.owner;
      if (id === "members") return String(team.members);
      if (id === "projects") return String(team.projects);
      if (id === "updated") return team.updated;
      return team.status === "active" ? t("Active", "活跃") : t("Paused", "暂停");
    };
    const setWidth = (id: string, width: number | undefined) => {
      const widths = { ...layout.widths };
      if (width === undefined) delete widths[id];
      else widths[id] = width;
      setLayout({ ...layout, widths });
    };
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxWidth: "100%" }}>
        <div style={TOOLBAR}>
          <ListSearch
            value={query}
            placeholder={t("Search teams", "搜索团队")}
            onChange={(value) => {
              setQuery(value);
              setPage(1);
            }}
          />
          <ColumnOptions {...args} columns={columns} value={layout} onChange={setLayout} />
        </div>
        <div style={FRAME}>
          <table aria-label={t("Teams", "团队")} style={{ ...TABLE, ...columnTableStyle(kept) }}>
            <colgroup>
              {kept.map((column) => (
                <col key={column.id} style={{ width: column.width }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {kept.map((column) => {
                  const direction = sort?.id === column.id ? sort.direction : undefined;
                  const end = column.id === "members" || column.id === "projects";
                  const Arrow = direction === "asc" ? ArrowSortUpRegular : ArrowSortDownRegular;
                  return (
                    <th
                      key={column.id}
                      {...reorderColumn(column.id, styles.header)}
                      scope="col"
                      aria-sort={
                        direction === "asc"
                          ? "ascending"
                          : direction === "desc"
                            ? "descending"
                            : "none"
                      }
                      style={{ ...HEAD, textAlign: end ? "end" : "start" }}
                    >
                      <button
                        type="button"
                        onClick={() => setSort(nextSort(sort, column.id))}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          maxWidth: "100%",
                          padding: "0 16px 0 0",
                          border: 0,
                          background: "none",
                          font: "inherit",
                          color: "inherit",
                          cursor: "pointer",
                        }}
                      >
                        <span
                          title={column.label}
                          style={{ overflow: "hidden", textOverflow: "ellipsis" }}
                        >
                          {column.label}
                        </span>
                        <Arrow className={styles.sortArrow} data-sort-arrow="" fontSize={12} />
                      </button>
                      <ColumnResizeHandle
                        label={column.label}
                        width={column.width}
                        onChange={(width) => setWidth(column.id, width)}
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((team) => (
                <tr key={team.id}>
                  {kept.map((column) => {
                    const end = column.id === "members" || column.id === "projects";
                    return (
                      <td
                        key={column.id}
                        style={{
                          ...CELL,
                          textAlign: end ? "end" : "start",
                          fontVariantNumeric: end ? "tabular-nums" : "normal",
                          color:
                            column.id === "name" ? "var(--colorNeutralForeground1)" : CELL.color,
                          fontWeight: column.id === "name" ? 500 : 400,
                        }}
                      >
                        {column.id === "status" ? (
                          <Badge
                            appearance="tint"
                            color={team.status === "active" ? "success" : "warning"}
                          >
                            {cell(team, column.id)}
                          </Badge>
                        ) : (
                          <Tooltip relationship="description" content={cell(team, column.id)}>
                            <span
                              style={{
                                display: "block",
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {cell(team, column.id)}
                            </span>
                          </Tooltip>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td
                    colSpan={kept.length}
                    style={{ ...CELL, padding: "32px 12px", textAlign: "center" }}
                  >
                    {t("No teams match this search.", "没有匹配的团队。")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          {...{ showSummary, showPageSize, showJump, showFirstLast, hideOnSinglePage }}
          page={page}
          total={rows.length}
          pageSize={size}
          onChange={setPage}
          onPageSizeChange={setSize}
        />
      </div>
    );
  },
};
function compare(left: Team[keyof Team], right: Team[keyof Team]): number {
  if (typeof left === "number" && typeof right === "number") return left - right;
  return String(left).localeCompare(String(right));
}
export default {
  title: "Lists and data/ColumnOptions",
  component: ColumnOptions,
  subcomponents: { ColumnResizeHandle, Pagination },
  argTypes: { value: { control: false }, onChange: { control: false } },
  parameters: { docs: { description: { component: descriptionMd } } },
} satisfies Meta<ExampleProps>;
