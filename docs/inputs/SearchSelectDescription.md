Pass stable IDs in `value`. Each word matches anywhere in a label, identifier or keyword. Use `remote` with `onQuery` when the caller handles matching; keep the latest response only. Supply `empty`, `noMatch` and a translated `error` separately.

Use `autoOpen` for a newly requested step in a form, such as choosing a filter field.

Typing updates the input immediately. Filtering and `onQuery` wait for a 300 ms pause after typing or composition. Enter applies a pending query immediately; clearing cancels pending work.
