# @siiway/ui-react

## 0.3.0

### Minor Changes

- f0252e1: Add shared list controls, searchable choices, form overlays, and toast notifications:
  
  - `ColumnOptions`, `ColumnResizeHandle`, `useColumnReorder`, `columnTableStyle`, `visibleColumns`, `nextSort`, and `isRowAction` for column visibility, header drag/keyboard reordering with drop indicators, and 96px-minimum column resizing.
  - `FilterBuilder`, `validFilter`, and `matchesWildcard` for AND-combined typed filters with wildcard matching, direct boolean selection, builder/field `allowEmpty` and operator filtering, and in-place condition editing.
  - `SearchSelect` for controlled single and multiple choice with debounced local or remote search, IME handling, async loading/error/empty states, and content-based sizing.
  - `FormOverlay` for popup or right-edge drawer forms with unsaved-changes guards on Escape/backdrop dismiss and immediate explicit Cancel.
  - `ToastProvider` and `useToast` for a deduplicating, hover/focus-pausing notification stack with countdown indicators and actions.
  - Optional page sizing, localized range summaries, first/last controls, and configurable visibility flags on `Pagination`; responsive horizontal scrolling and row-action isolation on `DataList`; shared clipboard fallback (`writeClipboard`) across copy controls; and nested overrides in `pickStrings`.

### Patch Changes

- Updated dependencies [f0252e1]
  - @siiway/ui-core@0.3.0

## 0.2.1

### Patch Changes

- 89ecfe8: Pressing Escape in a popover or menu opened inside `AppShell`'s drawer now closes only that overlay instead of also closing the drawer, and keys already handled by nested controls are left alone.
- Updated dependencies [89ecfe8]
  - @siiway/ui-core@0.2.1

## 0.2.0

### Minor Changes

- d827a62: `AppShell` frames an app: a `sidebar` beside the page, which below `drawerBelow` (960 px, as `TopBar`'s `menuBelow`, or 768) is a drawer that slides in, with an optional `header` above the page (`headerOnlyWithDrawer` for a bar that only opens the drawer). It is CSS, so it renders on the server. While open, the drawer is a modal dialog: focus moves in and stays, the page is inert, and Escape, the backdrop, a link in it, `AppShellClose` or a wider window close it. Closed, it is inert. The library's strings gain `navigation` and `closeNavigation`.
- acd6855: `AuthShell` frames a sign-in page: the site at the top left (`brand`) and a narrow column on the canvas for the form, with `above` for notices over it and `footer` for legal links. `maxWidth` (400 by default) and `gap` (20) size the column.
- cdbad5a: `<UiProvider page bothSchemes>` is for a page rendered once for everyone, such as a static site: it carries both schemes' colours, keyed on `<html data-scheme>`, so the scheme `schemeBootScript` picks shows from the first paint, not the one the page was rendered in. Its canvas, and `useCanvasClass()` under it (`TopBar`, `StatusPage`), read `--siiway-canvas` from `<html>`. Without it, nothing changes.
- 08ca761: The canvas colour reaches the app's CSS and the browser's bar. `schemeBootScript()` and `<UiProvider page>` set `--siiway-canvas` on `<html>`, and each `<meta name="theme-color">` to the canvas. `useCanvasClass()` is exported, for Griffel styles. Put the boot script after the `theme-color` meta, so it can set it.
- 14d38e5: `CommandPalette` can hold the search text itself: leave out `query` and it empties the field each time it opens, reporting the empty text through `onQueryChange`. A row (`CommandItem<T>`) takes `data`, which `onSelect` hands back with it, so you no longer need a lookup from `id` to what the row stands for. Each opening makes the top row active.
- 87cf622: `CopyButton` can carry text: give it `children`, such as "Copy", and it says "Copied" in its place for a moment, with no tooltip. `text` can be a function, called on click, for a value only known then. It takes `icon`, `appearance`, `size` (still a small subtle button by default), `disabled`, which keeps it focusable so its tooltip can say why, and `className`. `useCopy`'s `copy` takes a function too, resolves to `"copied"` or `"failed"`, and reports a failure instead of throwing when the page has no clipboard. A copy soon after another now shows its own outcome for the full time, even when the earlier one finishes last.
- df04309: `DetailHeader` names the browser tab like `PageHeader`: it sends `tabTitle`, or the title when it is plain text, to `<UiProvider onPageTitle>`, and `null` when it unmounts.
- d6f6fe8: `UiProvider` adds the look's global rules, which apps used to copy into their own CSS: floating surfaces (dialogs, menus, popovers, dropdown lists) get a hairline border, and badges don't wrap. With `page`, selected text takes a tint of the accent and scrollbars are thin, with a neutral thumb.
- 0ef48d3: `LoadingPage` is a whole page that is still loading: a large spinner centred on the canvas, with an optional `label` under it saying what's happening. Without one, the spinner is named with the library's new `loading` string ("Loading", "加载中").
- 66c26eb: `MenuPanel` and its parts make an account or preferences menu in the look of `ThemeMenu`'s panel: `MenuPanel` in a `Popover` in place of `PopoverSurface`, `MenuPanelHeader` for the person's name and email, `MenuPanelRow` for a label with a control such as `ThemeSwitch`, `MenuPanelDivider` between groups, and `MenuPanelButton` for an action such as signing out. `ThemeMenu` is built from them.
- 53e99d4: `BackButton` and `StatusPage`'s main and secondary actions are links drawn as buttons, through the app's router, so they open in a new tab on a middle-click and read as links. They were buttons that navigated on click.
- d989ff2: `UiProvider` can keep the person's light or dark choice itself: leave out `scheme`, and give `themeMode` the options `useThemeMode` takes (`storageKey`, `defaultMode`, `cookie`, `initialScheme`) if the defaults don't suit. `ThemeSwitch` and `ThemeMenu` then need no `value` or `onChange`: they show and change that choice. `useUiThemeMode()` gives it to your own components, and a provider inside another, without a `scheme`, draws what the outer one keeps. An app that passes `scheme` works as before. `useThemeMode` returns the same object until something in it changes.
- 4d36c4b: `SideNav` finds the current page itself: an item without `active` asks the router's new, optional `useMatch` hook (`UiRouter.useMatch`, for React Router `(to, end) => useMatch({ path: to, end }) !== null`); one with `active` doesn't, and `end` keeps an item such as `/` from being current on the pages below it. An item with `items` has `end` unless it says otherwise, since its pages are listed under it. A group with `placement: "end"` sits at the bottom of the nav, and a `muted` item is drawn grey at regular weight. `useUiMatch(to, end?)` asks the router from your own components.
- 173c827: A `StatusPage` action can do something instead of opening a page: give it `onClick` instead of `to`, such as reloading after an error or signing in again, and it is a button. Any action takes an `icon`. `StatusPageAction` is a type now, not an interface, and its `to` is optional.
- a36ba61: A server that renders each request can draw the person's light or dark scheme. `schemeBootScript({ cookie })` and `useThemeMode({ cookie })` keep the scheme in a cookie (`SCHEME_COOKIE` is a name for it), and `schemeFromRequest(cookieHeader, hint?, { cookie, defaultMode }?)` reads it back on the server, falling back to the `Sec-CH-Prefers-Color-Scheme` hint when `defaultMode` is `system`. `@siiway/ui-react` re-exports `SCHEME_COOKIE`, `schemeCookie` and `schemeFromRequest`. Pass that to `useThemeMode({ initialScheme })` on the server and the client: it draws that scheme until hydration ends, then follows the real one.
- 134aaa5: `TopBar` takes `menuPosition` (`"end"`, the default, or `"start"`, before the brand) and `menuBelow` (`960`, the default, or `768`), the width its menu button shows from, to match where the app's navigation becomes a drawer.

### Patch Changes

- b75a355: `PageHeader`'s title is the page's `h1`, as `DetailHeader`'s and `StatusPage`'s are, so a page that uses it, or `FormPage`, has a heading for screen readers and the outline. It was text in a heading's size.
- 9c048d6: A page header that unmounts after the next page's header has mounted, as in a route transition, no longer clears the next page's tab title.
- 80cb2c5: `PasswordInput` hides Edge's own reveal and clear buttons, which showed beside its toggle.
- Updated dependencies [d827a62]
- Updated dependencies [08ca761]
- Updated dependencies [0ef48d3]
- Updated dependencies [a36ba61]
  - @siiway/ui-core@0.2.0
