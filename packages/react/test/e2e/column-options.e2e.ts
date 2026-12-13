// Column resize in the Display options story, in a real browser: dragging an
// edge changes only the column to its left and the following columns move
// together, a column never shrinks below 96px, and Home restores the default.

import { afterAll, beforeAll, expect, test as bunTest } from "bun:test";
import { openStorybook, waitFor, type Storybook } from "./harness.js";

const test = (name: string, fn: () => Promise<void>) => bunTest(name, fn, 30_000);

const STORY = "lists-columnoptions--default";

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
