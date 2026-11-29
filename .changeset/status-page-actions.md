---
"@siiway/ui-react": minor
---

A `StatusPage` action can do something instead of opening a page: give it `onClick` instead of `to`, such as reloading after an error or signing in again, and it is a button. Any action takes an `icon`. `StatusPageAction` is a type now, not an interface, and its `to` is optional.
