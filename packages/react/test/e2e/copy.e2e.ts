import { afterAll, beforeAll, expect, test } from "bun:test";
import { openStorybook, type Storybook } from "./harness.js";

let book: Storybook & { close(): Promise<void> };
beforeAll(async () => {
  book = await openStorybook();
});
afterAll(async () => {
  await book.close();
});

test("all copy controls use the fallback when the Clipboard API is unavailable", async () => {
  for (const [story, name, value] of [
    ["default", "Copy", "app_7f3a9c"],
    ["with-text", "Copy codes", "4f7k-29qx\nm3c8-7v2p\nx91d-k4fz"],
    ["trigger", "Copy team ID", "team_42"],
    ["id-text", "Copy user ID", "user_ada"],
  ]) {
    await book.show(`copy-copy-buttons--${story}`);
    await book.page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
      document.addEventListener("copy", (event) => {
        document.body.dataset.copied = (document.activeElement as HTMLTextAreaElement).value;
        event.preventDefault();
      });
    });
    await book.page.getByRole("button", { name, exact: true }).click();
    await book.page.waitForFunction(() => document.body.dataset.copied !== undefined);
    expect(await book.page.evaluate(() => document.body.dataset.copied)).toBe(value);
    expect(await book.page.locator("textarea").count()).toBe(0);
  }
}, 30_000);

test("copy failure is visible and its diagnostic does not expose the text", async () => {
  await book.show("copy-copy-buttons--with-text");
  const logs: string[] = [];
  const onConsole = (message: import("playwright").ConsoleMessage) => {
    if (message.type() === "warning") logs.push(message.text());
  };
  book.page.on("console", onConsole);
  try {
    await book.page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
      document.execCommand = () => {
        throw new Error("4f7k-29qx");
      };
    });
    await book.page.getByRole("button", { name: "Copy codes" }).click();
    await book.page.getByRole("button", { name: "Copy failed" }).waitFor();
    expect(logs).toEqual(["[SiiWay UI] copy failed: fallback-error"]);
  } finally {
    book.page.off("console", onConsole);
  }
}, 30_000);
