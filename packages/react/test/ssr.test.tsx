// Every component must render on the server: Prism and Vellum both
// pre-render. This renders each story of the gallery (docs/**/*.stories.tsx)
// on the server, in both schemes and both locales, the way an app's SSR
// entry renders its pages, and the components directly.

import { describe, expect, test } from "bun:test";
import {
  RendererProvider,
  SSRProvider,
  createDOMRenderer,
  renderToStyleElements,
} from "@fluentui/react-components";
import * as ui from "@siiway/ui-react";
import { UiProvider, type UiProviderProps, type UiRouter } from "@siiway/ui-react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ComponentType, ReactNode } from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { StoryLocaleContext, type StoryLocale } from "../../../docs/helpers.js";

const DOCS = join(import.meta.dir, "../../../docs");

interface StoryModule {
  default: {
    title: string;
    component?: unknown;
    args?: Record<string, unknown>;
    tags?: string[];
    parameters?: { docs?: { hideArgsTable?: boolean; description?: { component?: string } } };
  };
  [story: string]: unknown;
}

const storyFiles = [...new Bun.Glob("**/*.stories.tsx").scanSync(DOCS)].sort();
// Each story as a component, named by its title: "Search/CommandPalette Default".
const modules = await Promise.all(
  storyFiles.map(async (file) => [file, (await import(join(DOCS, file))) as StoryModule] as const),
);
// A story that renders from args: `{ args, render }`, the page's first.
interface ArgsStory {
  name?: string;
  args?: Record<string, unknown>;
  render: (args: Record<string, unknown>, context: unknown) => ReactNode;
}

const isArgsStory = (story: unknown): story is ArgsStory =>
  typeof story === "object" && story !== null && typeof (story as ArgsStory).render === "function";

const stories = modules.flatMap(([, mod]) =>
  Object.entries(mod)
    .filter(
      ([name, story]) => name !== "default" && (typeof story === "function" || isArgsStory(story)),
    )
    .map(([name, story]) => {
      if (isArgsStory(story)) {
        // Rendered with its args, the meta's then its own, as Storybook does.
        const args = { ...mod.default.args, ...story.args };
        const Story = () => story.render(args, {});
        return [`${mod.default.title} ${story.name ?? name}`, Story as ComponentType] as const;
      }
      // Otherwise its example function, as Fluent writes them.
      const Story = story as ComponentType & { storyName?: string };
      return [`${mod.default.title} ${Story.storyName ?? name}`, Story] as const;
    }),
);

function renderHtml(node: ReactNode) {
  const renderer = createDOMRenderer();
  const html = renderToString(
    <RendererProvider renderer={renderer}>
      <SSRProvider>{node}</SSRProvider>
    </RendererProvider>,
  );
  return { html, styles: renderToStyleElements(renderer) };
}

function render(node: ReactNode, props: Omit<UiProviderProps, "children">) {
  return renderHtml(<UiProvider {...props}>{node}</UiProvider>);
}

// A story as the gallery shows it: in a provider following the toolbar.
function renderStory(Story: ComponentType, scheme: "light" | "dark", locale: StoryLocale) {
  return render(
    <StoryLocaleContext.Provider value={locale}>
      <Story />
    </StoryLocaleContext.Provider>,
    { scheme, locale },
  );
}

describe.each(["light", "dark"] as const)("%s", (scheme) => {
  describe.each(["en", "zh"] as const)("%s", (locale) => {
    test.each(stories)("%s", (_, Story) => {
      const { html, styles } = renderStory(Story, scheme, locale);
      expect(html.length).toBeGreaterThan(0);
      expect(styles.length).toBeGreaterThan(0);
    });
  });
});

test("the stories follow the toolbar's language", () => {
  const DataList = stories.find(([name]) => name === "Lists and data/DataList Default")![1];
  expect(renderStory(DataList, "light", "zh").html).toContain("上一页");
  expect(renderStory(DataList, "light", "en").html).toContain("Previous");
});

// Headings, paragraphs and lists get margins (and lists an indent) from the
// browser. Prism resets every element, but an app may not (Vellum doesn't),
// so a component that renders one sets its own.
const SPACED = /<(h[1-6]|p|ul|ol|dl|pre|figure|blockquote)\b([^>]*)>/g;

function declares(props: Set<string>, box: "margin" | "padding", side: "top" | "bottom" | "left") {
  const axis = side === "left" ? "inline" : "block";
  const logical = { top: "block-start", bottom: "block-end", left: "inline-start" }[side];
  return [box, `${box}-${side}`, `${box}-${axis}`, `${box}-${logical}`].some((p) => props.has(p));
}

test.each(stories)("%s doesn't depend on the app's CSS reset", (_, Story) => {
  const { html, styles } = renderStory(Story, "light", "en");
  // The properties each class sets, from the CSS Griffel collected.
  const byClass = new Map<string, string[]>();
  const css = renderToStaticMarkup(<>{styles}</>);
  for (const [, name, body] of css.matchAll(/\.([\w-]+)\{([^}]*)\}/g)) {
    const props = body!.split(";").map((decl) => decl.split(":")[0]!.trim());
    byClass.set(name!, [...(byClass.get(name!) ?? []), ...props]);
  }
  const unset: string[] = [];
  for (const [element, tag, attrs] of html.matchAll(SPACED)) {
    const classes = /class="([^"]*)"/.exec(attrs!)?.[1]?.split(" ") ?? [];
    const props = new Set(classes.flatMap((name) => byClass.get(name) ?? []));
    const ok =
      declares(props, "margin", "top") &&
      declares(props, "margin", "bottom") &&
      (!/^[uo]l$/.test(tag!) || declares(props, "padding", "left"));
    if (!ok) unset.push(element);
  }
  expect(unset).toEqual([]);
});

test("every exported component has a story in the gallery", () => {
  const source = storyFiles.map((file) => readFileSync(join(DOCS, file), "utf8")).join("\n");
  const missing = Object.entries(ui)
    .filter(([name, value]) => typeof value === "function" && /^[A-Z]/.test(name))
    .map(([name]) => name)
    .filter((name) => !["UiProvider", "UiLink"].includes(name))
    .filter((name) => !source.includes(`<${name}`));
  expect(missing).toEqual([]);
});

// Storybook makes each stories file a docs page, as Fluent's are: the
// description from its .md, then the stories, then the component's props
// (none for a hook). A guide's stories (`!autodocs`) show on its MDX page.
test("every stories file makes a docs page", () => {
  const incomplete = modules
    .filter(([, { default: meta }]) => !meta.tags?.includes("!autodocs"))
    .filter(([, { default: meta }]) => {
      const description = meta.parameters?.docs?.description?.component?.trim();
      const props = meta.component !== undefined || meta.parameters?.docs?.hideArgsTable === true;
      return !description || !props;
    })
    .map(([file]) => file);
  expect(incomplete).toEqual([]);
});

test("library strings follow the locale", () => {
  const field = <ui.DurationInput value={30} unit="days" onChange={() => {}} />;
  expect(render(field, { scheme: "light", locale: "zh-CN" }).html).toContain("30 天");
  expect(render(field, { scheme: "light", locale: "en" }).html).toContain("30 days");

  const pager = <ui.Pagination page={2} total={87} pageSize={20} onChange={() => {}} />;
  expect(render(pager, { scheme: "light", locale: "zh-CN" }).html).toContain("上一页");
  expect(render(pager, { scheme: "light", locale: "en-US" }).html).toContain("Previous");
  expect(
    render(pager, { scheme: "light", locale: "en", strings: { previous: "Back" } }).html,
  ).toContain("Back");
});

test("links go through the app's router", () => {
  const router: UiRouter = {
    Link: ({ to, state: _state, ...rest }) => <a data-app-router href={`/app${to}`} {...rest} />,
    useNavigate: () => () => {},
  };
  const { html } = render(<ui.SettingsLinkRow to="/scopes" label="Scopes" />, {
    scheme: "light",
    router,
  });
  expect(html).toContain("data-app-router");
  expect(html).toContain('href="/app/scopes"');
});

test("without a router, links are plain anchors", () => {
  const { html } = render(<ui.SettingsLinkRow to="/scopes" label="Scopes" />, {
    scheme: "light",
  });
  expect(html).toContain('href="/scopes"');
});

// The body's margin is a Griffel static style, which Griffel leaves out when
// NODE_ENV is "test", as under `bun test`: a browser has to check that part.
test("a page provider takes the canvas", () => {
  const page = render(<p>Hi</p>, { scheme: "dark", page: true });
  expect(page.html).toContain(`background-color:${ui.CANVAS.dark}`);

  // A nested provider (a preview, a demo) leaves the page alone.
  const nested = render(<p>Hi</p>, { scheme: "dark" });
  expect(nested.html).not.toContain(`background-color:${ui.CANVAS.dark}`);

  // The app's own style still wins.
  const own = render(<p>Hi</p>, { scheme: "dark", page: true, style: { backgroundColor: "red" } });
  expect(own.html).toContain("background-color:red");
});

test("a page rendered once carries both schemes, for the boot script to pick", () => {
  const neutral = (css: string) => /--colorNeutralBackground1: (#\w+)/.exec(css)?.[1];
  const light = neutral(render(null, { scheme: "light" }).html);
  const dark = neutral(render(null, { scheme: "dark" }).html);
  expect(light).not.toBe(dark);
  // The background a top bar's classes give it (its canvas).
  const bar = <ui.TopBar brand={{ label: "Docs", to: "/" }} />;
  const barCanvas = ({ html, styles }: ReturnType<typeof render>) => {
    const css = renderToStaticMarkup(<>{styles}</>);
    const classes = /<header[^>]*class="([^"]*)"/.exec(html)?.[1]?.split(" ") ?? [];
    for (const name of classes) {
      const found = new RegExp(`\\.${name}\\{background-color:([^;}]*)`).exec(css);
      if (found) return found[1];
    }
  };

  // The rules go through Griffel's static styles, which do nothing when
  // NODE_ENV is "test"; the provider makes them on its first render.
  const env = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  let both: ReturnType<typeof render>;
  try {
    both = render(bar, { scheme: "light", page: true, bothSchemes: true });
  } finally {
    process.env.NODE_ENV = env;
  }
  // In the head with Griffel's own styles (so with its CSP nonce), not inline.
  expect(both.html).not.toContain("html[data-scheme");
  const css = renderToStaticMarkup(<>{both.styles}</>);
  const rule = (scheme: string) =>
    new RegExp(`html\\[data-scheme="${scheme}"\\] ?\\.siiway-both-schemes ?\\{[^}]*`).exec(
      css,
    )?.[0] ?? "";
  const neutralIn = (text: string) => /--colorNeutralBackground1: ?(#\w+)/.exec(text)?.[1];
  expect(neutralIn(rule("light"))).toBe(light);
  expect(neutralIn(rule("dark"))).toBe(dark);
  expect(both.html).toMatch(/class="[^"]*siiway-both-schemes/);
  // The canvas is the one the boot script set on <html>, not the one rendered.
  expect(both.html).toContain(`background-color:var(--siiway-canvas, ${ui.CANVAS.light})`);
  expect(barCanvas(both)).toBe(`var(--siiway-canvas, ${ui.CANVAS.light})`);

  // Without it, the page is the rendered scheme until the app loads, canvas
  // and all, so text never sits on the other scheme's canvas.
  const plain = render(bar, { scheme: "light", page: true });
  expect(plain.html).not.toContain("siiway-both-schemes");
  expect(barCanvas(plain)).toBe(ui.CANVAS.light);
  // A provider inside a page with both draws its own scheme.
  const nested = render(<UiProvider scheme="dark">{bar}</UiProvider>, {
    scheme: "light",
    page: true,
    bothSchemes: true,
  });
  expect(barCanvas(nested)).toBe(ui.CANVAS.dark);
  // And it takes a page.
  expect(render(null, { scheme: "light", bothSchemes: true }).html).not.toContain(
    "siiway-both-schemes",
  );
});

test("a provider without a scheme keeps the person's choice, and the theme controls show it", () => {
  const html = (node: ReactNode, props: Partial<UiProviderProps> = {}) =>
    renderHtml(
      <UiProvider locale="en" {...props}>
        {node}
      </UiProvider>,
    ).html;
  const checked = (markup: string) =>
    /aria-checked="true"[^>]*aria-label="(\w+)"/.exec(markup)?.[1];
  // Each provider's neutral background, outermost first.
  const backgrounds = (markup: string) =>
    [...markup.matchAll(/--colorNeutralBackground1: (#\w+)/g)].map((m) => m[1]);
  const [light] = backgrounds(html(null, { scheme: "light" }));
  const [dark] = backgrounds(html(null, { scheme: "dark" }));

  // On the server it is defaultMode, drawn in initialScheme when there is one.
  const fixed = html(<ui.ThemeSwitch />, { page: true, themeMode: { defaultMode: "dark" } });
  expect(fixed).toContain(`background-color:${ui.CANVAS.dark}`);
  expect(checked(fixed)).toBe("Dark");
  const cookie = html(<ui.ThemeSwitch />, { page: true, themeMode: { initialScheme: "dark" } });
  expect(cookie).toContain(`background-color:${ui.CANVAS.dark}`);
  expect(checked(cookie)).toBe("System");

  // A provider inside draws what the outer one keeps, and its switch is the same.
  const nested = html(
    <UiProvider>
      <ui.ThemeSwitch />
    </UiProvider>,
    { themeMode: { defaultMode: "dark" } },
  );
  expect(backgrounds(nested)).toEqual([dark, dark]);
  expect(checked(nested)).toBe("Dark");
  // One with its own scheme draws that, and still changes the page's choice.
  const preview = html(
    <UiProvider scheme="light">
      <ui.ThemeSwitch />
    </UiProvider>,
    { themeMode: { defaultMode: "dark" } },
  );
  expect(backgrounds(preview)).toEqual([dark, light]);
  expect(checked(preview)).toBe("Dark");
  // One inside a provider given a scheme draws that scheme too.
  const inFixed = html(
    <UiProvider>
      <p />
    </UiProvider>,
    { scheme: "dark" },
  );
  expect(backgrounds(inFixed)).toEqual([dark, dark]);

  // With the app keeping the choice and no value, there's nothing to change,
  // and no mode is shown as picked.
  const none = html(<ui.ThemeSwitch />, { scheme: "light" });
  expect(none).toMatch(/<button[^>]*disabled=""/);
  expect(none).not.toContain('aria-checked="true"');
  expect(
    html(<ui.ThemeSwitch value="light" onChange={() => {}} />, { scheme: "light" }),
  ).not.toContain('disabled=""');
  // Half the props is still the app's: its value with no handler is read-only,
  // not the provider's setter under the app's value.
  const readOnly = html(<ui.ThemeSwitch value="light" />, { themeMode: { defaultMode: "dark" } });
  expect(checked(readOnly)).toBe("Light");
  expect(readOnly).toMatch(/<button[^>]*disabled=""/);
});

test("useThemeMode renders the default mode, drawn light or in initialScheme, on the server", () => {
  function Probe(options: ui.ThemeModeOptions) {
    const { mode, scheme } = ui.useThemeMode(options);
    return <p>{`${mode}/${scheme}`}</p>;
  }
  expect(renderToString(<Probe />)).toContain("system/light");
  expect(renderToString(<Probe defaultMode="dark" />)).toContain("dark/dark");
  // What the server read from the scheme cookie, whatever the default mode.
  expect(renderToString(<Probe initialScheme="dark" />)).toContain("system/dark");
  expect(renderToString(<Probe defaultMode="light" initialScheme="dark" />)).toContain(
    "light/dark",
  );
  expect(renderToString(<Probe initialScheme={null} />)).toContain("system/light");
});

test("useThemeMode's setMode writes the scheme cookie at once, for a page load right after", () => {
  let setMode!: (mode: ui.ThemeModeState["mode"]) => void;
  function Probe() {
    setMode = ui.useThemeMode({ cookie: "theme", storageKey: "set-mode-test" }).setMode;
    return null;
  }
  renderToString(<Probe />);
  // A stand-in browser: storage, a dark OS, cookies.
  const stored = new Map<string, string>();
  let full = false;
  const page = { cookie: "" };
  const g = globalThis as Record<string, unknown>;
  const saved = {
    window: Object.getOwnPropertyDescriptor(g, "window"),
    document: Object.getOwnPropertyDescriptor(g, "document"),
  };
  g.window = {
    localStorage: {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem(key: string, value: string) {
        if (full) throw new Error("QuotaExceededError");
        stored.set(key, value);
      },
    },
    matchMedia: () => ({ matches: true }),
    isSecureContext: true,
  };
  g.document = page;
  try {
    setMode("system");
    expect(page.cookie).toBe(ui.schemeCookie("theme", "dark", true));
    setMode("light");
    expect(page.cookie).toBe(ui.schemeCookie("theme", "light", true));
    // Storage full: the tab keeps the choice itself, and the cookie follows it.
    full = true;
    setMode("dark");
    expect(page.cookie).toBe(ui.schemeCookie("theme", "dark", true));
    full = false;
    setMode("light");
    expect(page.cookie).toBe(ui.schemeCookie("theme", "light", true));
  } finally {
    for (const key of ["window", "document"] as const) {
      const was = saved[key];
      if (was) Object.defineProperty(g, key, was);
      else delete g[key];
    }
  }
});

test("each page header's title is the page's heading", () => {
  const headers = [
    ["Apps", <ui.PageHeader title="Apps" />],
    ["Prism", <ui.DetailHeader title="Prism" />],
    [
      "New app",
      <ui.FormPage backTo="/apps" backLabel="Apps" title="New app">
        {null}
      </ui.FormPage>,
    ],
  ] as const;
  for (const [title, header] of headers) {
    expect(render(header, { scheme: "light" }).html).toMatch(new RegExp(`<h1[^>]*>${title}</h1>`));
  }
});

test("a copy button is an icon with a name, or has text, and stays focusable disabled", () => {
  const html = (node: ReactNode) => render(node, { scheme: "light", locale: "en" }).html;
  expect(html(<ui.CopyButton text="x" />)).toMatch(/<button[^>]*aria-label="Copy"/);
  const withText = html(<ui.CopyButton text="x">Copy codes</ui.CopyButton>);
  expect(withText).toMatch(/<button[^>]*>.*Copy codes<\/button>/);
  expect(withText).not.toContain("aria-label");
  const disabled = html(<ui.CopyButton text="x" disabled />);
  expect(disabled).toMatch(
    /<button[^>]*aria-disabled="true"[^>]*aria-label="Copy"|<button[^>]*aria-label="Copy"[^>]*aria-disabled="true"/,
  );
  // Not natively disabled, which would take it out of the tab order.
  expect(disabled).not.toMatch(/<button[^>]*sdisabled[s=>]/);
  // Children that render nothing leave the icon button, with its name.
  for (const empty of ["", true, false]) {
    expect(html(<ui.CopyButton text="x">{empty}</ui.CopyButton>)).toMatch(
      /<button[^>]*aria-label="Copy"/,
    );
  }
});

test("useCopy copies what a function returns, and fails without a clipboard rather than throwing", async () => {
  let copy!: (text: string | (() => string)) => Promise<"copied" | "failed">;
  function Probe() {
    copy = ui.useCopy(0).copy;
    return null;
  }
  renderToString(<Probe />);
  const nav = globalThis.navigator as unknown as Record<string, unknown>;
  const saved = Object.getOwnPropertyDescriptor(nav, "clipboard");
  const written: string[] = [];
  try {
    // A plain-http page has no clipboard.
    Object.defineProperty(nav, "clipboard", { value: undefined, configurable: true });
    expect(await copy("id")).toBe("failed");
    Object.defineProperty(nav, "clipboard", {
      value: { writeText: async (text: string) => void written.push(text) },
      configurable: true,
    });
    expect(await copy(() => "worked out on click")).toBe("copied");
    expect(
      await copy(() => {
        throw new Error("no code block");
      }),
    ).toBe("failed");
    expect(written).toEqual(["worked out on click"]);
  } finally {
    if (saved) Object.defineProperty(nav, "clipboard", saved);
    else delete nav.clipboard;
  }
});

test("the top bar's menu button can come before the brand", () => {
  const bar = (props: Partial<ui.TopBarProps>) =>
    render(<ui.TopBar brand={{ label: "Prism", to: "/" }} onMenu={() => {}} {...props} />, {
      scheme: "light",
      locale: "en",
    }).html;
  const end = bar({});
  expect(end.indexOf("Open navigation")).toBeGreaterThan(end.indexOf("Prism"));
  const start = bar({ menuPosition: "start", menuBelow: 768 });
  expect(start.indexOf("Open navigation")).toBeGreaterThan(-1);
  expect(start.indexOf("Open navigation")).toBeLessThan(start.indexOf("Prism"));
});

test("buttons that open a page are links through the app's router", () => {
  const router: UiRouter = {
    Link: ({ to, state: _state, ...rest }) => <a data-app-router href={`/app${to}`} {...rest} />,
    useNavigate: () => () => {},
  };
  const back = render(<ui.BackButton to="/apps">Apps</ui.BackButton>, { scheme: "light", router });
  expect(back.html).toMatch(/<a [^>]*href="\/app\/apps"[^>]*class="fui-Button /);

  const status = render(
    <ui.StatusPage
      mark="404"
      title="Not found"
      description="Gone."
      back="Go back"
      secondary={[{ label: "Search", to: "/search" }]}
      primary={{ label: "Home", to: "/" }}
    />,
    { scheme: "light", router },
  );
  expect(status.html).toContain('href="/app/search"');
  expect(status.html).toContain('href="/app/"');
  // Going back has no address of its own: it stays a button.
  expect(status.html).toMatch(/<button[^>]*>Go back<\/button>/);
});

test("a status page's action can do something instead of opening a page", () => {
  const { html } = render(
    <ui.StatusPage
      mark="!"
      title="Something went wrong"
      description="Reload."
      secondary={[{ label: "Home", to: "/" }]}
      primary={{ label: "Reload", icon: <svg data-icon />, onClick: () => {} }}
    />,
    { scheme: "light" },
  );
  expect(html).toMatch(/<a [^>]*href="\/"[^>]*>Home<\/a>/);
  expect(html).toMatch(
    /<button[^>]*><span[^>]*><svg data-icon="true"><\/svg><\/span>Reload<\/button>/,
  );
  // Type check: an action opens a page or does something, not both.
  // @ts-expect-error: both to and onClick
  const both: ui.StatusPageAction = { label: "Home", to: "/", onClick: () => {} };
  expect(both.label).toBe("Home");
});

// Type checks, run by the typecheck: a palette's rows carry the app's data
// back, and a query it holds comes with the callback that changes it.
test("a palette's rows carry data, and its query comes with onQueryChange", () => {
  const base = { open: true, onOpenChange() {}, onQueryChange() {}, placeholder: "Search" };
  const picked: number[] = [];
  const palette = (
    <ui.CommandPalette
      {...base}
      groups={[{ items: [{ id: "a", title: "A", data: 1 }] }]}
      onSelect={(item) => item.data !== undefined && picked.push(item.data)}
    />
  );
  const { onQueryChange: _, ...deaf } = base;
  // @ts-expect-error: a query that typing can't change
  const stuck = <ui.CommandPalette {...deaf} groups={[]} onSelect={() => {}} query="a" />;
  expect([palette, stuck]).toHaveLength(2);
});

test("a side nav asks the router which page is current, unless told", () => {
  const path = "/apps/1";
  const router: UiRouter = {
    Link: ({ to, state: _state, ...rest }) => <a href={to} {...rest} />,
    useNavigate: () => () => {},
    useMatch: (to, end) => {
      // An item with `active` isn't asked.
      if (to === "/teams" || to === "/apps/1") throw new Error(`asked about ${to}`);
      return path === to || (!end && path.startsWith(to === "/" ? to : `${to}/`));
    },
  };
  const { html } = render(
    <ui.SideNav
      label="Main"
      groups={[
        {
          items: [
            { label: "Overview", to: "/", end: true },
            { label: "Everything", to: "/" },
            { label: "Apps", to: "/apps" },
            { label: "App", to: "/apps/1", active: false },
            { label: "Teams", to: "/teams", active: true },
          ],
        },
        {
          items: [
            // Its pages are under it, so it isn't current on them...
            { label: "Listed", to: "/apps", items: [{ label: "One", to: "/apps/2" }] },
            // ...unless it says so.
            { label: "Section", to: "/apps", end: false, items: [{ label: "Two", to: "/apps/3" }] },
          ],
        },
      ]}
    />,
    { scheme: "light", router },
  );
  const current = [...html.matchAll(/<a [^>]*aria-current="page"[^>]*>([^<]*)/g)].map((m) => m[1]);
  expect(current).toEqual(["Everything", "Apps", "Teams", "Section"]);
});

test("an auth shell names the site once, and has no empty banner without one", () => {
  const html = (node: ReactNode) => render(node, { scheme: "light" }).html;
  const branded = html(
    <ui.AuthShell brand={{ name: "Prism", iconUrl: "/icon.png" }}>form</ui.AuthShell>,
  );
  expect(branded).toMatch(/<header[^>]*>.*<img[^>]*alt=""[^>]*>.*Prism.*<\/header>/);
  expect(branded).toContain("<main");
  const bare = html(<ui.AuthShell>form</ui.AuthShell>);
  expect(bare).not.toContain("<header");
  expect(bare).toContain("<main");
});

test("an app shell renders on the server, with no modal until the browser shows a drawer", () => {
  const { html } = render(
    <ui.AppShell open onOpenChange={() => {}} sidebar={<a href="/">Home</a>}>
      page
    </ui.AppShell>,
    { scheme: "light", locale: "en" },
  );
  expect(html).toMatch(/<aside[^>]*>.*Home.*<\/aside>/);
  expect(html).toMatch(/<main[^>]*>page<\/main>/);
  // The server can't tell the window's width, so the open sidebar isn't
  // announced as a dialog until the browser says it is a drawer.
  expect(html).not.toContain('role="dialog"');
  expect(html).not.toContain("aria-modal");
});
