# 01 — Consolidate Duplicate Catalog Keys (Within Each App)

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

Reduce translator workload before adding 17 new locales by consolidating context-safe duplicate English keys **within** `apps/web/i18n/originals/` and **within** `apps/management-web/i18n/originals/`. Keep `apps/web`, `apps/management-web`, and `packages/helpers-i18n` separate. Do **not** introduce `packages/i18n-catalog`.

A previous scan found 1,189 total keys (`web` 566, `management-web` 610, `helpers-i18n` 13). Re-scan on current `develop` before editing. Cross-app identical keys stay in both apps so a later Weblate project can reuse translations across `web` and `management-web`.

## Branch and PR

- Worktree branch: `chore/i18n-consolidate-keys` (created from clean `develop`).
- Commit subjects include `#160`.
- Commit and push `chore/i18n-consolidate-keys`. Open a pull request into `develop` titled `Consolidate duplicate i18n keys within web and management-web (#160)` when `gh pr create` is allowed. Do not merge.
- Under the plan runner, `gh pr create` is not allowed. Push the branch and leave the pull request for the operator.

## Rules

- Run `./org-shared/llm/scripts/check-submodule.sh` first. Stop if it fails.
- Do **not** add `packages/i18n-catalog`. Keep MetaBoost's 3 i18n trees.
- Update both existing locales (`en-US`, `es`) in `originals/` together and keep exact key order matching `en-US.json`.
- Keep `packages/ui/I18N-KEYS.md` in sync if any `ui.*` key path changes.
- Keep `ui.*` / `auth.*` / `common.*` key paths aligned between `apps/web` and `apps/management-web` where they already match.
- Do not set up Hosted Weblate. Do not add Weblate scripts.

## Step-by-Step

1. Scan `apps/web/i18n/originals/en-US.json` and `apps/management-web/i18n/originals/en-US.json` for within-app exact duplicates (examples: repeated `Delete`, `Cancel`, `Log in`, `Sign up`, `Email`, `Password`, `Back to log in`, `Edit`, `Actions`, `Profile`, `Change password`, `Reset password`).
2. Consolidate unambiguous within-app duplicates onto canonical keys (`common.*` or the shared namespace in that app). Keep context-sensitive short words separate when grammar or gender varies across languages.
3. Update all callsites in `apps/web/src/`, `apps/management-web/src/`, `packages/ui/I18N-KEYS.md`, and unit tests.
4. Run `npm run i18n:compile` and `npm run i18n:validate`, and record before/after leaf key counts in the PR description.

## Verification (Agent)

- `npm run i18n:compile`
- `npm run i18n:validate`
- `npm run lint`
- `npm run type-check`
- Narrow unit tests covering modified components.

## Plan Lifecycle

When this prompt finishes and the branch is pushed, move this file to `.llm/plans/completed/160-i18n-process-parity/01-consolidate-keys.md` in this worktree and include that move in the commit. Leave remaining files in `active/`.
