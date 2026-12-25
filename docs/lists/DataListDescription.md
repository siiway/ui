A list with columns, lighter than a table: rows open a page or select
something, secondary columns hide on narrow screens, and a chevron marks rows
that lead somewhere. `ListSearch` goes above it and `Pagination` below.

Cells keep a minimum width, so a list narrower than its columns — a portrait
phone — scrolls sideways instead of squeezing them to a few characters; the
first column, its name and subtitle, is always kept.

`ListSearch` is a search box above a list, with filters or buttons beside it
as `children`. Pair it with
[`useDebouncedSearch`](?path=/docs/hooks-more-hooks--docs) to search as
people type.

`Pagination` shows first, previous, next and last as chevron buttons, the page
as "2 / 5", the range and total, the rows per page, and a box to jump to a
page. Each button is labelled for screen readers and on hover. Its text comes
from the [library's strings](?path=/docs/guides-strings--docs).
