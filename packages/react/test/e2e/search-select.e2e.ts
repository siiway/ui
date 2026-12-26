// SearchSelect, in a real browser: filtering, single and multiple choice,
// removing a chip, clearing, the candidate states (loading, error, no match)
// and picking a choice with the keyboard.

import { afterAll, beforeAll, expect, test as bunTest } from "bun:test";
import { openStorybook, waitFor, type Storybook } from "./harness.js";

// Every case drives a real browser, so give it room beyond Bun's 5 s default.
const test = (name: string, fn: () => Promise<void>) => bunTest(name, fn, 30_000);

const ID = "inputs-searchselect--default";
let book: Storybook & { close(): Promise<void> };

beforeAll(async () => {
  book = await openStorybook();
});
afterAll(async () => {
  await book.close();
});

/** The story's combobox, labelled "City", and a way to open its list. */
function field() {
  const { page } = book;
  const combobox = page.getByRole("combobox", { name: "City" });
  return {
    combobox,
    async open() {
      await combobox.click();
      await page.waitForTimeout(150);
    },
  };
}

test("filters after typing settles, anywhere across labels and keywords", async () => {
  await book.show(ID);
  const { combobox, open } = field();
  await open();
  expect(await book.page.getByRole("option").allInnerTexts()).toEqual(["Shanghai", "Osaka"]);
  // A keyword, not a label: "Japan" only exists in Osaka's keywords.
  await combobox.pressSequentially("japan", { delay: 0 });
  expect(await combobox.inputValue()).toBe("japan");
  expect(await book.page.getByRole("option").count()).toBe(2);
  await waitFor(async () => (await book.page.getByRole("option").count()) === 1, "filter settles");
  expect(await book.page.getByRole("option").allInnerTexts()).toEqual(["Osaka"]);
  // Two words must each occur: "sh" (label) and "china" (keyword) both hit.
  await combobox.fill("sh china");
  await combobox.press("Enter");
  await book.page.getByRole("option", { name: "Shanghai" }).waitFor();
  expect(await book.page.getByRole("option").allInnerTexts()).toEqual(["Shanghai"]);
  // Nothing matches: the caller's noMatch text stands in.
  await combobox.fill("zzz");
  await book.page.getByText("No matches", { exact: true }).waitFor();
  expect(await book.page.getByRole("listbox").innerText()).toBe("No matches");
});

test("single choice fills the field, and focusing or blurring keeps the choice visible", async () => {
  await book.show(ID);
  const { combobox, open } = field();
  await open();
  await book.page.getByRole("option", { name: "Osaka" }).click();
  await combobox.blur();
  await book.page.waitForTimeout(100);
  expect(await combobox.inputValue()).toBe("Osaka");
  await combobox.focus();
  expect(await combobox.inputValue()).toBe("Osaka");
});

test("IME composing Enter does not commit an option prematurely", async () => {
  await book.show(ID);
  const { combobox, open } = field();
  await open();
  await combobox.fill("sh China");
  await book.page.getByRole("option", { name: "Shanghai" }).waitFor();
  await combobox.dispatchEvent("keydown", { key: "Enter", isComposing: true });
  expect(await combobox.inputValue()).toBe("sh China");
  await combobox.press("ArrowDown");
  await combobox.press("Enter");
  await combobox.press("Tab");
  expect(await combobox.inputValue()).toBe("Shanghai");
});

test("multiple choice lists each pick as a chip that can be removed", async () => {
  await book.show(ID, { multiple: true });
  const { page } = book;
  // A multi-select opens a menu of checkable items, not a single-choice listbox.
  await page.getByRole("combobox", { name: "City" }).click();
  await page.waitForTimeout(150);
  await page.getByRole("menuitemcheckbox", { name: "Shanghai" }).click();
  await page.getByRole("menuitemcheckbox", { name: "Osaka" }).click();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  const chips = page.locator('#storybook-root button[aria-label^="Clear:"]');
  expect(await chips.allInnerTexts()).toEqual(["Shanghai", "Osaka"]);
  // A chip's own dismiss button removes just that choice.
  await page.locator('#storybook-root button[aria-label="Clear: Shanghai"]').click();
  await page.waitForTimeout(100);
  expect(await chips.allInnerTexts()).toEqual(["Osaka"]);
});

test("the clear button empties a selection; it is not shown while there is none", async () => {
  await book.show(ID, { multiple: true });
  const { page } = book;
  const clearAll = page.locator('#storybook-root button[aria-label="Clear"]');
  expect(await clearAll.isVisible()).toBe(false);
  await page.getByRole("combobox", { name: "City" }).click();
  await page.waitForTimeout(150);
  await page.getByRole("menuitemcheckbox", { name: "Osaka" }).click();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  expect(await clearAll.isVisible()).toBe(true);
  await clearAll.click();
  await page.waitForTimeout(100);
  expect(await page.locator('#storybook-root button[aria-label^="Clear:"]').count()).toBe(0);
});

test("loading and error read differently from a search with no match", async () => {
  const { page } = book;
  await book.show(ID, { loading: true });
  await field().open();
  expect(await page.getByRole("listbox").innerText()).toBe("Loading");

  await book.show(ID, { error: "Could not load cities" });
  await field().open();
  expect(await page.getByRole("listbox").innerText()).toBe("Could not load cities");
});

test("a choice can be made with the keyboard alone", async () => {
  await book.show(ID);
  const { combobox } = field();
  await combobox.focus();
  await combobox.press("ArrowDown"); // opens the list
  await book.page.waitForTimeout(100);
  await combobox.press("ArrowDown"); // moves to the first choice
  await combobox.press("Enter"); // takes it
  await combobox.blur();
  await book.page.waitForTimeout(100);
  expect(["Shanghai", "Osaka"]).toContain(await combobox.inputValue());
});

test("content width follows option labels and the query without exceeding its cap", async () => {
  await book.show("inputs-searchselect--content-width");
  const { combobox } = field();
  const initial = await combobox.boundingBox();
  expect(initial!.width).toBeLessThan(320);
  await combobox.fill(
    "a very long search query that must stay within the configured maximum width",
  );
  const expanded = await combobox.boundingBox();
  expect(expanded!.width).toBeGreaterThan(initial!.width);
  expect(expanded!.width).toBeLessThanOrEqual(320);
});

test("default width continues to fill its original container", async () => {
  await book.show(ID);
  const { combobox } = field();
  const bounds = await combobox.boundingBox();
  expect(bounds!.width).toBeGreaterThan(320);
});
