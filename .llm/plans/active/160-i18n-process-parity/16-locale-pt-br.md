# 16 — Portuguese (Brazil) (`pt-BR`): Translate Catalogs

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

Replace the `pt-BR` English stubs from PR 3 with Portuguese (Brazil) translations so Portuguese (Brazil) reviewers can review one focused pull request.

## Prerequisites

- PR 2 (`feature/i18n-sparse-overrides-status`) and PR 3 (`feature/i18n-register-locales`) are merged into `develop`.
- This prompt runs in its own worktree on `feature/i18n-locale-pt-br`. Do not edit files owned by another locale.

## Branch and PR

- Worktree branch: `feature/i18n-locale-pt-br` (created from updated `develop`).
- Commit subjects include `#160`.
- Commit and push `feature/i18n-locale-pt-br`. Open a pull request into `develop` titled `Translate Portuguese (Brazil) (pt-BR) catalogs (#160)` when `gh pr create` is allowed. Do not merge.
- Under the plan runner, `gh pr create` is not allowed. Push the branch and leave the pull request for the operator.

## Locale Details

- **Canonical code:** `pt-BR`
- **CLDR ICU plural categories:** `one, other`

Confirm exact `pt-BR` matches before base `pt`.

## Ownership (this locale only)

Edit only:

- `apps/web/i18n/originals/pt-BR.json` and `apps/web/i18n/overrides/pt-BR.json`
- `apps/management-web/i18n/originals/pt-BR.json` and `apps/management-web/i18n/overrides/pt-BR.json`
- `packages/helpers-i18n/i18n/originals/pt-BR.json` and `packages/helpers-i18n/i18n/overrides/pt-BR.json`
- this plan file, moved to `.llm/plans/completed/160-i18n-process-parity/16-locale-pt-br.md`

Do **not** edit `ALL_AVAILABLE_LOCALES`, `docs/localization/I18N.md`, `.agents/skills/i18n/reference.md`, or any other locale. PR 3 already registered those shared files. Keep `overrides/pt-BR.json` as `{}\n` unless a human override already exists. Do not set up Hosted Weblate.

## Step-by-Step

1. Run `./org-shared/llm/scripts/check-submodule.sh` first. Stop if it fails.
2. Replace the English stub `originals/pt-BR.json` in all 3 i18n locations with full Portuguese (Brazil) translations. Keep exact key parity and key order matching `en-US.json`. Preserve `{placeholders}`, HTML/XML tags, and ICU plural syntax (`one, other`). Use that language's own capitalization. Do not leave English stubs.
3. Leave sparse `overrides/pt-BR.json` as `{}\n` in all 3 locations.

## Verification (Agent)

- `npm run i18n:compile`
- `npm run i18n:validate`
- `npm run i18n:status`
- `npm run lint` and `npm run type-check`

## Plan Lifecycle

When this prompt finishes and the branch is pushed, move this file to `.llm/plans/completed/160-i18n-process-parity/16-locale-pt-br.md` in this worktree and include that move in the commit. Leave remaining files in `active/`.
