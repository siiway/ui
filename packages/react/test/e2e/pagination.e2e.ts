// Pagination, in a real browser (shown under the DataList story, which wires
// page size): the range label, previous/next, first/last, jump-to-page and its
// clamping, and changing the page size.

import { afterAll, beforeAll, expect, test as bunTest } from "bun:test";
import { openStorybook, type Storybook } from "./harness.js";

const test = (name: string, fn: () => Promise<void>) => bunTest(name, fn, 30_000);

const ID = "lists-and-data-datalist--default";
let book: Storybook & { close(): Promise<void> };

beforeAll(async () => {
  book = await openStorybook();
});
afterAll(async () => {
  await book.close();
});

/** The pager's range line, e.g. "Showing 26–50 of 87 (Page 2 of 4)". */
async function range() {
  const text = await book.page.locator("#storybook-root").innerText();
  return text.match(/Showing[^\n]*/)?.[0] ?? "";
}

const button = (name: string) => book.page.getByRole("button", { name });
const jump = () => book.page.getByLabel("Go to page");

test("a single page hides pagination by default", async () => {
  await book.show("lists-and-data-columnoptions--default");
  expect(await button("Next").count()).toBe(0);
});

test("a compact column list can omit the summary and optional navigation", async () => {
  await book.show("lists-and-data-columnoptions--default", {
    hideOnSinglePage: false,
    showSummary: false,
    showJump: false,
    showFirstLast: false,
    showPageSize: false,
  });
  expect(await range()).toBe("");
  expect(await jump().count()).toBe(0);
  expect(await button("First page").count()).toBe(0);
  expect(await book.page.getByRole("combobox").count()).toBe(0);
  expect(await button("Next").count()).toBe(1);
});

test("opens on the first page with the range, and Previous and First disabled", async () => {
  await book.show(ID);
  expect(await range()).toBe("Showing 1–25 of 87 (Page 1 of 4)");
  expect(await book.page.locator("#storybook-root strong").allTextContents()).toEqual([
    "1",
    "25",
    "87",
    "1",
    "4",
  ]);
  expect(await button("Previous").isDisabled()).toBe(true);
  expect(await button("First page").isDisabled()).toBe(true);
  expect(await button("Next").isDisabled()).toBe(false);
});

test("Next, Last and First move between pages and disable at the ends", async () => {
  await book.show(ID);
  await button("Next").click();
  expect(await range()).toBe("Showing 26–50 of 87 (Page 2 of 4)");
  await button("Last page").click();
  expect(await range()).toBe("Showing 76–87 of 87 (Page 4 of 4)");
  expect(await button("Next").isDisabled()).toBe(true);
  expect(await button("Last page").isDisabled()).toBe(true);
  await button("First page").click();
  expect(await range()).toBe("Showing 1–25 of 87 (Page 1 of 4)");
});

test("jumping to a page, and clamping a number outside the range", async () => {
  await book.show(ID);
  await jump().fill("3");
  await jump().press("Enter");
  expect(await range()).toBe("Showing 51–75 of 87 (Page 3 of 4)");
  // Past the end lands on the last page; zero lands on the first.
  await jump().fill("99");
  await jump().press("Enter");
  expect(await range()).toBe("Showing 76–87 of 87 (Page 4 of 4)");
  await jump().fill("0");
  await jump().press("Enter");
  expect(await range()).toBe("Showing 1–25 of 87 (Page 1 of 4)");
});

test("a new page size recounts the pages and returns to the first", async () => {
  await book.show(ID);
  await button("Next").click();
  expect(await range()).toBe("Showing 26–50 of 87 (Page 2 of 4)");
  await book.page.getByLabel("Per page").click();
  await book.page.getByRole("option", { name: "10", exact: true }).click();
  expect(await range()).toBe("Showing 1–10 of 87 (Page 1 of 9)");
});
