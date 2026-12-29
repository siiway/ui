// Post-processes the built Storybook (`bun run llms`, after
// `bun run build-storybook` and, once, `bunx playwright install chromium`):
// - writes each page as Markdown under llms/<id>.txt and indexes them in
//   llms.txt, for LLMs and "Copy Page" (guides are rendered via Playwright
//   without live examples; links between pages point at their text; each
//   component gets its first paragraph in llms.txt);
// - replaces Storybook's default <title> on index.html and iframe.html, adds
//   site-level SEO tags (canonical, og:url, WebSite JSON-LD) when SITE_URL is
//   set, puts the hidden llms.txt pointer in #root, and adds a <noscript>
//   index for non-JS clients;
// - writes robots.txt and, when SITE_URL is set, sitemap.xml.

import {
  convertHtmlToMarkdown,
  extractStorybookData,
  generateFullFileContentFromStory,
} from "@fluentui/storybook-llms-extractor/dist/src/utils.js";
import type { StorybookStoreItem } from "@fluentui/storybook-llms-extractor/dist/src/types.js";
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

// An empty SITE_URL, as on a Preview, links the pages from the site's root and
// omits canonical/sitemap metadata meant for ui.siiway.org.
const BASE = (process.env.SITE_URL ?? "https://ui.siiway.org").replace(/\/+$/, "");
const TITLE = "SiiWay UI";
const SUMMARY = "The look of SiiWay's apps: design tokens, a Fluent UI theme and React components.";
const DIST = join(import.meta.dir, "..", "storybook-static");

const isGuide = (item: StorybookStoreItem) => item.meta.parameters.fileName.endsWith(".mdx");
const url = (id: string) => `${BASE}/llms/${id}.txt`;
const linkPages = (text: string) =>
  text.replace(
    /\]\(\?path=\/docs\/([\w-]+)--docs(#[\w-]*)?\)/g,
    (_, id: string, hash = "") => `](${url(id)}${hash})`,
  );
const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
const escapeXml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
const plainText = (markdown: string) =>
  markdown
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

const data = await extractStorybookData({ distPath: DIST, summaryBaseUrl: BASE });
const pages = data.filter(
  (item) =>
    isGuide(item) || !data.some((other) => other.meta.id === item.meta.id && isGuide(other)),
);

// The guides, rendered from the build.
const server = Bun.serve({
  port: 0,
  async fetch(request) {
    const file = Bun.file(join(DIST, new URL(request.url).pathname));
    return (await file.exists()) ? new Response(file) : new Response(null, { status: 404 });
  },
});
const browser = await chromium.launch();
const tab = await browser.newPage();
const guides = new Map<string, string>();
for (const { meta } of pages.filter(isGuide)) {
  await tab.goto(`${server.url}iframe.html?id=${meta.id}--docs&viewMode=docs`, {
    waitUntil: "networkidle",
  });
  const html = await tab.locator(".sbdocs-content").evaluate((content) => {
    const page = content.cloneNode(true) as HTMLElement;
    for (const example of page.querySelectorAll(".sbdocs-preview")) example.remove();
    // Plain code: the highlighter's markup loses blank lines.
    for (const block of page.querySelectorAll("pre:has(> .docblock-source)")) {
      const code = block.querySelector(".prismjs");
      const plain = document.createElement("pre");
      plain.append(document.createElement("code"));
      plain.firstElementChild!.className =
        code?.querySelector("[class*=language-]")?.className ?? "";
      plain.firstElementChild!.textContent = code?.textContent ?? "";
      block.replaceWith(plain);
    }
    // Links within the page keep their text; the extractor drops them.
    for (const link of page.querySelectorAll("a[href^='#']:not(:is(h1, h2, h3, h4, h5, h6) a)")) {
      link.replaceWith(...link.childNodes);
    }
    for (const version of page.querySelectorAll(".fluent-version")) version.before(" ");
    return page.innerHTML;
  });
  // Without the blank lines the examples leave behind.
  const text = await convertHtmlToMarkdown(html);
  guides.set(meta.id, text.replace(/\n[^\S\n]+(?=\n)/g, "\n").replace(/\n{3,}/g, "\n\n"));
}
await browser.close();
await server.stop();

await rm(join(DIST, "llms"), { recursive: true, force: true });
await mkdir(join(DIST, "llms"));
for (const page of pages) {
  const text = guides.get(page.meta.id) ?? generateFullFileContentFromStory(page).join("\n");
  await Bun.write(join(DIST, "llms", `${page.meta.id}.txt`), linkPages(text));
}

// llms.txt, as https://llmstxt.org lays it out.
interface SectionItem {
  id: string;
  label: string;
  about?: string;
}
const sections = new Map<string, SectionItem[]>();
for (const { meta } of pages) {
  const [section, ...name] = meta.title.split("/");
  const key = name.length ? section! : "";
  const label = name.join("/") || section!;
  const about = meta.parameters.docs?.description?.component?.trim().split(/\n\s*\n/)[0];
  sections.set(key, [...(sections.get(key) ?? []), { id: meta.id, label, about }]);
}
const summary = [`# ${TITLE}`, "", `> ${SUMMARY}`, ""];
for (const [section, items] of sections) {
  const lines = items.map(({ id, label, about }) => {
    const item = `- [${label}](${url(id)})`;
    return linkPages(about ? `${item}: ${about.replace(/\s+/g, " ")}` : item);
  });
  summary.push(...(section ? [`## ${section}`, ""] : []), ...lines, "");
}
await Bun.write(join(DIST, "llms.txt"), summary.join("\n"));

// The front page: clean title, canonical and structured data for the site,
// hidden llms.txt note inside #root (emptied when Storybook mounts), and a
// <noscript> index for clients without JavaScript.
const INDEX = join(DIST, "index.html");
const SITE_URL = BASE ? `${BASE}/` : "";
const headTags = ['<link rel="alternate" type="text/plain" href="llms.txt" title="llms.txt" />'];
if (SITE_URL) {
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: TITLE,
    url: SITE_URL,
    description: SUMMARY,
  }).replace(/</g, "\\u003c");
  headTags.push(
    `<link rel="canonical" href="${escapeHtml(SITE_URL)}" />`,
    `<meta property="og:url" content="${escapeHtml(SITE_URL)}" />`,
    `<script type="application/ld+json">${jsonLd}</script>`,
  );
}
const HEAD_BLOCK = `<!-- siiway:head -->\n    ${headTags.join("\n    ")}\n    <!-- /siiway:head -->`;

const HIDDEN = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)";
const NOTE =
  `<p style="${HIDDEN}">${escapeHtml(TITLE)}'s documentation as text: <a href="llms.txt">llms.txt</a> ` +
  "lists every page. A page at <code>?path=/docs/&lt;id&gt;--docs</code> is at " +
  "<code>llms/&lt;id&gt;.txt</code>.</p>";

const noscriptSections: string[] = [];
for (const [section, items] of sections) {
  const list = items
    .map(({ id, label, about }) => {
      const link = `<a href="llms/${encodeURIComponent(id)}.txt">${escapeHtml(label)}</a>`;
      return about ? `<li>${link}: ${escapeHtml(plainText(about))}</li>` : `<li>${link}</li>`;
    })
    .join("");
  noscriptSections.push(
    section ? `<h2>${escapeHtml(section)}</h2><ul>${list}</ul>` : `<ul>${list}</ul>`,
  );
}
const NOSCRIPT_BLOCK =
  "<!-- siiway:noscript -->\n" +
  "    <noscript><main>" +
  `<h1>${escapeHtml(TITLE)}</h1>` +
  `<p>${escapeHtml(SUMMARY)}</p>` +
  '<p>Enable JavaScript to browse the interactive docs, or read them as plain text via <a href="llms.txt">llms.txt</a>.</p>' +
  noscriptSections.join("") +
  "</main></noscript>\n" +
  "    <!-- /siiway:noscript -->";

let index = await Bun.file(INDEX).text();
if (!/<title>[\s\S]*?<\/title>/.test(index)) throw new Error(`${INDEX} has no <title>.`);
index = index.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeHtml(TITLE)}</title>`);

const headPattern = /<!-- siiway:head -->[\s\S]*?<!-- \/siiway:head -->/;
if (headPattern.test(index)) {
  index = index.replace(headPattern, () => HEAD_BLOCK);
} else {
  index = index.replace("</head>", () => `    ${HEAD_BLOCK}\n  </head>`);
}

const rootPattern =
  /<div id="root">[\s\S]*?<\/div>(?:\s*<!-- siiway:noscript -->[\s\S]*?<!-- \/siiway:noscript -->)?/;
if (!rootPattern.test(index)) throw new Error(`${INDEX} has no <div id="root">.`);
index = index.replace(rootPattern, () => `<div id="root">${NOTE}</div>\n    ${NOSCRIPT_BLOCK}`);
await Bun.write(INDEX, index);

// Replace Storybook's default <title> on the preview iframe as well.
const IFRAME = join(DIST, "iframe.html");
let iframe = await Bun.file(IFRAME).text();
if (/<title>[\s\S]*?<\/title>/.test(iframe)) {
  iframe = iframe.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeHtml(TITLE)}</title>`);
  await Bun.write(IFRAME, iframe);
}

// robots.txt and sitemap.xml. Previews send X-Robots-Tag: noindex via _headers
// (preview.yml), so crawling stays allowed and sitemap.xml is only written for
// the published site.
const robots = ["User-agent: *", "Allow: /"];
if (BASE) robots.push("", `Sitemap: ${BASE}/sitemap.xml`);
await Bun.write(join(DIST, "robots.txt"), `${robots.join("\n")}\n`);

const SITEMAP = join(DIST, "sitemap.xml");
if (SITE_URL) {
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    "  <url>",
    `    <loc>${escapeXml(SITE_URL)}</loc>`,
    "  </url>",
    "</urlset>",
    "",
  ].join("\n");
  await Bun.write(SITEMAP, sitemap);
} else {
  await rm(SITEMAP, { force: true });
}
