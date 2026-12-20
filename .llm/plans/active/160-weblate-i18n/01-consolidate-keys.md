# 01 — Consolidate Duplicate Catalog Keys (Within Each App)

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

Reduce translator workload before adding 17 new locales by consolidating context-safe duplicate English keys **within** `apps/web/i18n/originals/` and **within** `apps/management-web/i18n/originals/`, keeping `apps/web`, `apps/management-web`, and `packages/helpers-i18n` separate per MetaBoost's i18n architecture (do **not** introduce `packages/i18n-catalog`).

A baseline scan found 1,189 total keys (`web` 566, `management-web` 610, `helpers-i18n` 13) with 244 exact-duplicate groups (41 within-app duplicates and 493 cross-app mirrors between `web` and `management-web`; cross-app identical keys are handled automatically via Weblate translation propagation in step 20, while within-app duplicates should be consolidated here).

## Branch and PR

- Worktree branch: `chore/i18n-consolidate-keys` (created from clean `develop`).
- Commit subjects include `#160`.
- Commit and push `chore/i18n-consolidate-keys`. Open a pull request into `develop` titled `Consolidate duplicate i18n keys within web and management-web (#160)` when `gh pr create` is allowed. Do not merge.
- Under the plan runner, `gh pr create` is not allowed. Push the branch and leave the pull request for the operator.

## Rules

- Run `./org-shared/llm/scripts/check-submodule.sh` first. Stop if it fails.
- Do **not** add `packages/i18n-catalog`. Keep MetaBoost's 3 i18n trees (`apps/web/i18n`, `apps/management-web/i18n`, `packages/helpers-i18n/i18n`).
- Update both existing locales (`en-US`, `es`) in `originals/` together and keep exact key order matching `en-US.json`.
- Keep `packages/ui/I18N-KEYS.md` in sync if any `ui.*` key path changes.
- Keep `ui.*` / `auth.*` / `common.*` key paths aligned between `apps/web` and `apps/management-web` where they already match so Weblate's translation propagation reuses translations automatically across both components.

## Step-by-Step

1. Scan `apps/web/i18n/originals/en-US.json` and `apps/management-web/i18n/originals/en-US.json` for within-app exact duplicates (examples: repeated `Delete`, `Cancel`, `Log in`, `Sign up`, `Email`, `Password`, `••••••••`, `you@example.com`, `Back to log in`, `Edit`, `Actions`, `Profile`, `Change password`, `Reset password`).
2. Consolidate unambiguous within-app duplicates onto canonical keys (`common.*` or the shared namespace in that app) while keeping context-sensitive short words separate when grammar/gender varies across languages.
3. Update all callsites in `apps/web/src/`, `apps/management-web/src/`, `packages/ui/I18N-KEYS.md`, and unit tests.
4. Run `npm run i18n:compile` and `npm run i18n:validate`, and record before/after leaf key counts in the PR description.

## Verification (Agent)

- `npm run i18n:compile`
- `npm run i18n:validate`
- `npm run lint`
- `npm run type-check` (or workspace type-checks for `apps/web`, `apps/management-web`)
- Narrow unit tests covering modified components/helpers.

## Plan Lifecycle

When this prompt finishes and the branch is pushed, move this file to `.llm/plans/completed/160-weblate-i18n/01-consolidate-keys.md` in this worktree and include that move in the commit. Leave remaining files in `active/`.
