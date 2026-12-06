---
name: styles-source-of-truth
description: Design tokens, themes, mixins, and reset live in @metaboost/ui. Apps consume them via @metaboost/ui/styles/* — do not duplicate tokens in app SCSS.
---

# styles-source-of-truth

## Source of truth

Color values come from `@podverse/org-tokens`. `packages/ui/src/styles/` is the canonical home
for how MetaBoost applies them:

- Design tokens (SCSS variables + CSS custom properties): `_variables.scss`. Color names there
  are aliases of the org properties (`var(--text-color-primary)` and the rest). Spacing,
  breakpoints, and type stay MetaBoost's.
- Themes on **`[data-ui-theme]`** (`graphite`, `graphite-light`, `dracula`): `_themes.scss`
  loads `@podverse/org-tokens/css/tokens.css`. `graphite` is the default. The document element
  uses `graphite-light` so portaled UI has a palette.
- MetaBoost-only properties (`--color-overlay-backdrop`, `--color-overlay-backdrop-opaque`,
  `--textarea-min-rows`): `_overrides.scss`, loaded after the org tokens, for each theme above.
- Shared SCSS mixins: `_mixins.scss`
- CSS reset: `_reset.scss`

## Usage in apps

```scss
@use '@metaboost/ui/styles/themes';
@use '@metaboost/ui/styles/variables' as *;
@use '@metaboost/ui/styles/mixins' as *;
@use '@metaboost/ui/styles/reset';
```

Load themes first so the org CSS import precedes other rules.

Use CSS variables in module SCSS:

```scss
.card {
  padding: $space-4;
  color: var(--text-color-primary);
  background-color: var(--background-color-primary);
}
```

## Rules

- **No `var()` fallbacks:** Do not use `var(--token, fallback)` in SCSS/CSS (see
  **css-custom-properties-no-var-fallbacks** rule). Missing tokens belong in the org package or
  in `_overrides.scss`, not masked with a second `var()` argument.
- **Buttons and controls:** Never rely on the browser default `<button>` background. Always set
  `background-color` and `color` using theme tokens so variants stay readable on **every**
  `[data-ui-theme]` (`graphite`, `graphite-light`, `dracula`).
- Do **not** add new tokens to `apps/web/src/styles/...` or `apps/management-web/src/styles/...`
  except app layout glue that imports package styles. A color that already has an org name uses
  that name. A MetaBoost-only property goes in `_overrides.scss` for every MetaBoost theme.
- If page/module styles repeat across multiple pages (forms, table wrappers, badges, header
  action rows), prefer a reusable React component in `@metaboost/ui` rather than duplicated
  SCSS blocks.
- Non-theme values (spacing, radii, dialog widths, etc.) live in `_variables.scss`.
- Default selected theme: **`graphite`**. Apps set `data-ui-theme` on a root wrapper.
- If you change a value used by both apps, change it in `packages/ui/src/styles/` or in
  `@podverse/org-tokens`, and verify web and management-web E2E smoke targets.

## When to break this skill

Never. Token duplication is the bug class this skill exists to prevent.
