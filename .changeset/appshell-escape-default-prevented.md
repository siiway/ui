---
"@siiway/ui-react": patch
---

Pressing Escape in a popover or menu opened inside `AppShell`'s drawer now closes only that overlay instead of also closing the drawer, and keys already handled by nested controls are left alone.
