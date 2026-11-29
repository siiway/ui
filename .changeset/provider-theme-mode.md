---
"@siiway/ui-react": minor
---

`UiProvider` can keep the person's light or dark choice itself: leave out `scheme`, and give `themeMode` the options `useThemeMode` takes (`storageKey`, `defaultMode`, `cookie`, `initialScheme`) if the defaults don't suit. `ThemeSwitch` and `ThemeMenu` then need no `value` or `onChange`: they show and change that choice. `useUiThemeMode()` gives it to your own components, and a provider inside another, without a `scheme`, draws what the outer one keeps. An app that passes `scheme` works as before. `useThemeMode` returns the same object until something in it changes.
