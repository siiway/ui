Conditions are joined by AND. Keep the applied list in the caller, and reset paging and selection when it changes. A draft remains local until selection or confirmation. Dates use local date-time strings; convert them to the desired time zone before sending them to the server.

Add filter opens the field list. Selecting a field opens its operators, then the value editor. Each applied filter highlights the field and value with a plain-text operator between them.
Editing hides the original chip until you apply or cancel. The field and operator stay compact so the value input can use the remaining space.
Set `allowEmpty` on `FilterBuilder` to offer or hide `empty` and `notEmpty` across fields. By default only set fields offer them. A field's `allowEmpty` overrides that default. Use `operators` on a field for an exact list, or `disabledOperators` on the builder or field to remove individual operators. Existing conditions remain readable and editable.
