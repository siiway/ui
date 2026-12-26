import { describe, expect, test } from "bun:test";
import { UI_STRINGS, pickStrings, uiLocale, type UiStrings } from "../src/index.js";

describe("uiLocale", () => {
  test("maps every zh tag to zh", () => {
    for (const tag of ["zh", "zh-CN", "zh-Hans", "zh-Hant-TW", "zh_CN", "ZH-cn"]) {
      expect(uiLocale(tag)).toBe("zh");
    }
  });

  test("maps everything else to en", () => {
    for (const tag of ["en", "en-US", "ja", "zhx", "", null, undefined]) {
      expect(uiLocale(tag)).toBe("en");
    }
  });
});

describe("pickStrings", () => {
  test("returns the locale's strings", () => {
    expect(pickStrings("zh-CN").copy).toBe("复制");
    expect(pickStrings("en-US").copy).toBe("Copy");
  });

  test("applies overrides", () => {
    const strings = pickStrings("en", {
      copy: "Copy ID",
      columns: { options: "Columns" },
      filter: { add: "New filter", ops: { eq: "is" } },
    });
    expect(strings.copy).toBe("Copy ID");
    expect(strings.close).toBe("Close");
    expect(strings.columns.options).toBe("Columns");
    expect(strings.columns.reset).toBe("Reset columns");
    expect(strings.filter.add).toBe("New filter");
    expect(strings.filter.clearAll).toBe("Clear all");
    expect(strings.filter.ops.eq).toBe("is");
    expect(strings.filter.ops.ne).toBe("does not equal");
    expect(UI_STRINGS.en.copy).toBe("Copy");
    expect(UI_STRINGS.en.filter.ops.eq).toBe("equals");
  });

  test("pluralizes and fills in values", () => {
    expect(pickStrings("en").totalItems(1)).toBe("1 item");
    expect(pickStrings("en").totalItems(3)).toBe("3 items");
    expect(pickStrings("zh").totalItems(3)).toBe("共 3 项");
    expect(pickStrings("en").pageOf(2, 7)).toBe("2 / 7");
  });
});

test("no locale has an empty string", () => {
  function check(key: string, value: unknown) {
    if (value && typeof value === "object") {
      const entries = Object.entries(value);
      expect(entries.length, key).toBeGreaterThan(0);
      for (const [child, text] of entries) check(`${key}.${child}`, text);
      return;
    }
    const text = typeof value === "function" ? value(1, 1, 1, 1, 1) : value;
    expect(typeof text === "string" && text.trim() !== "", key).toBe(true);
  }
  for (const strings of Object.values(UI_STRINGS)) {
    for (const [key, value] of Object.entries(strings) as [keyof UiStrings, unknown][]) {
      check(key, value);
    }
  }
});
