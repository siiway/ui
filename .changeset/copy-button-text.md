---
"@siiway/ui-react": minor
---

`CopyButton` can carry text: give it `children`, such as "Copy", and it says "Copied" in its place for a moment, with no tooltip. `text` can be a function, called on click, for a value only known then. It takes `icon`, `appearance`, `size` (still a small subtle button by default), `disabled`, which keeps it focusable so its tooltip can say why, and `className`. `useCopy`'s `copy` takes a function too, resolves to `"copied"` or `"failed"`, and reports a failure instead of throwing when the page has no clipboard. A copy soon after another now shows its own outcome for the full time, even when the earlier one finishes last.
