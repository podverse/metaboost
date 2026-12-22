# 01 — Add Weblate Configure and Seed Scripts

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

Add the same operator Weblate commands Podverse now has, adapted to MetaBoost's three catalogs, a new Libre workspace, and a new Hosted Weblate project. This PR writes scripts, tests, workflow, and docs. It does **not** request Libre hosting, create the live project, seed translations, or ask for a token.

## Prerequisites

- `160-i18n-process-parity` is merged into `develop`: sparse overrides, 19 locales, translated originals, `i18n:status`.
- Do not start this prompt while that process set is still in flight.

## Branch and PR

- Worktree branch: `feature/i18n-weblate-scripts` (created from updated `develop`).
- Commit subjects include `#160`.
- Commit and push `feature/i18n-weblate-scripts`. Open a pull request into `develop` titled `Add Weblate configure and seed scripts (#160)` when `gh pr create` is allowed. Do not merge.
- Under the plan runner, `gh pr create` is not allowed. Push the branch and leave the pull request for the operator.

## Rules

- Run `./org-shared/llm/scripts/check-submodule.sh` first. Stop if it fails.
- Never commit tokens or secrets.
- Do not call live Hosted Weblate from this prompt. Unit tests mock `fetch`. `--dry-run` must work without a token.
- Match the Podverse operator process in `../podverse/packages/i18n-catalog/scripts/weblate/`: hidden token prompt, retry on 423/429, `--dry-run`, redacted errors.
- MetaBoost must **create** project `metaboost` when it is missing. Podverse configure updates an existing project; do not copy that "project must already exist" failure.
- Create the project in the MetaBoost Libre workspace. Refuse workspace `024f7732-767b-4be9-b45b-3b05f9fb7437` (Podverse). Do not add components to project `podverse`.

## Step-by-Step

1. Add `scripts/i18n/weblate/` with:
   - `env.mjs` — default `WEBLATE_URL=https://hosted.weblate.org`, default `WEBLATE_PROJECT=metaboost`, hidden token prompt when stdin is a TTY, fail cleanly when the token is unset and stdin is not a TTY. Read `WEBLATE_WORKSPACE` for the MetaBoost Libre workspace UUID. When that variable is unset and stdin is a TTY, prompt for the UUID. The UUID is not a secret.
   - `api.mjs` — authenticated requests, pagination, task polling, retry on lock/throttle, secret redaction.
   - `configure.mjs` — create or update project `metaboost` in the MetaBoost workspace and add the three components in [00-SUMMARY.md](00-SUMMARY.md).
   - `seed-originals.mjs` — upload each component's `originals/<locale>.json` with `method=fuzzy`, `conflicts=ignore`, and background task polling. Support `--dry-run`, `--component`, and `--locale`.
2. Configure behavior:
   - Hosted Weblate rejects REST component creates for `github-app` with `This version control system requires an integration import.` Create `web` with `vcs`: `github` and `vcs_params`: `{ "create_merge_request": true }` against `https://github.com/podverse/metaboost.git` on `develop`.
   - Create `web` first and wait until it exists. Create `management-web` and `helpers-i18n` with `weblate://metaboost/web`. Do not send `branch`, `push`, `push_branch`, `push_on_commit`, or `push_on_update` on those linked components.
   - Project create payload includes `workspace` set to the MetaBoost Libre workspace UUID. Project settings: public access, reviews off, `commit_policy` skip needing-editing (`20`), `new_lang` contact, hooks on, license `AGPL-3.0-or-later`, `use_shared_tm` false, `contribute_shared_tm` false, `use_workspace_tm` false, `contribute_workspace_tm` false. Instructions say yellow Needs editing strings are drafts, confirming or editing writes `overrides/`, `{placeholders}` plus XML tags stay intact, and this project is MetaBoost only.
   - Each component: `file_format` `json-nested`, 2-space JSON, `source_language` `en_US`, `language_code_style` `bcp_long`, `inherit_language_code_style` false, edit template off, manage units off, empty new base, merge rebase, suggestions on, `allow_translation_propagation` false.
   - `web`: `push_on_commit` true, `push_on_update` false, flags `icu-message-format, icu-flags:xml`.
   - `management-web`: same flags as `web`.
   - `helpers-i18n`: flags `icu-message-format`.
   - Install add-on `weblate.cleanup.blank`. Hosted Weblate rejects `GET` on the component add-ons URL. Read installed add-ons from the component `addons` field or `GET /api/addons/`.
   - After each write, GET and confirm the required result. Print progress. Support `--dry-run`.
   - If the live create is refused because the Libre workspace has no project slot, or because the workspace UUID is the Podverse workspace, stop and print that MetaBoost needs its own Libre workspace.
3. Seed language codes: `el-GR` uploads as Weblate `el`; `pt-BR` as `pt_BR`; `en-US` as `en_US`. Skip `en-US` source uploads.
4. Wire root scripts:
   - `"i18n:weblate:configure"`
   - `"i18n:weblate:seed"`
5. Add `.github/workflows/weblate-seed.yml` (`workflow_dispatch` plus push to `develop` touching `**/i18n/originals/*.json`). Skip cleanly when `secrets.WEBLATE_API_TOKEN` is unset. Set `WEBLATE_PROJECT` to `metaboost`. Pin action SHAs to the same checkout and setup-node SHAs already used in `.github/workflows/i18n.yml`. Follow `github-actions-yaml`.
6. Add unit tests that `npm run test:unit` runs. Cover dry-run configure payloads, linked-component create order, seed URL/language mapping, token prompt failure when unset, secret redaction, workspace UUID on project create, refusal of the Podverse workspace UUID, and translation memory left off.
7. Update `docs/localization/I18N.md` and `.agents/skills/i18n/reference.md` with the configure/seed commands, the separate Libre workspace, and the note that a live run is operator-only.

## Verification (Agent)

- `npm run i18n:weblate:configure -- --dry-run`
- `npm run i18n:weblate:seed -- --dry-run`
- Unit tests for the new scripts
- `npm run lint` and `npm run type-check`
- Do **not** run the live configure or seed commands.

## Plan Lifecycle

When this prompt finishes and the branch is pushed, move this file to `.llm/plans/completed/160-weblate-setup/01-weblate-scripts.md` in this worktree and include that move in the commit. Leave remaining files in `active/`.
