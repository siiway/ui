An app's frame: the sidebar beside the page, and below `drawerBelow` (960 px,
the default, or 768) a drawer that slides in over it. It is CSS, so the server renders it
as the browser will.

- `sidebar` fills the sidebar top to bottom: the brand with `AppShellClose`
  at the end of its row, search, a `SideNav`, an account menu.
- `header` goes above the page, such as a `TopBar` with `onMenu` opening the
  drawer and `menuBelow` at the same width (both default to 960). `headerOnlyWithDrawer` shows
  it only where the sidebar is a drawer.
- The page goes in `children`, in the scrolling `main` landmark.

The drawer is a modal dialog while open: focus moves into it, Tab stays in
it, and the page behind is inert. Escape (when not handled by a popover or menu
inside it), the backdrop, a link in it, `AppShellClose` or the window growing
past the width close it, through `onOpenChange`, and focus returns where it was,
or to the page when that has gone from view. Closed, it is inert from the moment
it starts to slide out.
