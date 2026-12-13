import { test, expect } from "bun:test";
import { validFilter, nextSort, visibleColumns, type FilterField } from "@siiway/ui-react";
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
