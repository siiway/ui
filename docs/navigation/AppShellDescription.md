An app's frame: the sidebar beside the page, and below `drawerBelow` (768 or
960 px) a drawer that slides in over it. It is CSS, so the server renders it
as the browser will.

- `sidebar` fills the sidebar top to bottom: the brand with `AppShellClose`
  at the end of its row, search, a `SideNav`, an account menu.
- `header` goes above the page, such as a `TopBar` with `onMenu` opening the
  drawer and `menuBelow` set to the same width. `headerOnlyWithDrawer` shows
  it only where the sidebar is a drawer.
- The page goes in `children`, in the scrolling `main` landmark.

The drawer is a modal dialog while open: focus moves into it and the page
behind is inert. Escape, the backdrop, a link in it, `AppShellClose` or the
window growing past the width close it, through `onOpenChange`, and focus
returns where it was. Closed, it is out of the tab order.
