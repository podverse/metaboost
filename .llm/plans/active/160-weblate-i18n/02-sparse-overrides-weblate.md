# 02 — Sparse Human-Verified Overrides and Weblate Tooling

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

Make MetaBoost's `overrides/*.json` files sparse and Weblate-compatible across `apps/web`, `apps/management-web`, and `packages/helpers-i18n`, add `npm run i18n:status` for verification tracking (`en-US` = verified baseline, sparse `overrides/` = human-verified, `originals/` = AI drafts needing review), pre-populate all 19 `settings.languages.*` labels in `en-US` and `es` so each new locale PR (`04`–`20`) is single-language only, and add the Weblate fuzzy-seed script.

## Prerequisites

- PR 1 (`chore/i18n-consolidate-keys`) is merged into `develop`.

## Branch and PR

- Worktree branch: `feature/i18n-weblate-sparse-overrides` (created from updated `develop`).
- Commit subjects include `#160`.
- Commit and push `feature/i18n-weblate-sparse-overrides`. Open a pull request into `develop` titled `Make i18n overrides sparse and Weblate-ready (#160)` when `gh pr create` is allowed. Do not merge.
- Under the plan runner, `gh pr create` is not allowed. Push the branch and leave the pull request for the operator.

## Rules

- Run `./org-shared/llm/scripts/check-submodule.sh` first. Stop if it fails.
- Never commit tokens or secrets. The Weblate upload script reads `WEBLATE_API_TOKEN` from the environment and fails cleanly when unset.
- Do **not** add the 17 new locales to `ALL_AVAILABLE_LOCALES` in this PR. PR 3 registers all 19 locales with English stubs so locale PRs can run in parallel.

## Step-by-Step

1. **Update compile scripts to stop mutating `overrides/`:**
   - [scripts/i18n/compile.mjs](scripts/i18n/compile.mjs)
   - [packages/helpers-i18n/scripts/compile.mjs](packages/helpers-i18n/scripts/compile.mjs)
   - Remove `syncOverrideStructure` and `fs.writeFileSync(overridesPath, ...)`. Read `overrides/<locale>.json` if present (default `{}`), merge non-empty string values over `originals/<locale>.json`, and write `compiled/<locale>.json` only (with trailing newline).
2. **Update [scripts/i18n/validate.mjs](scripts/i18n/validate.mjs):**
   - Keep strict key parity **and key-order check** on `originals/<locale>.json` against `originals/en-US.json`, plus no empty values in `originals/en-US.json`.
   - Enforce every locale in `ALL_AVAILABLE_LOCALES` (read from `packages/helpers/src/locale/constants.ts` or synced) has `originals/<locale>.json` and (for non-`en-US`) `overrides/<locale>.json`.
   - Allow `overrides/<locale>.json` to be **sparse** (`{}` or partial subset of keys; do not fail on missing override keys or sparse subset key order).
   - Reject **extra/unknown** keys in `overrides/<locale>.json` not in `originals/en-US.json`, reject **empty string `""`** values in `overrides/`, reject non-string leaf values, and reject `overrides/en-US.json`.
   - Validate `{placeholder}` token parity and ICU plural syntax between `originals/en-US.json` and both `originals/<locale>.json` and non-empty `overrides/<locale>.json`.
3. **Prune existing Spanish override files to sparse JSON:**
   - Remove empty `""` entries from `apps/web/i18n/overrides/es.json`, `apps/management-web/i18n/overrides/es.json`, and `packages/helpers-i18n/i18n/overrides/es.json` (preserving any real non-empty human override; otherwise `{}\n`).
4. **Pre-populate all 19 `settings.languages.*` labels in `en-US` and `es`:**
   - Add keys for the 17 upcoming locales (`da`, `de`, `el-GR`, `fr`, `ia`, `it`, `ja`, `lt`, `nb`, `nl`, `oc`, `pt`, `pt-BR`, `ru`, `sv`, `ta`, `tr`) under `settings.languages` in:
     - `apps/web/i18n/originals/en-US.json` and `es.json`
     - `apps/management-web/i18n/originals/en-US.json` and `es.json`
   - Keep key order identical between `en-US.json` and `es.json`. Note `SettingsPageContent` and `SettingsContent` already filter options dynamically via `ALL_AVAILABLE_LOCALES`.
5. **Add `npm run i18n:status` script:**
   - Add `scripts/i18n/status.mjs` and wire `"i18n:status"` in root `package.json`.
   - Report per locale across `web`, `management-web`, and `helpers-i18n`: `en-US` = 100% baseline; each non-English locale = human-verified count (leaf keys in `overrides/`), needs-review count (keys served from `originals/`), and verified percentage.
6. **Add Weblate fuzzy-seed script and optional workflow:**
   - Add `scripts/i18n/weblate-seed-originals.mjs` (and `"i18n:weblate:seed"` in root `package.json`) uploading `originals/<locale>.json` for `web`, `management-web`, and `helpers-i18n` with `method=fuzzy`, `conflicts=ignore`, and `background=true` task polling. Support `--dry-run`, `--component`, and `--locale`, reading `WEBLATE_URL`, `WEBLATE_PROJECT`, and `WEBLATE_API_TOKEN` from env.
   - Add `.github/workflows/weblate-seed.yml` (`workflow_dispatch` + push to `develop` touching `**/i18n/originals/*.json`, skipped cleanly when `secrets.WEBLATE_API_TOKEN` is unset). Pin action SHAs per `github-actions-yaml`.
7. **Add unit tests and update docs/skills:**
   - Add unit tests covering sparse override compile (non-empty override wins, `overrides/` untouched on disk), validate (sparse accepted, extra keys rejected, empty `""` rejected, placeholder parity enforced, `originals/` key-order still enforced), and `i18n:status`.
   - Update `docs/localization/I18N.md` and `.agents/skills/i18n/reference.md`.

## Verification (Agent)

- `npm run i18n:compile`
- `npm run i18n:validate`
- `npm run i18n:status`
- Unit tests for i18n scripts + `packages/helpers-i18n`
- `npm run lint` and type-check on touched files.

## Plan Lifecycle

When this prompt finishes and the branch is pushed, move this file to `.llm/plans/completed/160-weblate-i18n/02-sparse-overrides-weblate.md` in this worktree and include that move in the commit. Leave remaining files in `active/`.
