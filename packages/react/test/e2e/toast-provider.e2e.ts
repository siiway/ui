// ToastProvider, in a real browser: a notice appears with the app's text, the
// same notice is not stacked twice, and it can be closed by hand.

import { afterAll, beforeAll, expect, test as bunTest } from "bun:test";
import { openStorybook, waitFor, type Storybook } from "./harness.js";

const test = (name: string, fn: () => Promise<void>) => bunTest(name, fn, 30_000);

const ID = "inputs-toastprovider--default";
let book: Storybook & { close(): Promise<void> };

beforeAll(async () => {
  book = await openStorybook();
});
afterAll(async () => {
  await book.close();
});

const toast = () => book.page.getByRole("listitem").filter({ hasText: "Changes saved" });

test("a notice shows the title the app sends", async () => {
  await book.show(ID);
  await book.page.getByRole("button", { name: "Save" }).click();
  await waitFor(async () => (await toast().count()) === 1, "the notice should appear");
  expect(await toast().innerText()).toBe("Changes saved");
  const top = await toast().evaluate((element) => Math.round(element.getBoundingClientRect().top));
  expect(top).toBeGreaterThanOrEqual(88);
});

test("the same notice is not stacked twice, including notices with actions", async () => {
  await book.show(ID);
  const save = book.page.getByRole("button", { name: "Save" });
  await save.click();
  await save.click();
  await save.click();
  await book.page.waitForTimeout(200);
  expect(await book.page.getByRole("listitem").count()).toBe(1);
  expect(await toast().innerText()).toContain("×3");
  const errorWithAction = book.page.getByRole("button", { name: "Error with action" });
  await errorWithAction.click();
  await errorWithAction.click();
  await book.page.waitForTimeout(200);
  const errorToast = book.page.getByRole("listitem").filter({ hasText: "Upload failed" });
  expect(await errorToast.count()).toBe(1);
  expect(await errorToast.innerText()).toContain("×2");
});

test("hover pauses only that notice and leaving resumes the remaining lifetime", async () => {
  await book.show(ID);
  const { page } = book;
  await page.getByRole("button", { name: "Save" }).click();
  await toast().hover();
  await page.waitForTimeout(3200);
  expect(await toast().count()).toBe(1);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(250);
  expect(await toast().count()).toBe(1);
  await toast().waitFor({ state: "detached", timeout: 3600 });
  await page.getByRole("button", { name: "Stack three" }).click();
  expect(await page.getByRole("listitem").count()).toBe(3);
  await toast().waitFor({ state: "detached", timeout: 3600 });
  expect(await page.getByRole("listitem").count()).toBe(2);
});

test("a notice can be closed by hand before it times out", async () => {
  await book.show(ID);
  await book.page.getByRole("button", { name: "Save" }).click();
  await waitFor(async () => (await toast().count()) === 1, "the notice should appear");
  // It lives for seconds (not the instant an `Infinity` duration would give),
  // so a running timer is set rather than none.
  expect(await book.page.locator("[data-timer-status]").count()).toBe(1);
  await toast().getByRole("button", { name: "Close" }).click();
  await waitFor(async () => (await toast().count()) === 0, "closing should dismiss the notice");
});
