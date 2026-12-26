import {
  FluentProvider,
  createCSSRuleFromTheme,
  makeStaticStyles,
  mergeClasses,
  tokens,
  useIsomorphicLayoutEffect,
  type FluentProviderProps,
} from "@fluentui/react-components";
import {
  CANVAS,
  DEFAULT_ACCENT,
  pickStrings,
  type Scheme,
  type UiStringOverrides,
} from "@siiway/ui-core";
import { useContext, useMemo, useSyncExternalStore, type CSSProperties } from "react";
import { useThemeMode, type ThemeModeOptions, type ThemeModeState } from "../hooks/useThemeMode.js";
import { createTheme } from "../theme/createTheme.js";
import {
  DEFAULT_ROUTER,
  NO_PROVIDER,
  UiContext,
  type PageTitleHandler,
  type UiRouter,
} from "./context.js";

export interface UiProviderProps extends Omit<FluentProviderProps, "theme"> {
  /**
   * The scheme to render in, when the app keeps the light/dark choice itself
   * or draws a fixed one. Leave it out and the provider keeps the person's
   * choice (`themeMode`), or a provider inside another follows the outer one.
   */
  scheme?: Scheme;
  /**
   * How the provider keeps the person's choice when it has no `scheme`:
   * `useThemeMode`'s options (`storageKey`, `defaultMode`, `cookie`,
   * `initialScheme`). `ThemeSwitch` and `ThemeMenu` show and change it, and
   * `useUiThemeMode()` gives it to your own components.
   */
  themeMode?: ThemeModeOptions;
  /**
   * This provider is the page. It takes the canvas colour, removes the
   * body's margin, and draws `<html>` in the scheme (`data-scheme`,
   * `color-scheme`, the canvas background, `--siiway-canvas`) and each
   * `<meta name="theme-color">` in the canvas, as `schemeBootScript` does
   * before the app loads. Selected text takes a tint of the accent, and
   * scrollbars are thin. Set it on the app's outermost provider only.
   */
  page?: boolean;
  /**
   * With `page`, for a page rendered once for everyone, such as a static
   * site: it carries both schemes' colours, keyed on `<html data-scheme>`,
   * so the scheme `schemeBootScript` picks shows before the app loads, not
   * the one the page was rendered in. It adds about as much CSS again as the
   * theme takes. Without `page` it does nothing.
   */
  bothSchemes?: boolean;
  /** Brand colour; missing or invalid gives Fluent's blue. */
  accent?: string | null;
  /** BCP-47 tag for the library's own strings: `zh*` is Chinese, anything else English. */
  locale?: string | null;
  /** Replaces individual library strings. */
  strings?: UiStringOverrides;
  /**
   * The app's router. Without one, links are `<a href>` and navigation
   * reloads the page. Pass a stable object (define it at module level).
   */
  router?: UiRouter;
  /**
   * Called with a page's title when its PageHeader or DetailHeader mounts
   * (`tabTitle`, or the title if it's plain text), and with null when the
   * page goes, so the app can set the browser tab's title. Pass a stable
   * function.
   */
  onPageTitle?: PageTitleHandler;
}

// The look's rules for Fluent's own parts, wherever they render. Badges keep
// their label on one line: in a narrow flex row, CJK text otherwise wraps a
// character at a time. Surfaces that float (in a portal, outside the page's
// containers) get a hairline on top of their shadow, which barely shows on the
// dark canvas.
const useLookStyles = makeStaticStyles({
  ".fui-Badge": { whiteSpace: "nowrap", flexShrink: "0" },
  ".fui-DialogSurface, .fui-MenuPopover, .fui-PopoverSurface, .fui-Listbox": {
    border: `1px solid ${tokens.colorNeutralStroke2}`,
  },
});

function LookStyles() {
  useLookStyles();
  return null;
}

// Selected text takes a tint of the accent, and scrollbars are thin, with a
// neutral thumb on a clear track in either scheme.
const usePageStyles = makeStaticStyles({
  body: { margin: "0" },
  "::selection": {
    backgroundColor: `color-mix(in srgb, var(--colorBrandBackground, ${DEFAULT_ACCENT}) 22%, transparent)`,
  },
  "::-webkit-scrollbar": { width: "8px", height: "8px" },
  "::-webkit-scrollbar-track": { backgroundColor: "transparent" },
  "::-webkit-scrollbar-thumb": {
    backgroundColor: "rgba(0, 0, 0, 0.16)",
    backgroundClip: "padding-box",
    border: "2px solid transparent",
    borderRadius: "4px",
  },
  "::-webkit-scrollbar-thumb:hover": { backgroundColor: "rgba(0, 0, 0, 0.32)" },
  'html[data-scheme="dark"] ::-webkit-scrollbar-thumb': {
    backgroundColor: "rgba(255, 255, 255, 0.14)",
  },
  'html[data-scheme="dark"] ::-webkit-scrollbar-thumb:hover': {
    backgroundColor: "rgba(255, 255, 255, 0.28)",
  },
});

const subscribeNothing = () => () => {};

// False while hydrating, true from the render after (and at once in a render
// that doesn't hydrate).
function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
}

// <html> in the page's scheme, for what lies outside the provider: the
// overscroll area, the scrollbars, form controls' native parts, the app's CSS
// (--siiway-canvas) and the browser's own bar (theme-color).
function PageScheme({ scheme, both }: { scheme: Scheme; both: boolean }) {
  usePageStyles();
  // Hydrating a page with both schemes, `scheme` is the one the server drew,
  // and <html> has the one the boot script picked, which the page shows. Left
  // as it is until the render after, which brings the app's own scheme.
  const hydrated = useHydrated();
  const hold = both && !hydrated;
  useIsomorphicLayoutEffect(() => {
    if (hold) return;
    const root = document.documentElement;
    const canvas = CANVAS[scheme];
    root.setAttribute("data-scheme", scheme);
    root.style.colorScheme = scheme;
    root.style.backgroundColor = canvas;
    root.style.setProperty("--siiway-canvas", canvas);
    const metas = Array.from(
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'),
    );
    const colors = metas.map((meta) => meta.content);
    for (const meta of metas) meta.content = canvas;
    return () => {
      root.removeAttribute("data-scheme");
      root.style.removeProperty("color-scheme");
      root.style.removeProperty("background-color");
      root.style.removeProperty("--siiway-canvas");
      metas.forEach((meta, i) => (meta.content = colors[i]!));
    };
  }, [scheme, hold]);
  return null;
}

// For bothSchemes: each scheme's tokens, keyed on <html data-scheme>, which the
// boot script sets before the page paints. They outrank FluentProvider's own
// rule for its class, and agree with it once the provider draws the page's
// scheme.
const BOTH_SCHEMES = "siiway-both-schemes";

// Through Griffel, as static styles: the renderer gives them its attributes
// (a CSP nonce) and, on the server, puts them in the head with the rest. One
// hook per accent, made once.
const bothSchemesStyles = new Map<string, () => void>();

function BothSchemes({ accent }: { accent?: string | null }) {
  const key = accent ?? "";
  let useRules = bothSchemesStyles.get(key);
  if (!useRules) {
    useRules = makeStaticStyles(
      (["light", "dark"] as const).map((scheme) =>
        createCSSRuleFromTheme(
          `html[data-scheme="${scheme}"] .${BOTH_SCHEMES}`,
          createTheme({ scheme, accent }),
        ),
      ),
    );
    bothSchemesStyles.set(key, useRules);
  }
  useRules();
  return null;
}

/**
 * Fluent's provider with the SiiWay theme, plus the library's strings and
 * router. Wrap the app in it once, where FluentProvider used to be.
 */
export function UiProvider(props: UiProviderProps) {
  const outer = useContext(UiContext);
  const kept = outer.themeMode;
  if (props.scheme !== undefined) return <Provider {...props} scheme={props.scheme} kept={kept} />;
  // Inside another provider: draw what it draws, whether it keeps the choice
  // or was given a scheme.
  if (outer !== NO_PROVIDER) return <Provider {...props} scheme={outer.scheme} kept={kept} />;
  return <KeepingProvider {...props} />;
}

// The outermost provider without a scheme keeps the person's choice.
function KeepingProvider({ themeMode, ...props }: UiProviderProps) {
  const kept = useThemeMode(themeMode);
  return <Provider {...props} scheme={kept.scheme} kept={kept} />;
}

function Provider({
  scheme,
  kept,
  themeMode: _options,
  page,
  bothSchemes,
  accent,
  locale,
  strings,
  router,
  onPageTitle,
  children,
  ...rest
}: UiProviderProps & { scheme: Scheme; kept: ThemeModeState | null }) {
  const both = !!(page && bothSchemes);
  const theme = useMemo(() => createTheme({ scheme, accent }), [scheme, accent]);
  const resolved = useMemo(() => pickStrings(locale, strings), [locale, strings]);
  const value = useMemo(
    () => ({
      scheme,
      strings: resolved,
      router: router ?? DEFAULT_ROUTER,
      onPageTitle: onPageTitle ?? null,
      themeMode: kept,
      bothSchemes: both,
    }),
    [scheme, resolved, router, onPageTitle, kept, both],
  );
  // Fluent paints its provider colorNeutralBackground1; the page is the canvas,
  // with bothSchemes the one <html> has.
  const canvas = both ? `var(--siiway-canvas, ${CANVAS[scheme]})` : CANVAS[scheme];
  const style: CSSProperties | undefined = page
    ? { backgroundColor: canvas, ...rest.style }
    : rest.style;
  return (
    <FluentProvider
      theme={theme}
      {...rest}
      className={both ? mergeClasses(BOTH_SCHEMES, rest.className) : rest.className}
      style={style}
    >
      <LookStyles />
      {both && <BothSchemes accent={accent} />}
      {page && <PageScheme scheme={scheme} both={both} />}
      <UiContext.Provider value={value}>{children}</UiContext.Provider>
    </FluentProvider>
  );
}
