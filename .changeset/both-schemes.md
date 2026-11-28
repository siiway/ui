---
"@siiway/ui-react": minor
---

`<UiProvider page bothSchemes>` is for a page rendered once for everyone, such as a static site: it carries both schemes' colours, keyed on `<html data-scheme>`, so the scheme `schemeBootScript` picks shows from the first paint, not the one the page was rendered in. Its canvas, and `useCanvasClass()` under it (`TopBar`, `StatusPage`), read `--siiway-canvas` from `<html>`. Without it, nothing changes.
