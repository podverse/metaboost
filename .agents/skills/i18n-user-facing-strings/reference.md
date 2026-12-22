# User-facing strings must use i18n

Every string a user (or assistive technology) can see or hear on a **user-facing surface** must
resolve through i18n — not a hardcoded single-locale literal in component or source files.

## Surfaces

| Surface                           | Runtime                   | Where the string lives                                                            |
| --------------------------------- | ------------------------- | --------------------------------------------------------------------------------- |
| `apps/web`                        | next-intl                 | `packages/i18n-catalog` (`shared` + `consumer`) via `useTranslations()` / `t()`   |
| `apps/management-web`             | next-intl                 | `packages/i18n-catalog` (`shared` + `management`) via `useTranslations()` / `t()` |
| API email and password validation | `@metaboost/helpers-i18n` | `packages/helpers-i18n/i18n/originals/`                                           |

UI strings are authored in `packages/i18n-catalog`. **shared-ui-i18n** stays the rule for
`packages/ui`.

## Do

- Localize labels, titles, placeholders, empty states, loading text, error and success copy,
  navigation titles and tab labels, `aria-label`, and button text via `t()`.
- Write English chrome in **title case** and sentences in **sentence case** — see
  **ui-copy-casing**.
- Add a new app string to the correct `packages/i18n-catalog/<layer>/originals/en-US.json`. Add a
  new password-validation or email subject/body string to
  `packages/helpers-i18n/i18n/originals/en-US.json`.
- Keep `es.json` in the same tree in the same key order. Spanish values stay Spanish. Agents
  write `originals/` only. Follow the **i18n** skill (`i18n:sync`, `i18n:compile`,
  `i18n:validate`, `i18n:status`) and **i18n-locale-language**. Do not edit `overrides/`.
- Keep `@metaboost/ui` string-free: apps pass already-localized strings as props
  (**shared-ui-i18n**).

## Reason-mapped copy

When a dialog, notice, banner, or similar message chooses copy from a typed reason or status
union:

- Map with an **exhaustive `switch`** — one case per union member. TypeScript must fail if a
  reason is added and the switch is not updated.
- Do **not** use a nested ternary whose last branch is a default `t(...)`. That last branch is a
  silent fallback.
- Do **not** treat “hidden” or `null` as a reason that maps to copy. Hide with visibility; keep
  the last explicit reason so a fade-out cannot swap the message.
- Missing-data placeholders (`title ?? t('…')`) and operator/dev errors are not this rule.

## Do not

- Do not ship hardcoded English (or any one locale) for product UI in app screens, shared UI
  defaults, or API email bodies.
- Do not edit `i18n/compiled/` by hand.

## Exempt

- Debug-only panels and intentionally temporary placeholder scaffold text until the real screen
  ships (then convert). See **deferred-feature-placeholders**.
- Internal developer errors (`throw new Error('...')` for misuse) and non-UI env/validation
  messages aimed at operators.
- API **structural** error messages that stay American English by product policy (see `AGENTS.md`).
  Password-validation text and email content are localized, not structural.

## Review checklist

- New or edited user-visible string in `apps/web` or `apps/management-web` → the correct catalog
  layer plus `t()`.
- New password-validation or email copy → `packages/helpers-i18n` originals, not a literal in
  `apps/api/src/lib/mailer/`.
- Same words in both apps → one key in `packages/i18n-catalog/shared`.
