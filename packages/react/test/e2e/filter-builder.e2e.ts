import { expect, test } from "bun:test";
import type { Locator, Page } from "playwright";
import { openStorybook } from "./harness.js";

async function addTextFilter(root: Locator, page: Page, value: string) {
  await root.getByRole("button", { name: /Add filter/ }).click();
  await page.getByRole("option", { name: "Keyword", exact: true }).click();
  await page.getByRole("option", { name: "contains", exact: true }).click();
  await root.getByRole("textbox", { name: "Value", exact: true }).fill(value);
  await root.getByRole("button", { name: "Apply", exact: true }).click();
}

test("draft selectors have no clear buttons; cancel and applied deletion still work", async () => {
  const book = await openStorybook();
  try {
    await book.show("lists-and-data-filterbuilder--default");
    const page = book.page;
    const root = page.locator("#storybook-root");
    await root.getByRole("button", { name: /Add filter/ }).click();
    await page.getByRole("option", { name: "Keyword", exact: true }).click();
    await page.getByRole("option", { name: "contains", exact: true }).click();
    expect(await root.getByRole("button", { name: "Clear", exact: true }).count()).toBe(0);
    await root.getByRole("button", { name: "Cancel", exact: true }).click();
    expect(await root.getByRole("combobox").count()).toBe(0);
    await root.getByRole("button", { name: /Add filter/ }).click();
    await page.getByRole("option", { name: "Keyword", exact: true }).click();
    await page.getByRole("option", { name: "contains", exact: true }).click();
    await root.getByRole("textbox", { name: "Value", exact: true }).fill("hello");
    await root.getByRole("button", { name: "Apply", exact: true }).click();
    await root.getByRole("button", { name: /Clear: Keyword/ }).click();
    expect(await root.getByRole("button", { name: /Clear: Keyword/ }).count()).toBe(0);
  } finally {
    await book.close();
  }
}, 30_000);

test("field operator overrides and disabled defaults are respected", async () => {
  const book = await openStorybook();
  try {
    await book.show("lists-and-data-filterbuilder--configured");
    const page = book.page;
    const root = page.locator("#storybook-root");
    await root.getByRole("button", { name: /Add filter/ }).click();
    await page.getByRole("option", { name: "Exact name", exact: true }).click();
    expect(await page.getByRole("option").allInnerTexts()).toEqual(["equals", "wildcard"]);
    await root.getByRole("button", { name: "Cancel", exact: true }).click();
    await root.getByRole("button", { name: /Add filter/ }).click();
    await page.getByRole("option", { name: "Name", exact: true }).click();
    const labels = await page.getByRole("option").allInnerTexts();
    expect(labels).toContain("is empty");
    expect(labels).not.toContain("does not contain");
  } finally {
    await book.close();
  }
}, 30_000);

test("legacy empty text conditions can still be applied", async () => {
  const book = await openStorybook();
  try {
    await book.show("lists-and-data-filterbuilder--legacy-empty");
    const root = book.page.locator("#storybook-root");
    await root.getByRole("button", { name: "Keyword is empty", exact: true }).click();
    expect(await root.getByRole("button", { name: "Apply", exact: true }).isEnabled()).toBe(true);
    await root.getByRole("button", { name: "Apply", exact: true }).click();
    expect(await root.getByRole("button", { name: "Keyword is empty", exact: true }).count()).toBe(
      1,
    );
  } finally {
    await book.close();
  }
}, 30_000);

test("editing one condition hides only its chip; cancel restores and apply replaces in place", async () => {
  const book = await openStorybook();
  try {
    await book.show("lists-and-data-filterbuilder--default");
    const page = book.page;
    const root = page.locator("#storybook-root");
    await addTextFilter(root, page, "alpha");
    await addTextFilter(root, page, "beta");
    await root.getByRole("button", { name: /Add filter/ }).click();
    await page.getByRole("option", { name: "Enabled", exact: true }).click();
    await page.getByRole("option", { name: "Yes", exact: true }).click();

    const alpha = root.getByRole("button", { name: "Keyword contains alpha", exact: true });
    const beta = root.getByRole("button", { name: "Keyword contains beta", exact: true });
    const enabled = root.getByRole("button", { name: "Enabled : Yes", exact: true });
    expect(await alpha.count()).toBe(1);
    expect(await beta.count()).toBe(1);
    expect(await enabled.count()).toBe(1);

    await beta.click();
    expect(await page.getByRole("option").count()).toBe(0);
    expect(await beta.count()).toBe(0);
    expect(await alpha.count()).toBe(1);
    expect(await enabled.count()).toBe(1);
    const editInput = root.getByRole("textbox", { name: "Value", exact: true });
    expect(await editInput.inputValue()).toBe("beta");
    expect(await editInput.evaluate((el) => el === document.activeElement)).toBe(true);

    await root.getByRole("button", { name: "Cancel", exact: true }).click();
    expect(await beta.count()).toBe(1);
    expect(await alpha.count()).toBe(1);
    expect(await enabled.count()).toBe(1);
    expect(await root.getByRole("textbox", { name: "Value", exact: true }).count()).toBe(0);

    await beta.click();
    await root.getByRole("textbox", { name: "Value", exact: true }).fill("beta-updated");
    await root.getByRole("button", { name: "Apply", exact: true }).click();
    expect(
      await root
        .getByRole("button", { name: "Keyword contains beta-updated", exact: true })
        .count(),
    ).toBe(1);
    expect(await beta.count()).toBe(0);
    expect(await alpha.count()).toBe(1);
    expect(await enabled.count()).toBe(1);
    expect(await root.locator('button[aria-label^="Clear: "]').count()).toBe(3);
  } finally {
    await book.close();
  }
}, 30_000);

test("deleting one condition keeps the rest and clear all closes the editor", async () => {
  const book = await openStorybook();
  try {
    await book.show("lists-and-data-filterbuilder--default");
    const page = book.page;
    const root = page.locator("#storybook-root");
    await addTextFilter(root, page, "alpha");
    await addTextFilter(root, page, "beta");

    await root.getByRole("button", { name: "Clear: Keyword contains alpha", exact: true }).click();
    expect(
      await root.getByRole("button", { name: "Keyword contains alpha", exact: true }).count(),
    ).toBe(0);
    expect(
      await root.getByRole("button", { name: "Keyword contains beta", exact: true }).count(),
    ).toBe(1);

    await root.getByRole("button", { name: "Keyword contains beta", exact: true }).click();
    expect(await root.getByRole("textbox", { name: "Value", exact: true }).count()).toBe(1);
    await root.getByRole("button", { name: "Clear all", exact: true }).click();
    expect(await root.locator('button[aria-label^="Clear: "]').count()).toBe(0);
    expect(await root.getByRole("textbox", { name: "Value", exact: true }).count()).toBe(0);
    expect(await root.getByRole("button", { name: /Add filter/ }).count()).toBe(1);
  } finally {
    await book.close();
  }
}, 30_000);

test("fast typing keeps every character in searchable fields and value inputs", async () => {
  const book = await openStorybook();
  try {
    await book.show("lists-and-data-filterbuilder--default");
    const page = book.page;
    const root = page.locator("#storybook-root");
    await root.getByRole("button", { name: /Add filter/ }).click();
    const field = root.getByRole("combobox", { name: "Field", exact: true });
    await field.pressSequentially("Keyword", { delay: 0 });
    expect(await field.inputValue()).toBe("Keyword");
    await page.getByRole("option", { name: "Keyword", exact: true }).click();
    await page.getByRole("option", { name: "contains", exact: true }).click();

    const input = root.getByRole("textbox", { name: "Value", exact: true });
    await input.click();
    await input.pressSequentially("the quick brown fox jumps over 13 lazy dogs", { delay: 0 });
    expect(await input.inputValue()).toBe("the quick brown fox jumps over 13 lazy dogs");
    await root.getByRole("button", { name: "Apply", exact: true }).click();
    expect(
      await root
        .getByRole("button", {
          name: "Keyword contains the quick brown fox jumps over 13 lazy dogs",
          exact: true,
        })
        .count(),
    ).toBe(1);
  } finally {
    await book.close();
  }
}, 30_000);

test("boolean picks a value directly and text exposes wildcard but not empty checks", async () => {
  const book = await openStorybook();
  try {
    await book.show("lists-and-data-filterbuilder--default");
    const page = book.page;
    const root = page.locator("#storybook-root");
    await root.getByRole("button", { name: /Add filter/ }).click();
    await page.getByRole("option", { name: "Enabled", exact: true }).click();
    expect(await root.getByRole("combobox", { name: "Operator", exact: true }).count()).toBe(0);
    await page.getByRole("option", { name: "Yes", exact: true }).click();
    expect(await root.getByRole("button", { name: "Enabled : Yes", exact: true }).count()).toBe(1);
    await root.getByRole("button", { name: /Add filter/ }).click();
    await page.getByRole("option", { name: "Keyword", exact: true }).click();
    expect(await page.getByRole("option", { name: "wildcard", exact: true }).count()).toBe(1);
    expect(await page.getByRole("option", { name: "is empty", exact: true }).count()).toBe(0);
    await page.getByRole("option", { name: "wildcard", exact: true }).click();
    await root.getByRole("textbox", { name: "Value", exact: true }).fill("claude-*");
    await root.getByRole("button", { name: "Apply", exact: true }).click();
    expect(
      await root.getByRole("button", { name: "Keyword wildcard claude-*", exact: true }).count(),
    ).toBe(1);
  } finally {
    await book.close();
  }
}, 30_000);

test("set values have separate badges and compact selectors share a row", async () => {
  const book = await openStorybook();
  try {
    await book.show("lists-and-data-filterbuilder--default");
    const page = book.page;
    const root = page.locator("#storybook-root");
    await root.getByRole("button", { name: /Add filter/ }).click();
    await page.getByRole("option", { name: "Groups", exact: true }).click();
    await page.getByRole("option", { name: "contains any", exact: true }).click();
    const boxes = await root.getByRole("combobox").all();
    const bounds = await Promise.all(boxes.map((box) => box.boundingBox()));
    expect(bounds.every((box) => box !== null && box.width < 448)).toBe(true);
    expect(new Set(bounds.map((box) => box?.y)).size).toBe(1);
    await page.getByRole("menuitemcheckbox", { name: "Staff", exact: true }).click();
    await page.getByRole("menuitemcheckbox", { name: "Members", exact: true }).click();
    await page.keyboard.press("Escape");
    await root.getByRole("button", { name: "Apply", exact: true }).click();
    const condition = root.getByRole("button", {
      name: "Groups contains any Staff, Members",
      exact: true,
    });
    expect(
      await condition
        .locator("span")
        .filter({ hasText: /^Staff$/ })
        .count(),
    ).toBe(1);
    expect(
      await condition
        .locator("span")
        .filter({ hasText: /^Members$/ })
        .count(),
    ).toBe(1);
  } finally {
    await book.close();
  }
}, 30_000);

test("component allowEmpty controls empty checks for fields without an override", async () => {
  const book = await openStorybook();
  try {
    await book.show("lists-and-data-filterbuilder--default", { allowEmpty: true });
    const page = book.page;
    const root = page.locator("#storybook-root");
    await root.getByRole("button", { name: /Add filter/ }).click();
    await page.getByRole("option", { name: "Keyword", exact: true }).click();
    expect(await page.getByRole("option", { name: "is empty", exact: true }).count()).toBe(1);
    expect(await page.getByRole("option", { name: "is not empty", exact: true }).count()).toBe(1);
    await page.getByRole("option", { name: "is empty", exact: true }).click();
    expect(await root.getByRole("button", { name: "Keyword is empty", exact: true }).count()).toBe(
      1,
    );
    expect(await root.getByRole("textbox", { name: "Value", exact: true }).count()).toBe(0);

    await book.show("lists-and-data-filterbuilder--default", { allowEmpty: false });
    await root.getByRole("button", { name: /Add filter/ }).click();
    await page.getByRole("option", { name: "Keyword", exact: true }).click();
    expect(await page.getByRole("option", { name: "is empty", exact: true }).count()).toBe(0);
    expect(await page.getByRole("option", { name: "is not empty", exact: true }).count()).toBe(0);
    await root.getByRole("button", { name: "Cancel", exact: true }).click();
    await root.getByRole("button", { name: /Add filter/ }).click();
    await page.getByRole("option", { name: "Groups", exact: true }).click();
    expect(await page.getByRole("option", { name: "is empty", exact: true }).count()).toBe(0);
    expect(await page.getByRole("option", { name: "is not empty", exact: true }).count()).toBe(0);
  } finally {
    await book.close();
  }
}, 30_000);
