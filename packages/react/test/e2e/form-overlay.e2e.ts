// FormOverlay, in a real browser: the drawer layout, dismissing a clean form
// straight away, guarding only unsaved changes, keeping the draft when the
// discard is cancelled, and restoring focus afterwards.

import { afterAll, beforeAll, expect, test as bunTest } from "bun:test";
import { openStorybook, waitFor, type Storybook } from "./harness.js";

const test = (name: string, fn: () => Promise<void>) => bunTest(name, fn, 30_000);

const ID = "inputs-formoverlay--default";
let book: Storybook & { close(): Promise<void> };

beforeAll(async () => {
  book = await openStorybook();
});
afterAll(async () => {
  await book.close();
});

/** The story's Edit button (which opens the form) and the form's name field. */
function parts() {
  const { page } = book;
  return {
    edit: page.getByRole("button", { name: "Edit" }),
    name: page.locator('input[aria-label="Name"]'),
    /** The form's surface: the one that is not the discard confirmation. */
    surface: page.getByRole("dialog"),
    /** The discard confirmation, which is the top-most surface when shown. */
    discardPrompt: page.locator('[role="alertdialog"], [role="dialog"]').last(),
  };
}

async function openForm() {
  const { edit, name } = parts();
  await edit.click();
  await name.waitFor({ state: "visible" });
}

test("a drawer sits against the right edge with square corners", async () => {
  await book.show(ID, { mode: "drawer" });
  await openForm();
  const surface = parts().surface;
  const box = await surface.evaluate((element) => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return {
      marginLeft: style.marginLeft,
      borderRadius: style.borderTopLeftRadius,
      right: rect.right,
      // The layout width, without the vertical scrollbar, is the edge it hugs.
      client: document.documentElement.clientWidth,
    };
  });
  // Pushed to the right (a large auto left margin) and sitting in the right
  // fifth of the page, unlike a popup, which is centred.
  expect(box.right).toBeGreaterThan(400);
  expect(box.right).toBeGreaterThan(box.client * 0.9);
  expect(box.borderRadius).toBe("0px");
});

test("a clean form closes at once, with no discard prompt, and focus returns", async () => {
  await book.show(ID);
  const { edit, name } = parts();
  await openForm();
  expect(await book.page.getByRole("dialog").getByRole("button", { name: "Close" }).count()).toBe(
    0,
  );
  await book.page.keyboard.press("Escape");
  await waitFor(async () => (await name.count()) === 0, "the clean form should close");
  expect(await book.page.getByRole("button", { name: "Discard changes" }).count()).toBe(0);
  await waitFor(
    async () => edit.evaluate((element) => element === document.activeElement),
    "focus should return to the button that opened the form",
  );
});

test("Escape on unsaved changes asks first; cancelling keeps the draft", async () => {
  await book.show(ID);
  const { name, discardPrompt } = parts();
  await openForm();
  await name.fill("Bob");
  await book.page.keyboard.press("Escape");
  const discard = book.page.getByRole("button", { name: "Discard changes" });
  await waitFor(async () => (await discard.count()) > 0, "unsaved changes should be guarded");
  // Keep editing: cancel the prompt and the form stays, draft intact.
  await discardPrompt.getByRole("button", { name: "Keep editing" }).click();
  await waitFor(async () => (await discard.count()) === 0, "cancelling should close the prompt");
  expect(await name.isVisible()).toBe(true);
  expect(await name.inputValue()).toBe("Bob");
  await name.fill("Bobby");
  expect(await name.inputValue()).toBe("Bobby");
});

test("explicit Cancel discards immediately without a warning", async () => {
  await book.show(ID);
  const { name, surface } = parts();
  await openForm();
  await name.fill("Bob");
  await surface.getByRole("button", { name: "Cancel" }).click();
  await waitFor(async () => (await name.count()) === 0, "discarding should close the form");
  await openForm();
  expect(await name.inputValue()).toBe("");
});
