import { chromium } from "playwright";
import { strict as assert } from "node:assert";
import { resolve, sep } from "node:path";

const root = resolve("storybook-static");
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(request) {
    const file = resolve(root, "." + new URL(request.url).pathname);
    return file.startsWith(root + sep)
      ? new Response(Bun.file(file))
      : new Response(null, { status: 404 });
  },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  const open = async (story: string, args = "") => {
    await page.goto(`${server.url}iframe.html?id=${story}--default&viewMode=story&args=${args}`);
    await page.locator("#storybook-root").locator("button,input").first().waitFor();
  };
  await open("inputs-searchselect");
  const search = page.getByRole("combobox");
  await search.click();
  await search.fill("sh China");
  await page.getByRole("option", { name: "Shanghai" }).waitFor();
  await search.dispatchEvent("keydown", { key: "Enter", isComposing: true });
  assert.equal(await search.inputValue(), "sh China");
  await search.press("ArrowDown");
  await search.press("Enter");
  await search.press("Tab");
  assert.equal(await search.inputValue(), "Shanghai");
  for (const mode of ["popup", "drawer"]) {
    await open("inputs-formoverlay", `mode:${mode}`);
    const edit = page.getByRole("button", { name: "Edit" });
    await edit.click();
    const input = page.getByRole("textbox");
    await input.fill("draft");
    await input.press("Escape");
    await page.getByRole("button", { name: "Discard changes" }).waitFor();
    assert.equal(await page.getByRole("dialog").count(), 1);
    await page.getByRole("button", { name: "Keep editing" }).click();
    assert.equal(await input.inputValue(), "draft");
    await input.fill("");
    await input.press("Escape");
    await input.waitFor({ state: "hidden" });
    await page.waitForFunction(() => document.activeElement?.textContent === "Edit");
  }
  await open("lists-filterbuilder");
  await page.getByRole("button", { name: "Add filter" }).click();
  await page.getByRole("option", { name: "Keyword" }).click();
  await page.getByRole("option", { name: "contains", exact: true }).click();
  const text = page.getByRole("textbox");
  assert.equal(await text.evaluate((el) => el === document.activeElement), true);
  await text.fill("test");
  assert.equal(await page.getByRole("button", { name: "Clear all" }).count(), 0);
  await text.press("Enter");
  await page.getByRole("button", { name: "Clear all" }).click();
  assert.equal(await page.getByRole("combobox").count(), 0);
  console.log("PASS");
} finally {
  await browser.close();
  server.stop(true);
}
