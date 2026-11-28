The panel of an account or preferences menu, with rows that hold controls,
which a Fluent `Menu` can't. Put `MenuPanel` in a `Popover` where
`PopoverSurface` would go, and fill it with:

- `MenuPanelHeader`: the person's name, and a line such as their email.
- `MenuPanelRow`: a label with a control at the end, such as `ThemeSwitch`.
- `MenuPanelDivider`: a line between groups of rows.
- `MenuPanelButton`: a row that does something, such as signing out.

`ThemeMenu` is one of these with a single row.
