import { chromium } from "playwright";
import { strict as assert } from "node:assert";

const build = await Bun.build({
  entrypoints: ["packages/react/src/hooks/clipboard.ts"],
  target: "browser",
});
assert.ok(build.success);
const source = await build.outputs[0]!.text();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.route("http://copy.test/**", async (route) => {
    const module = route.request().url().endsWith("clipboard.js");
    await route.fulfill({
      contentType: module ? "text/javascript" : "text/html",
      body: module
        ? source
        : `<!doctype html><dialog open><input value="selection"><p>selected text</p><button>Copy</button><output></output></dialog><script type="module">
        import { writeClipboard } from '/clipboard.js';
        const dialog = document.querySelector('dialog');
        const input = document.querySelector('input');
        document.querySelector('button').onclick = async () => {
          input.focus();
          input.setSelectionRange(1, 4, 'backward');
          try {
            await writeClipboard('private-value');
            document.querySelector('output').textContent = 'copied';
          } catch {
            document.querySelector('output').textContent = 'failed';
          }
        };
        document.addEventListener('focusin', (event) => {
          if (!dialog.contains(event.target)) input.focus();
        });
        window.ready = true;
      </script>`,
    });
  });
  await page.goto("http://copy.test/");
  await page.waitForFunction("window.ready");
  assert.equal(await page.evaluate(() => window.isSecureContext), false);
  await page.getByRole("button", { name: "Copy" }).click();
  await page.waitForFunction(() => document.querySelector("output")?.textContent === "copied");
  assert.deepEqual(
    await page.evaluate(() => {
      const input = document.querySelector("input")!;
      return {
        focused: document.activeElement === input,
        start: input.selectionStart,
        end: input.selectionEnd,
        direction: input.selectionDirection,
        selection: getSelection()?.toString(),
        temporary: document.querySelectorAll("textarea").length,
      };
    }),
    {
      focused: true,
      start: 1,
      end: 4,
      direction: "backward",
      selection: "ele",
      temporary: 0,
    },
  );
  const logs: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "warning") logs.push(message.text());
  });
  await page.evaluate(() => {
    document.execCommand = () => {
      throw new Error("private-value");
    };
  });
  await page.getByRole("button", { name: "Copy" }).click();
  await page.waitForFunction(() => document.querySelector("output")?.textContent === "failed");
  assert.deepEqual(logs, ["[SiiWay UI] copy failed: fallback-error"]);
  assert.equal(await page.locator("textarea").count(), 0);
  await page.route("https://copy.test/**", async (route) => {
    await route.fulfill({ contentType: "text/javascript", body: source });
  });
  await page.goto("https://copy.test/");
  assert.equal(await page.evaluate(() => window.isSecureContext), true);
  assert.deepEqual(
    await page.evaluate(async () => {
      const moduleUrl = "https://copy.test/clipboard.js";
      const { writeClipboard } = await import(moduleUrl);
      let written = "";
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (text: string) => {
            written = text;
          },
        },
      });
      await writeClipboard("secure-value");
      return { written, temporary: document.querySelectorAll("textarea").length };
    }),
    { written: "secure-value", temporary: 0 },
  );
  console.log(
    "PASS copy: HTTP dialog fallback, focus, selections, cleanup, safe failure diagnostics",
  );
} finally {
  await browser.close();
}
