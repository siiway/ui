import { en } from "./en.js";
import type { UiLocale, UiStrings } from "./types.js";
import { zh } from "./zh.js";

export type { UiLocale, UiStrings } from "./types.js";

/** Partial overrides for `UiStrings`, including individual nested column/filter keys. */
export type UiStringOverrides = Omit<Partial<UiStrings>, "columns" | "filter" | "durationUnits"> & {
  columns?: Partial<UiStrings["columns"]>;
  filter?: Omit<Partial<UiStrings["filter"]>, "ops"> & {
    ops?: Partial<UiStrings["filter"]["ops"]>;
  };
  durationUnits?: Partial<UiStrings["durationUnits"]>;
};

export const UI_STRINGS: Record<UiLocale, UiStrings> = { en, zh };

/**
 * The library locale for a BCP-47 tag: any `zh` tag (`zh`, `zh-CN`,
 * `zh-Hans-CN`) is `zh`, everything else is `en`.
 */
export function uiLocale(locale: string | null | undefined): UiLocale {
  return locale?.trim().toLowerCase().split(/[-_]/)[0] === "zh" ? "zh" : "en";
}

/** The strings for a BCP-47 tag, with any of them replaced by `overrides`. */
export function pickStrings(
  locale: string | null | undefined,
  overrides?: UiStringOverrides,
): UiStrings {
  const base = UI_STRINGS[uiLocale(locale)];
  if (!overrides) return base;
  return {
    ...base,
    ...overrides,
    columns: overrides.columns ? { ...base.columns, ...overrides.columns } : base.columns,
    filter: overrides.filter
      ? {
          ...base.filter,
          ...overrides.filter,
          ops: overrides.filter.ops
            ? { ...base.filter.ops, ...overrides.filter.ops }
            : base.filter.ops,
        }
      : base.filter,
    durationUnits: overrides.durationUnits
      ? { ...base.durationUnits, ...overrides.durationUnits }
      : base.durationUnits,
  };
}
