---
"@siiway/ui-core": minor
"@siiway/ui-react": minor
---

`AppShell` frames an app: a `sidebar` beside the page, which below `drawerBelow` (768 or 960 px) is a drawer that slides in, with an optional `header` above the page (`headerOnlyWithDrawer` for a bar that only opens the drawer). It is CSS, so it renders on the server. While open, the drawer is a modal dialog: focus moves in, the page is inert, and Escape, the backdrop, a link in it, `AppShellClose` or a wider window close it. Closed, it is out of the tab order. The library's strings gain `navigation` and `closeNavigation`.
