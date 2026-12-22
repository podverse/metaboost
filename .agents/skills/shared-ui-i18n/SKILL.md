---
name: shared-ui-i18n
description: Use when adding copy to @metaboost/ui. The package takes strings as props. Apps localize them.
---

# Shared UI and i18n

## Do

- Keep `packages/ui` **framework-agnostic**: do not import `next-intl` or read app message catalogs inside `@metaboost/ui`.
- Pass **all** user-visible strings, `aria-label`, `title`, empty states, and loading text from the app via props.
- For one string, a required prop whose name ends in `Label` (for example `Tabs` `navAriaLabel`).
  For several strings, one required `labels` prop of an exported `<Component>Labels` type (for
  example `Pagination` `labels: PaginationLabels`).
- The pass-all-strings bullet also allows `children` or `ReactNode` the app already produced.
- New copy-bearing props still get keys in `packages/i18n-catalog`. Also record the prop in
  `packages/ui/I18N-KEYS.md`.
- When adding new copy-bearing props, add keys to the correct catalog layer
  `originals/en-US.json` and keep other locales in sync (see **i18n** skill and
  **i18n-locale-language** rule). Shared copy used by both apps goes in `shared`.

## Do not

- Do not hardcode English — or any single locale — in shared components as **defaults** for text that end users or assistive tech will see.
- Do not add “temporary” English defaults in `@metaboost/ui` to save app wiring; wire the app instead.
- An internal `throw new Error(...)` for developer misuse is fine.

## Review checklist

- Any new string literal in `packages/ui` shown in the UI or read by AT → move to app props.
- Formatting with ICU variables (`{name}`) stays in app `t(...)` calls, not inside `@metaboost/ui`.
- Layout primitives follow the same rule. No baked-in copy. Apps pass localized strings.
