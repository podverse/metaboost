# 03 — Register All 19 Locales with English Stubs (Non-Language-Specific)

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

Register the full 19-locale set in `ALL_AVAILABLE_LOCALES` and add English stub catalogs plus empty sparse overrides for the 17 new locales. After this PR, each locale PR (`04`–`20`) can run in its own worktree without editing shared files.

## Prerequisites

- PR 2 (`feature/i18n-weblate-sparse-overrides`) is merged into `develop`.

## Branch and PR

- Worktree branch: `feature/i18n-register-locales` (created from updated `develop`).
- Commit subjects include `#160`.
- Commit and push `feature/i18n-register-locales`. Open a pull request into `develop` titled `Register 19 locales with English stub catalogs (#160)` when `gh pr create` is allowed. Do not merge.
- Under the plan runner, `gh pr create` is not allowed. Push the branch and leave the pull request for the operator.

## Rules

- Run `./org-shared/llm/scripts/check-submodule.sh` first. Stop if it fails.
- Do **not** add `packages/i18n-catalog`.
- Do **not** write AI translations in this PR. Stubs exist so validate, compile, and locale pickers work before the per-language PRs land.
- Do **not** edit `es` translation files.

## Step-by-Step

1. Set `ALL_AVAILABLE_LOCALES` in [packages/helpers/src/locale/constants.ts](packages/helpers/src/locale/constants.ts) to:
   `en-US`, `es`, `da`, `de`, `el-GR`, `fr`, `ia`, `it`, `ja`, `lt`, `nb`, `nl`, `oc`, `pt`, `pt-BR`, `ru`, `sv`, `ta`, `tr`.
2. For each of the 17 new locales, copy `originals/en-US.json` to `originals/<locale>.json` and write `{}\n` to `overrides/<locale>.json` in:
   - `apps/web/i18n/`
   - `apps/management-web/i18n/`
   - `packages/helpers-i18n/i18n/`
3. Confirm `resolveLocale` and both `request.ts` files resolve `el` to `el-GR`, `nb-NO` to `nb`, and exact `pt-BR` before base `pt`.
4. Update Supported Locales in `docs/localization/I18N.md` and `.agents/skills/i18n/reference.md` to list all 19 codes. Note that new-locale catalogs start as English stubs until the matching locale PR replaces them.

## Verification (Agent)

- `npm run i18n:compile`
- `npm run i18n:validate`
- `npm run i18n:status`
- `npm run lint`, workspace type-check, and unit tests (`packages/helpers`, `packages/helpers-i18n`)

## Plan Lifecycle

When this prompt finishes and the branch is pushed, move this file to `.llm/plans/completed/160-weblate-i18n/03-register-locales.md` in this worktree and include that move in the commit. Leave remaining files in `active/`.
