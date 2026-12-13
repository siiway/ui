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
