---
name: i18n
description: Use when adding or editing translation keys, locales, or generated translations.
---

# i18n in MetaBoost

Agents write `originals/`. Humans write sparse `overrides/`. Compile merges catalog layers into
each app and leaves override files unchanged. From the repo root, run `npm run i18n:sync`,
`npm run i18n:compile`, `npm run i18n:validate`, and `npm run i18n:status`.

Key layout and the add-a-key steps are in [reference.md](reference.md).
