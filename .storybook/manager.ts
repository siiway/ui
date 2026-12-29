// As Fluent's (microsoft/fluentui apps/public-docsite-v9/.storybook/manager.js):
// no toolbar, no addon panel, no shortcuts. Plus the dark scheme: the sidebar
// follows the docs pages' theme picker.

import { addons } from "storybook/manager-api";
import { GLOBALS_UPDATED, SET_GLOBALS } from "storybook/internal/core-events";
import { THEME_ID } from "./fluent/constants";
import { darkTheme, lightTheme, systemScheme } from "./theme";

function apply(scheme: unknown) {
  const dark = scheme === "dark";
  document.documentElement.dataset.scheme = dark ? "dark" : "light";
  return dark ? darkTheme : lightTheme;
}

addons.setConfig({
  theme: apply(systemScheme()),
  layout: { showPanel: false, showToolbar: false },
  ui: { enableShortcuts: false },
});

// The tab's title: Storybook fixes its own name there ("Inputs / Select -
// Select ⋅ Storybook", "Inputs / Select - Docs ⋅ Storybook", "storybook -
// Storybook", or "Storybook" alone) and sets it again on each page, so this
// renames it each time it changes. Every page is docs, so a repeated leaf or
// "Docs" suffix goes too, and Introduction uses the site name so it matches
// the built index.html's <title>.
function retitle() {
  const title = document.title;
  if (title === "Storybook" || title === "storybook - Storybook") {
    document.title = "SiiWay UI";
    return;
  }
  const match = /^(.+?) ⋅ Storybook$/.exec(title);
  if (!match) return;
  let page = match[1]!;
  const sep = page.lastIndexOf(" - ");
  if (sep !== -1) {
    const head = page.slice(0, sep);
    const tail = page.slice(sep + 3);
    const slash = head.lastIndexOf(" / ");
    const leaf = slash === -1 ? head : head.slice(slash + 3);
    if (tail === "Docs" || tail === leaf) page = head;
  }
  const next = page === "Introduction" ? "SiiWay UI" : `${page} ⋅ SiiWay UI`;
  if (next !== title) document.title = next;
}
retitle();
new MutationObserver(retitle).observe(document.head, {
  childList: true,
  subtree: true,
  characterData: true,
});

addons.register("siiway/scheme", (api) => {
  const follow = ({ globals }: { globals?: Record<string, unknown> }) => {
    if (globals?.[THEME_ID]) api.setOptions({ theme: apply(globals[THEME_ID]) });
  };
  api.on(SET_GLOBALS, follow);
  api.on(GLOBALS_UPDATED, follow);
});
