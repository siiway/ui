import { test, expect } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Pagination,
  UiProvider,
  validFilter,
  nextSort,
  visibleColumns,
  matchesWildcard,
  type FilterField,
  type PaginationProps,
} from "@siiway/ui-react";
test("wildcards match complete text, literal punctuation and Unicode characters", () => {
  expect(matchesWildcard("Good/模型1", "gooD/*?")).toBe(true);
  expect(matchesWildcard("x.y[2]", "x.y[2]")).toBe(true);
  expect(matchesWildcard("xay2", "x.y[2]")).toBe(false);
  expect(matchesWildcard("abc", "b")).toBe(false);
  expect(matchesWildcard("abc", "**b*c")).toBe(true);
  expect(matchesWildcard("", "*")).toBe(true);
  expect(matchesWildcard("", "?")).toBe(false);
  expect(matchesWildcard("𠮷", "?")).toBe(true);
});

function renderPagination(patch: Partial<PaginationProps> = {}) {
  return renderToStaticMarkup(
    createElement(UiProvider, {
      locale: "en",
      children: createElement(Pagination, {
        page: 2,
        total: 87,
        pageSize: 20,
        onChange: () => {},
        onPageSizeChange: () => {},
        ...patch,
      }),
    }),
  );
}

test("pagination SSR switches hide individual controls without hiding navigation", () => {
  const full = renderPagination();
  for (const label of ["First page", "Last page", "Per page", "Go to page"])
    expect(full).toContain(`aria-label="${label}"`);
  const minimal = renderPagination({
    showSummary: false,
    showPageSize: false,
    showFirstLast: false,
    showJump: false,
  });
  for (const label of ["First page", "Last page", "Per page", "Go to page"])
    expect(minimal).not.toContain(`aria-label="${label}"`);
  expect(minimal).not.toContain("<strong>");
  expect(minimal).toContain('aria-label="Previous"');
  expect(minimal).toContain('aria-label="Next"');
  expect(minimal).toContain("2 / 5");
});

test("pagination SSR respects explicit single-page visibility and standalone first/last controls", () => {
  expect(renderPagination({ page: 1, total: 5 })).not.toContain('aria-label="Previous"');
  expect(renderPagination({ page: 1, total: 5, hideOnSinglePage: true })).not.toContain(
    'aria-label="Previous"',
  );
  const visible = renderPagination({
    page: 1,
    total: 0,
    onPageSizeChange: undefined,
    hideOnSinglePage: false,
    showFirstLast: true,
  });
  expect(visible).toContain("1 / 1");
  expect(visible).toContain('aria-label="First page"');
  expect(visible).toContain('aria-label="Last page"');
  expect(visible).not.toContain('aria-label="Per page"');
  expect(renderPagination({ page: 1, total: 5, onPageSizeChange: undefined })).not.toContain(
    'aria-label="Previous"',
  );
});

test("legacy boolean ne filters stay valid despite narrower new-draft operator choices", () => {
  const fields: FilterField[] = [
    {
      id: "enabled",
      type: "boolean",
      label: "Enabled",
      operators: ["eq"],
      disabledOperators: ["ne"],
    },
  ];
  for (const value of ["true", "false"])
    expect(validFilter(fields, { field: "enabled", operator: "ne", values: [value] })).toBe(true);
  for (const values of [[], ["1"], ["TRUE"], [""], ["true", "false"]])
    expect(validFilter(fields, { field: "enabled", operator: "ne", values })).toBe(false);
});
test("rejects partial, inverted or mismatched filter drafts", () => {
  const fields: FilterField[] = [
    { id: "created", type: "time", label: "Created" },
    { id: "roles", type: "set", label: "Roles" },
  ];
  for (const values of [[], ["2026-02-01"], ["2026-02-01", "2026-01-01"]])
    expect(validFilter(fields, { field: "created", operator: "between", values })).toBe(false);
  expect(validFilter(fields, { field: "roles", operator: "before", values: ["staff"] })).toBe(
    false,
  );
  expect(validFilter(fields, { field: "roles", operator: "all", values: ["staff", "ops"] })).toBe(
    true,
  );
});
test("survives outdated layouts and restores default ordering on the third click", () => {
  const cols = [
    { id: "id", label: "ID", width: 120, required: true },
    { id: "n", label: "Name", width: 160 },
    { id: "new", label: "New", width: 100 },
  ];
  expect(
    visibleColumns(cols, { order: ["gone", "id", "id"], hidden: ["id", "n"], widths: { id: -1 } }),
  ).toEqual([
    { id: "id", label: "ID", required: true, width: 96 },
    { id: "new", label: "New", width: 100 },
  ]);
  const asc = nextSort(undefined, "id");
  expect(asc?.direction).toBe("asc");
  const desc = nextSort(asc, "id");
  expect(desc?.direction).toBe("desc");
  expect(nextSort(desc, "id")).toBeUndefined();
});
