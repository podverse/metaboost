# 02 — Sparse Human-Verified Overrides and Status

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

Make MetaBoost overrides sparse and Weblate-compatible later, without creating a Hosted Weblate project. Compile must stop rewriting `overrides/`. Add `npm run i18n:status`. Pre-populate all 19 `settings.languages.*` labels in `en-US` and `es` so each later locale PR stays single-language. Align docs and agent guidance with the Podverse process: agents write `originals/`, humans write sparse `overrides/`.

## Prerequisites

- PR 1 (`chore/i18n-consolidate-keys`) is merged into `develop`.

## Branch and PR

- Worktree branch: `feature/i18n-sparse-overrides-status` (created from updated `develop`).
- Commit subjects include `#160`.
- Commit and push `feature/i18n-sparse-overrides-status`. Open a pull request into `develop` titled `Make i18n overrides sparse and add status (#160)` when `gh pr create` is allowed. Do not merge.
- Under the plan runner, `gh pr create` is not allowed. Push the branch and leave the pull request for the operator.

## Rules

- Run `./org-shared/llm/scripts/check-submodule.sh` first. Stop if it fails.
- Do **not** add the 17 new locales to `ALL_AVAILABLE_LOCALES` in this PR. PR 3 registers all 19 locales with English stubs.
- Do **not** add `i18n:weblate:configure`, `i18n:weblate:seed`, or a Weblate workflow.
- Do **not** add `packages/i18n-catalog`.
- Current Spanish override files contain only empty strings. After pruning they become `{}\n`. If a real non-empty human override appears before this PR runs, preserve it.

## Step-by-Step

1. **Stop compile from mutating `overrides/`:**
   - [scripts/i18n/compile.mjs](scripts/i18n/compile.mjs)
   - [packages/helpers-i18n/scripts/compile.mjs](packages/helpers-i18n/scripts/compile.mjs)
   - Remove `syncOverrideStructure` and the `writeFileSync` of override files.
   - Read `overrides/<locale>.json` if present (default `{}`). Treat a missing key as "no override".
   - Merge any non-empty string over `originals/<locale>.json` and write `compiled/<locale>.json` only.
   - Write catalog JSON with 2-space indentation and a trailing newline.
2. **Update [scripts/i18n/validate.mjs](scripts/i18n/validate.mjs):**
   - Keep key parity **and key-order** on `originals/<locale>.json` against `originals/en-US.json`.
   - Reject empty values in `originals/en-US.json`. After this PR, also reject empty values in every other `originals/<locale>.json`.
   - Require `overrides/<locale>.json` for every non-`en-US` locale (`{}` is valid). Reject `overrides/en-US.json`.
   - Allow sparse overrides. Do not fail on missing override keys or sparse key order.
   - Reject extra/unknown override keys, empty string `""` override values, and non-string leaves.
   - Validate `{placeholder}` token parity and ICU syntax between `originals/en-US.json` and both `originals/<locale>.json` and non-empty override leaves. Plural categories may use that locale's CLDR forms and must keep `other`.
3. **Change `i18n:sync` so it no longer writes empty strings:**
   - [scripts/i18n/sync-originals-from-en-us.mjs](scripts/i18n/sync-originals-from-en-us.mjs)
   - Copy missing keys from `en-US` as English stubs, preserving key order. Agents or people then replace those stubs with the target language in the same change that adds the English key.
4. **Prune existing Spanish override files to sparse JSON:**
   - Rewrite `apps/web/i18n/overrides/es.json`, `apps/management-web/i18n/overrides/es.json`, and `packages/helpers-i18n/i18n/overrides/es.json` to `{}\n` unless a non-empty human override exists.
5. **Pre-populate all 19 `settings.languages.*` labels in `en-US` and `es`:**
   - Add `da`, `de`, `el-GR`, `fr`, `ia`, `it`, `ja`, `lt`, `nb`, `nl`, `oc`, `pt`, `pt-BR`, `ru`, `sv`, `ta`, and `tr` under `settings.languages` in:
     - `apps/web/i18n/originals/en-US.json` and `es.json`
     - `apps/management-web/i18n/originals/en-US.json` and `es.json`
   - Keep key order identical between `en-US.json` and `es.json`.
   - Locale pickers in `SettingsPageContent` and `SettingsContent` already map `ALL_AVAILABLE_LOCALES`. Do not hardcode a longer option list.
   - If `settings.languages.languagePlaceholder` is unused, leave the key. If it is still shown, update the English and Spanish copy so it no longer says the selector is a future update.
6. **Add `npm run i18n:status`:**
   - Add `scripts/i18n/status.mjs` and wire `"i18n:status"` in root `package.json`.
   - Report per locale across `web`, `management-web`, and `helpers-i18n`: `en-US` is the 100% baseline; each non-English locale reports total keys, human-verified count (leaf keys in `overrides/`), needs-review count (keys served from `originals/` only), and verified percentage.
   - Support `--by-component` and `--json`.
7. **Watch override files in CI:**
   - Update `.github/workflows/i18n.yml` so pull requests that touch `**/i18n/overrides/**` also run `npm run i18n:validate`.
8. **Add unit tests and update docs/skills:**
   - Add `"test": "vitest run"` to `packages/helpers-i18n/package.json` if it is still missing, plus `vitest` as a devDependency if needed.
   - Add tests that `npm run test:unit` runs, covering compile (non-empty override wins, `overrides/` untouched on disk), validate (sparse accepted, extra keys rejected, empty override strings rejected, placeholder parity enforced, originals key order still enforced), and `i18n:status`.
   - Update `docs/localization/I18N.md`, `.agents/skills/i18n/SKILL.md`, `.agents/skills/i18n/reference.md`, `.agents/skills/i18n-user-facing-strings/reference.md`, and `.cursor/rules/i18n-locale-language.mdc`.
   - Document that Hosted Weblate setup is later work. Do not add Weblate commands yet.

## Verification (Agent)

- `npm run i18n:compile`
- `npm run i18n:validate`
- `npm run i18n:status`
- Unit tests for i18n scripts and `packages/helpers-i18n`
- `npm run lint` and `npm run type-check`

## Plan Lifecycle

When this prompt finishes and the branch is pushed, move this file to `.llm/plans/completed/160-i18n-process-parity/02-sparse-overrides-status.md` in this worktree and include that move in the commit. Leave remaining files in `active/`.
