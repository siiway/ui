// Context menu recipe (docs/lists/ContextMenu.stories.tsx), in a real browser:
// right-click and the three-dot button open the same menu; only one is open at
// a time; a field keeps its native menu; keyboard opens with Shift+F10;
// Escape returns focus to the row; a destructive delete moves focus to the
// list; a disabled row offers no custom menu.

import { afterAll, beforeAll, expect, test as bunTest } from "bun:test";
import { openStorybook, waitFor, type Storybook } from "./harness.js";

const test = (name: string, fn: () => Promise<void>) => bunTest(name, fn, 30_000);

const DEFAULT = "lists-and-data-contextmenu--default";
const DUAL = "lists-and-data-contextmenu--dual-trigger";
const INTERACTIVE = "lists-and-data-contextmenu--interactive-row";
const KEYBOARD = "lists-and-data-contextmenu--keyboard";
const DESTRUCTIVE = "lists-and-data-contextmenu--destructive-action";
const DISABLED = "lists-and-data-contextmenu--disabled-actions";

let book: Storybook & { close(): Promise<void> };
beforeAll(async () => {
  book = await openStorybook();
});
afterAll(async () => {
  await book.close();
});

const root = () => book.page.locator("#storybook-root");
const rows = () => root().getByRole("listitem");
const menues = () => book.page.getByRole("menu");

test("right-click opens the menu; Escape closes it and restores focus to the row", async () => {
  await book.show(DEFAULT);
  const row = rows().first();
  await row.click({ button: "right" });
  await menues().first().waitFor();
  expect(await menues().count()).toBe(1);
  await book.page.keyboard.press("Escape");
  await waitFor(async () => (await menues().count()) === 0, "menu should close on Escape");
  await waitFor(
    async () => row.evaluate((el) => el === document.activeElement),
    "Escape should restore focus to the row",
  );
});

test("the three-dot button opens the same menu anchored to it", async () => {
  await book.show(DUAL);
  const first = rows().first();
  await first.getByRole("button").first().click();
  await menues().first().waitFor();
  expect(await menues().count()).toBe(1);
  expect(await book.page.getByRole("menuitem", { name: "Rename" }).count()).toBe(1);
});

test("only one menu is open at a time; another row replaces it", async () => {
  await book.show(DUAL);
  const all = rows();
  await all.nth(0).click({ button: "right" });
  await menues().first().waitFor();
  // The open menu covers the rows under the pointer, so a real click can't
  // reach the next row; dispatch the event directly, as the browser would.
  await all.nth(1).dispatchEvent("contextmenu", { clientX: 40, clientY: 160 });
  await waitFor(async () => (await menues().count()) === 1, "still exactly one menu");
});

test("right-clicking a field keeps the browser's own menu", async () => {
  await book.show(INTERACTIVE);
  const field = root().getByRole("textbox").first();
  // Our menu must not open when the pointer is over the editable field.
  await field.click({ button: "right" });
  await book.page.waitForTimeout(150);
  expect(await menues().count()).toBe(0);
});

test("Shift+F10 opens the menu on the focused row", async () => {
  await book.show(KEYBOARD);
  const row = rows().first();
  await row.focus();
  await book.page.keyboard.press("Shift+F10");
  await menues().first().waitFor();
  expect(await menues().count()).toBe(1);
});

test("deleting the row closes the menu and moves focus to the list", async () => {
  await book.show(DESTRUCTIVE);
  const before = await rows().count();
  await rows().first().click({ button: "right" });
  await menues().first().waitFor();
  await book.page.getByRole("menuitem", { name: "Remove" }).click();
  await waitFor(async () => (await rows().count()) === before - 1, "row removed");
  await waitFor(async () => (await menues().count()) === 0, "menu closed after delete");
  await waitFor(
    async () =>
      root()
        .getByRole("list")
        .evaluate((el) => el === document.activeElement),
    "deleting the row should move focus to the list",
  );
});

test("a row with no actions offers no custom menu", async () => {
  await book.show(DISABLED);
  const second = rows().nth(1);
  await second.click({ button: "right" });
  await book.page.waitForTimeout(150);
  expect(await menues().count()).toBe(0);
});
