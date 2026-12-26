---
"@siiway/ui-core": minor
"@siiway/ui-react": minor
---

Add shared list controls, searchable choices, form overlays, and toast notifications:

- `ColumnOptions`, `ColumnResizeHandle`, `useColumnReorder`, `columnTableStyle`, `visibleColumns`, `nextSort`, and `isRowAction` for column visibility, header drag/keyboard reordering with drop indicators, and 96px-minimum column resizing.
- `FilterBuilder`, `validFilter`, and `matchesWildcard` for AND-combined typed filters with wildcard matching, direct boolean selection, builder/field `allowEmpty` and operator filtering, and in-place condition editing.
- `SearchSelect` for controlled single and multiple choice with debounced local or remote search, IME handling, async loading/error/empty states, and content-based sizing.
- `FormOverlay` for popup or right-edge drawer forms with unsaved-changes guards on Escape/backdrop dismiss and immediate explicit Cancel.
- `ToastProvider` and `useToast` for a deduplicating, hover/focus-pausing notification stack with countdown indicators and actions.
- Optional page sizing, localized range summaries, first/last controls, and configurable visibility flags on `Pagination`; responsive horizontal scrolling and row-action isolation on `DataList`; shared clipboard fallback (`writeClipboard`) across copy controls; and nested overrides in `pickStrings`.
