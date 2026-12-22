# 03 — Register All 19 Locales with English Stubs

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

Register the full 19-locale set in `ALL_AVAILABLE_LOCALES` and add English stub catalogs plus empty sparse overrides for the 17 new locales. After this PR, each locale PR (`04`–`20`) can run in its own worktree without editing shared files.

## Prerequisites

- PR 2 (`feature/i18n-sparse-overrides-status`) is merged into `develop`.

## Branch and PR

- Worktree branch: `feature/i18n-register-locales` (created from updated `develop`).
- Commit subjects include `#160`.
- Commit and push `feature/i18n-register-locales`. Open a pull request into `develop` titled `Register 19 locales with English stub catalogs (#160)` when `gh pr create` is allowed. Do not merge.
- Under the plan runner, `gh pr create` is not allowed. Push the branch and leave the pull request for the operator.

## Rules

- Run `./org-shared/llm/scripts/check-submodule.sh` first. Stop if it fails.
- Do **not** add `packages/i18n-catalog`.
- Do **not** write translations in this PR. Stubs exist so validate, compile, and locale pickers work before the per-language PRs land.
- Do **not** edit `es` translation files except where PR 2 already added shared language-name keys.
- Do **not** set up Hosted Weblate.

## Step-by-Step

1. Set `ALL_AVAILABLE_LOCALES` in [packages/helpers/src/locale/constants.ts](packages/helpers/src/locale/constants.ts) to:
   `en-US`, `es`, `fr`, `el-GR`, `da`, `de`, `ia`, `it`, `ja`, `lt`, `nb`, `nl`, `oc`, `pt`, `pt-BR`, `ru`, `sv`, `ta`, `tr`.
2. For each of the 17 new locales, copy `originals/en-US.json` to `originals/<locale>.json` and write `{}\n` to `overrides/<locale>.json` in:
   - `apps/web/i18n/`
   - `apps/management-web/i18n/`
   - `packages/helpers-i18n/i18n/`
3. Fix locale detection so aliases resolve after the new codes exist:
   - [apps/web/src/i18n/request.ts](apps/web/src/i18n/request.ts)
   - [apps/management-web/src/i18n/request.ts](apps/management-web/src/i18n/request.ts)
   - [packages/helpers-i18n/src/backend/resolve-locale.ts](packages/helpers-i18n/src/backend/resolve-locale.ts)
   - `el` and `el-GR` resolve to `el-GR`. `nb-NO` and `nb_NO` resolve to `nb`. Exact `pt-BR` wins over base `pt`. Case-insensitive `_` becomes `-`.
   - Add unit tests for those aliases. Put helpers-i18n tests next to `resolve-locale.ts`. Put web/management-web tests next to the request helpers if those helpers can be imported; otherwise extract a shared matcher in `@metaboost/helpers` and test it there.
4. Update Supported Locales in `docs/localization/I18N.md` and `.agents/skills/i18n/reference.md` to list all 19 codes. Note that new-locale catalogs start as English stubs until the matching locale PR replaces them.
5. Confirm sidecar env examples still document `DEFAULT_LOCALE` and `SUPPORTED_LOCALES`. Do not change deployed env values in this PR.

## Verification (Agent)

- `npm run i18n:compile`
- `npm run i18n:validate`
- `npm run i18n:status`
- `npm run lint`, `npm run type-check`, and unit tests (`packages/helpers`, `packages/helpers-i18n`, `apps/web`)

## Plan Lifecycle

When this prompt finishes and the branch is pushed, move this file to `.llm/plans/completed/160-i18n-process-parity/03-register-locales.md` in this worktree and include that move in the commit. Leave remaining files in `active/`.
