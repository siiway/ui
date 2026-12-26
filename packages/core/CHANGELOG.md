# @siiway/ui-core

## 0.3.0

### Minor Changes

- f0252e1: Add shared list controls, searchable choices, form overlays, and toast notifications:
  
  - `ColumnOptions`, `ColumnResizeHandle`, `useColumnReorder`, `columnTableStyle`, `visibleColumns`, `nextSort`, and `isRowAction` for column visibility, header drag/keyboard reordering with drop indicators, and 96px-minimum column resizing.
  - `FilterBuilder`, `validFilter`, and `matchesWildcard` for AND-combined typed filters with wildcard matching, direct boolean selection, builder/field `allowEmpty` and operator filtering, and in-place condition editing.
  - `SearchSelect` for controlled single and multiple choice with debounced local or remote search, IME handling, async loading/error/empty states, and content-based sizing.
  - `FormOverlay` for popup or right-edge drawer forms with unsaved-changes guards on Escape/backdrop dismiss and immediate explicit Cancel.
  - `ToastProvider` and `useToast` for a deduplicating, hover/focus-pausing notification stack with countdown indicators and actions.
  - Optional page sizing, localized range summaries, first/last controls, and configurable visibility flags on `Pagination`; responsive horizontal scrolling and row-action isolation on `DataList`; shared clipboard fallback (`writeClipboard`) across copy controls; and nested overrides in `pickStrings`.

## 0.2.1

### Patch Changes

- 89ecfe8: `schemeBootScript` falls back to light instead of throwing in environments without `matchMedia`.

## 0.2.0

### Minor Changes

- d827a62: `AppShell` frames an app: a `sidebar` beside the page, which below `drawerBelow` (960 px, as `TopBar`'s `menuBelow`, or 768) is a drawer that slides in, with an optional `header` above the page (`headerOnlyWithDrawer` for a bar that only opens the drawer). It is CSS, so it renders on the server. While open, the drawer is a modal dialog: focus moves in and stays, the page is inert, and Escape, the backdrop, a link in it, `AppShellClose` or a wider window close it. Closed, it is inert. The library's strings gain `navigation` and `closeNavigation`.
- 08ca761: The canvas colour reaches the app's CSS and the browser's bar. `schemeBootScript()` and `<UiProvider page>` set `--siiway-canvas` on `<html>`, and each `<meta name="theme-color">` to the canvas. `useCanvasClass()` is exported, for Griffel styles. Put the boot script after the `theme-color` meta, so it can set it.
- 0ef48d3: `LoadingPage` is a whole page that is still loading: a large spinner centred on the canvas, with an optional `label` under it saying what's happening. Without one, the spinner is named with the library's new `loading` string ("Loading", "加载中").
- a36ba61: A server that renders each request can draw the person's light or dark scheme. `schemeBootScript({ cookie })` and `useThemeMode({ cookie })` keep the scheme in a cookie (`SCHEME_COOKIE` is a name for it), and `schemeFromRequest(cookieHeader, hint?, { cookie, defaultMode }?)` reads it back on the server, falling back to the `Sec-CH-Prefers-Color-Scheme` hint when `defaultMode` is `system`. `@siiway/ui-react` re-exports `SCHEME_COOKIE`, `schemeCookie` and `schemeFromRequest`. Pass that to `useThemeMode({ initialScheme })` on the server and the client: it draws that scheme until hydration ends, then follows the real one.
