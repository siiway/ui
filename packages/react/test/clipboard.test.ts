import { afterEach, expect, spyOn, test } from "bun:test";
import { writeClipboard } from "../src/hooks/clipboard.js";
import { useCopy } from "../src/hooks/useCopy.js";
import { renderToString } from "react-dom/server";
import { createElement } from "react";

afterEach(() => {
  console.warn = warn;
});

const warn = console.warn;

function environment(
  options: { modern?: () => Promise<void>; result?: boolean; throwing?: boolean } = {},
) {
  const calls: string[] = [];
  const range = { cloneRange: () => range };
  const selection = {
    rangeCount: 1,
    getRangeAt: () => range,
    removeAllRanges: () => calls.push("clear"),
    addRange: () => calls.push("restore-range"),
  };
  const textarea = {
    value: "",
    readOnly: false,
    tabIndex: 0,
    style: { cssText: "" },
    focus: () => calls.push("focus-copy"),
    select: () => calls.push("select"),
    setSelectionRange: () => {},
    remove: () => calls.push("remove"),
  };
  const active = {
    isConnected: true,
    selectionStart: 2,
    selectionEnd: 4,
    selectionDirection: "backward",
    closest: () => ({ appendChild: () => calls.push("dialog") }),
    focus: () => calls.push("restore-focus"),
    setSelectionRange: (start: number, end: number, direction: string) =>
      calls.push(`${start}:${end}:${direction}`),
  };
  const doc = {
    defaultView: {
      navigator: { clipboard: options.modern ? { writeText: options.modern } : undefined },
    },
    body: {},
    activeElement: active,
    getSelection: () => selection,
    createElement: () => textarea,
    execCommand: () => {
      calls.push("copy");
      if (options.throwing) throw new Error("SECRET");
      return options.result ?? true;
    },
  } as unknown as Document;
  return { doc, calls, textarea };
}

test("modern clipboard does not mutate focus or selection", async () => {
  let written = "";
  const { doc, calls } = environment({
    modern: async () => {
      written = "value";
    },
  });
  await writeClipboard("value", doc);
  expect(written).toBe("value");
  expect(calls).toEqual([]);
});

test("HTTP fallback stays in the dialog and restores input and document selections", async () => {
  const { doc, calls, textarea } = environment();
  await writeClipboard("value", doc);
  expect(textarea.value).toBe("value");
  expect(calls).toEqual([
    "dialog",
    "focus-copy",
    "select",
    "copy",
    "remove",
    "restore-focus",
    "clear",
    "restore-range",
    "2:4:backward",
  ]);
});

test("denied modern clipboard falls back", async () => {
  const { doc, calls } = environment({
    modern: async () => {
      throw new Error("SECRET");
    },
  });
  await writeClipboard("SECRET", doc);
  expect(calls).toContain("copy");
});

test("fallback failures clean up and log only safe diagnostics", async () => {
  const log = spyOn(console, "warn").mockImplementation(() => {});
  for (const options of [{ result: false }, { throwing: true }]) {
    const { doc, calls } = environment(options);
    await expect(writeClipboard("SECRET", doc)).rejects.toThrow();
    expect(calls).toContain("remove");
    expect(calls).toContain("restore-focus");
  }
  expect(log.mock.calls).toEqual([
    ["[SiiWay UI] copy failed: fallback-rejected"],
    ["[SiiWay UI] copy failed: fallback-error"],
  ]);
});

test("missing DOM and clipboard fail without disclosing content", async () => {
  const log = spyOn(console, "warn").mockImplementation(() => {});
  await expect(
    writeClipboard("SECRET", { defaultView: { navigator: {} } } as Document),
  ).rejects.toThrow("clipboard-unavailable");
  expect(log.mock.calls).toEqual([["[SiiWay UI] copy failed: clipboard-unavailable"]]);
});

test("SSR can render the copy hook and safely report a throwing text producer", async () => {
  const log = spyOn(console, "warn").mockImplementation(() => {});
  let copy!: ReturnType<typeof useCopy>["copy"];
  function Probe() {
    copy = useCopy(0).copy;
    return null;
  }
  expect(renderToString(createElement(Probe))).toBe("");
  expect(
    await copy(() => {
      throw new Error("SECRET");
    }),
  ).toBe("failed");
  expect(log.mock.calls).toEqual([["[SiiWay UI] copy failed: text-unavailable"]]);
});
