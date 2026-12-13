# Screen reader support is required

Every screen and component we ship must be usable with desktop screen readers, including
VoiceOver. This is a shipping requirement, not a polish pass.

**A screen reader user must never get less information than a sighted user.** If sighted users can
tell a tab is selected, a button is disabled, or a filter is active, assistive technology must be
able to tell too.

## Improve as you go

When you touch a component, leave it more accessible than you found it. Adding a missing
`aria-label` to code you are already editing is **in scope** and does not need to be asked about.
Do not rewrite unrelated files to chase coverage — fix what you touch.

## A test id is not accessibility

`data-testid` exists for Playwright. It is invisible to assistive technology. A control with a
test id and no accessible name is **unlabeled**.

## Web — `apps/web`, `apps/management-web`, `packages/ui`

| Requirement          | How                                                                              |
| -------------------- | -------------------------------------------------------------------------------- |
| Accessible name      | Visible text, or `aria-label` / `aria-labelledby` when there is none             |
| Icon-only buttons    | **Always** `aria-label`; the icon itself gets `aria-hidden`                      |
| Images               | Meaningful `alt`, or `alt=""` when purely decorative                             |
| State                | `aria-expanded`, `aria-current`, `aria-pressed`, `aria-checked`, `aria-selected` |
| Async updates        | `aria-live` for notices and results that appear later                            |
| Forms                | Associated `<label>`, plus `aria-invalid` and `aria-describedby` on error        |
| Interactive elements | Real `<button>` / `<a>`; never a `div` with `onClick`                            |
| Keyboard             | Everything reachable and operable by keyboard, with a visible focus ring         |
| Dialogs              | `role="dialog"`, `aria-modal`, an accessible name, and focus moved into it       |

## i18n

All accessible names are user-facing strings. App screens resolve them through that app's
`i18n/originals`. `packages/ui` receives the already-localized string as a prop. See
**i18n-user-facing-strings** and **shared-ui-i18n**.

## New work has no excuse

Any **new** screen or component must be accessible when it lands. "Add accessibility later"
is not an acceptable plan step, and a plan that omits it is incomplete. Include screen reader
behavior in acceptance criteria the same way you include empty and error states.

## Related

- **i18n-user-facing-strings** — accessible names are localized strings
- **shared-ui-i18n** — shared components do not embed those strings
- **reusable-components** — centralize labeling in shared primitives
- **focus-outline-visible** / **single-focus-indicator** — one visible focus ring
