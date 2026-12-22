# 10 — Japanese (`ja`): Translate Catalogs

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

Replace the `ja` English stubs from plan 03 with Japanese translations. This stays on the single branch `feature/i18n-weblate`.

## Prerequisites

- Plans 01–03 are done on this same worktree branch. Earlier locale plans in this set may already have landed on the branch. Do not wait for a merge into `develop`.
- Do not edit files owned by another locale.

## Branch and PR

- Worktree branch: `feature/i18n-weblate`.
- Commit subjects include `#160`.
- Commit and push `feature/i18n-weblate`. Do not open a pull request from this prompt.
- Do not merge.

## Locale Details

- **Canonical code:** `ja`
- **CLDR ICU plural categories:** `other only`

## Ownership (this locale only)

Edit only:

- `apps/web/i18n/originals/ja.json` and `apps/web/i18n/overrides/ja.json`
- `apps/management-web/i18n/originals/ja.json` and `apps/management-web/i18n/overrides/ja.json`
- `packages/helpers-i18n/i18n/originals/ja.json` and `packages/helpers-i18n/i18n/overrides/ja.json`
- this plan file, moved to `.llm/plans/completed/160-weblate/10-locale-ja.md`

Do **not** edit `ALL_AVAILABLE_LOCALES`, `docs/localization/I18N.md`, `.agents/skills/i18n/reference.md`, or any other locale. Plan 03 already registered those shared files. Keep `overrides/ja.json` as `{}\n` unless a human override already exists. Do not add Weblate scripts.

## Step-by-Step

1. Run `./org-shared/llm/scripts/check-submodule.sh` first. Stop if it fails.
2. Replace the English stub `originals/ja.json` in all 3 i18n locations with full Japanese translations. Keep exact key parity and key order matching `en-US.json`. Preserve `{placeholders}`, HTML/XML tags, and ICU plural syntax (`other only`). Use that language's own capitalization. Do not leave English stubs.
3. Leave sparse `overrides/ja.json` as `{}\n` in all 3 locations.

## Verification (Agent)

- `npm run i18n:compile`
- `npm run i18n:validate`
- `npm run i18n:status`
- `npm run lint` and `npm run type-check`

## Plan Lifecycle

When this prompt finishes and the branch is pushed, move this file to `.llm/plans/completed/160-weblate/10-locale-ja.md` in this worktree and include that move in the commit. Leave remaining files in `active/`.
