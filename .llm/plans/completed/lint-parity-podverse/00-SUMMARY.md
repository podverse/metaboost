# Lint parity with Podverse

Sweep date: Dec 21, 2026. This file records the recommendation. The pull requests live in the `lint-*` directories named in `.llm/plans/completed/lint-follow-ups.md`.

## What Podverse finished

On Podverse `origin/develop`, https://github.com/podverse/podverse/pull/965 enabled:

- `@typescript-eslint/consistent-type-assertions` with `assertionStyle: 'never'`
- `localExports/no-default-export`
- `no-restricted-globals` for `fetch`
- `configEnv/no-config-env-default`

A follow-up commit then parsed JSON as `unknown` and narrowed at the readers.

Podverse also cleaned `console.log`, `console.info`, and `console.debug` in checked source, including startup validation.

## What MetaBoost already matches

- Base ESLint rules, import sort, relative `.js` extensions, `no-console` allowlist
- Config env-default rule is already on
- The same three large rules are present as commented blocks
- Follow-up plan directories already exist for those blocks and for console cleanup
- `eslint-rules/no-default-export.mjs` matches the Podverse copy

## What is still worthwhile

Enable the same three rules in MetaBoost, then do the JSON `unknown` pass. Current ESLint counts with the type-assertion rule turned on in a dry run:

| Area | ESLint hits |
| --- | --- |
| `apps/api` | 159 |
| `apps/management-api` | 95 |
| `apps/web` | 38 |
| `apps/management-web` | 53 |
| `packages` | 63 |

Raw `fetch` still appears in 14 files. Named-export leftovers are still the three files named in `lint-enable-named-exports`. Console calls remain behind `eslint-disable no-console` in startup validation, sidecars, and `validate-env.ts`.

Keep the existing five type-assertion pull requests. MetaBoost has no mobile, workers, or MCP app, so those Podverse splits do not apply.

## What not to copy

- Podverse media-player, partytime, NWC, and listener-id lint blocks
- Podverse MCP fetch ignore
- A MetaBoost config-defaults pull request
- org-shared ESLint in `@podverse/org-*` packages
- Deleting `avoid-type-assertions` or shrinking `prefer-named-exports` before MetaBoost enables those rules

## org-shared

Shared prose for a commented rule comes out only after both products have enabled it. Podverse has enabled the three rules. MetaBoost has not. Leave the skills in place until the MetaBoost pull requests land, then run `org-shared/.llm/plans/completed/lint-guidance-after-metaboost/`.

`config-type-safety` stays. The lint rule covers defaults in `config/index.ts`. The skill still covers the `!` assertion and startup validation.
