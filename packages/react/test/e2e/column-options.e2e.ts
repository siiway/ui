// Column resize in the Display options story, in a real browser: dragging an
// edge changes only the column to its left and the following columns move
// together, a column never shrinks below 96px, and Home restores the default.

import { afterAll, beforeAll, expect, test as bunTest } from "bun:test";
import { openStorybook, waitFor, type Storybook } from "./harness.js";

const test = (name: string, fn: () => Promise<void>) => bunTest(name, fn, 30_000);

const STORY = "lists-and-data-columnoptions--default";

let book: Storybook & { close(): Promise<void> };
beforeAll(async () => {
  book = await openStorybook();
});
afterAll(async () => {
  await book.close();
});

const heads = () => book.page.locator("#storybook-root thead th");

async function widths() {
  return heads().evaluateAll((els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().width)),
  );
}

function first(values: number[]): number {
  const value = values[0];
  if (value === undefined) throw new Error("the table should have columns");
  return value;
}

async function lefts() {
  return heads().evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
}

test("dragging an edge resizes the column before it and shifts the rest", async () => {
  await book.show(STORY);
  const before = await widths();
  const leftBefore = await lefts();
  const grip = book.page.locator('#storybook-root [role="separator"]').first();
  const box = (await grip.boundingBox())!;
  await book.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await book.page.mouse.down();
  await book.page.mouse.move(box.x - 60, box.y + box.height / 2, { steps: 10 });
  await book.page.mouse.up();
  const original = first(before);
  await waitFor(async () => first(await widths()) < original, "first column should shrink");
  const after = await widths();
  const leftAfter = await lefts();
  const shift = original - first(after);
  expect(shift).toBeGreaterThan(40);
  expect(after.slice(1)).toEqual(before.slice(1));
  expect(leftAfter.slice(1)).toEqual(leftBefore.slice(1).map((left) => left - shift));
});

test("a column stops at 96px and Home restores its default", async () => {
  await book.show(STORY);
  const before = await widths();
  const grip = book.page.locator('#storybook-root [role="separator"]').first();
  await grip.focus();
  for (let press = 0; press < 40; press++) await book.page.keyboard.press("ArrowLeft");
  await waitFor(async () => first(await widths()) === 96, "column should stop at 96px");
  await grip.focus();
  await book.page.keyboard.press("Home");
  await waitFor(
    async () => first(await widths()) === first(before),
    "Home should restore the default width",
  );
});

async function order() {
  return heads().evaluateAll((elements) =>
    elements.map((element) => element.getAttribute("data-column-id")),
  );
}

test("headers drag horizontally without sorting and keep body columns aligned", async () => {
  await book.show(STORY);
  const before = await order();
  await heads().nth(0).dragTo(heads().nth(2));
  await waitFor(async () => (await order())[2] === before[0], "header should move right");
  expect(await order()).toEqual(["owner", "members", "name", ...before.slice(3)]);
  expect(
    await heads().evaluateAll((elements) =>
      elements.every((element) => element.getAttribute("aria-sort") === "none"),
    ),
  ).toBe(true);
  expect(
    await book.page.locator("#storybook-root tbody tr").first().locator("td").nth(2).textContent(),
  ).toBe("Core Infrastructure");
  await heads().nth(2).dragTo(heads().nth(0));
  await waitFor(async () => (await order())[0] === before[0], "header should move left");
  expect(await order()).toEqual(before);
});

test("Alt arrows reorder a focused header while resize keys only resize", async () => {
  await book.show(STORY);
  const before = await order();
  const header = book.page.locator('#storybook-root th[data-column-id="name"]');
  await header.focus();
  await book.page.keyboard.press("Alt+ArrowRight");
  await waitFor(async () => (await order())[1] === "name", "keyboard should move header right");
  await waitFor(
    async () => header.evaluate((element) => element === document.activeElement),
    "focus should stay on the moved header",
  );
  await book.page.keyboard.press("Alt+Home");
  await waitFor(async () => (await order())[0] === "name", "Alt Home should restore first header");
  const grip = header.locator('[role="separator"]');
  const beforeWidth = first(await widths());
  await grip.focus();
  await book.page.keyboard.press("ArrowRight");
  await waitFor(
    async () => first(await widths()) > beforeWidth,
    "resize arrow should change width",
  );
  expect(await order()).toEqual(before);
  expect(await header.getAttribute("aria-sort")).toBe("none");
  await header.locator("button").click();
  await waitFor(
    async () => (await header.getAttribute("aria-sort")) === "ascending",
    "ordinary click should still sort",
  );
});

test("Escape cancels header dragging without changing order or sorting", async () => {
  await book.show(STORY);
  const before = await order();
  await book.page.evaluate(() => {
    const headers = Array.from(document.querySelectorAll<HTMLElement>("#storybook-root thead th"));
    const source = headers[0]!;
    const target = headers[2]!;
    const dataTransfer = new DataTransfer();
    source.dispatchEvent(
      new DragEvent("dragstart", { bubbles: true, cancelable: true, dataTransfer }),
    );
    const rect = target.getBoundingClientRect();
    target.dispatchEvent(
      new DragEvent("dragover", {
        bubbles: true,
        cancelable: true,
        clientX: rect.left + rect.width * 0.75,
        clientY: rect.top + rect.height / 2,
        dataTransfer,
      }),
    );
  });
  await waitFor(
    async () => (await heads().nth(2).getAttribute("data-drop-side")) === "after",
    "dragover should show drop indicator",
  );
  await book.page.keyboard.press("Escape");
  await waitFor(
    async () => (await heads().nth(2).getAttribute("data-drop-side")) === null,
    "Escape should clear drop indicator",
  );
  await book.page.evaluate(() => {
    const headers = Array.from(document.querySelectorAll<HTMLElement>("#storybook-root thead th"));
    const source = headers[0]!;
    const target = headers[2]!;
    const dataTransfer = new DataTransfer();
    const rect = target.getBoundingClientRect();
    target.dispatchEvent(
      new DragEvent("drop", {
        bubbles: true,
        cancelable: true,
        clientX: rect.left + rect.width * 0.75,
        clientY: rect.top + rect.height / 2,
        dataTransfer,
      }),
    );
    source.dispatchEvent(new DragEvent("dragend", { bubbles: true, dataTransfer }));
  });
  expect(await order()).toEqual(before);
  expect(await heads().first().getAttribute("aria-sort")).toBe("none");
});

test("Display options has no pointer drag handles and retains keyboard order", async () => {
  await book.show(STORY);
  await book.page.getByRole("button", { name: /Display options|显示选项/ }).click();
  const row = book.page.locator('[data-drag-item="owner"]');
  await row.waitFor();
  expect(await row.locator("..").locator(":scope > span").count()).toBe(0);
  await row.focus();
  await book.page.keyboard.press("ArrowUp");
  await waitFor(
    async () => (await order())[0] === "owner",
    "options keyboard order should remain supported",
  );
});
