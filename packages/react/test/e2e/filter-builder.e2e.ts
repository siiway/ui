import { expect, test } from "bun:test";
import { openStorybook } from "./harness.js";

test("draft selectors have no clear buttons; cancel and applied deletion still work", async () => {
  const book = await openStorybook();
  try {
    await book.show("lists-filterbuilder--default");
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
    await book.show("lists-filterbuilder--configured");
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
    await book.show("lists-filterbuilder--legacy-empty");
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

test("boolean picks a value directly and text exposes wildcard but not empty checks", async () => {
  const book = await openStorybook();
  try {
    await book.show("lists-filterbuilder--default");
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
    await book.show("lists-filterbuilder--default");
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
