# MetaBoost i18n and Hosted Weblate (#160)

Issue: [#160 — Connect MetaBoost catalogs to Hosted Weblate overrides with the Podverse NextGen locale set](https://github.com/podverse/metaboost/issues/160)

This set is the whole MetaBoost Weblate rollout: catalog process parity, 19 locales, Weblate scripts, and the operator configure/seed steps. One runner command executes every agent prompt in order on one branch. All product changes land in one pull request into `develop`. After that pull request is merged, the operator runs the Weblate scripts.

This set replaces `160-i18n-process-parity` and `160-weblate-setup`.

See [OPERATOR-WALKTHROUGH.md](OPERATOR-WALKTHROUGH.md), [00-EXECUTION-ORDER.md](00-EXECUTION-ORDER.md), and [COPY-PASTA.md](COPY-PASTA.md).

## Current gap versus Podverse

| Area | Podverse after `#903` | MetaBoost today |
| --- | --- | --- |
| Locales | 19 codes in `REQUIRED_LOCALES` | `en-US` and `es` only |
| Overrides | Sparse; compile does not rewrite them | Compile writes a full tree of `""` placeholders |
| Status | `npm run i18n:status` | Missing |
| Originals workflow | Agents write every required locale; no empty-string sync | `i18n:sync` fills missing keys with `""` |
| Validate | Sparse overrides, extra-key reject, placeholder/ICU parity | Full override key parity and key order; empty non-English originals allowed |
| Catalog layout | `packages/i18n-catalog` layers | Keep `apps/web`, `apps/management-web`, and `packages/helpers-i18n` |
| Weblate | Hosted project, configure, seed | Missing |

Spanish override files currently contain only empty strings: web 566, management-web 610, helpers-i18n 13. After plan 02 they become `{}\n`.

## Locked Decisions

1. Keep MetaBoost's three i18n locations. Do **not** add `packages/i18n-catalog`. Components are `web`, `management-web`, and `helpers-i18n`.
2. Agents write `originals/` only. Humans write `overrides/` only. Non-empty overrides win at compile time.
3. Sparse `overrides/` marks human-verified keys. `npm run i18n:status` reports the counts.
4. Canonical 19-locale set matches Podverse NextGen: `en-US`, `es`, `fr`, `el-GR`, `da`, `de`, `ia`, `it`, `ja`, `lt`, `nb`, `nl`, `oc`, `pt`, `pt-BR`, `ru`, `sv`, `ta`, `tr`.
5. Plan 03 registers all 19 locales and writes English stubs. Each later locale plan (`04`–`20`) edits only that locale's files. Spanish originals already exist and stay.
6. Catalog JSON uses 2-space indentation and a trailing newline so Weblate can commit the same shape.
7. All agent work uses one worktree branch: `feature/i18n-weblate`. One pull request into `develop` carries the whole change, even if that pull request is large.
8. The runner executes this set with one command and does not pause between prompts. Locale prompts run one after another on that same branch.
9. Host MetaBoost on its own gratis Libre workspace and project `metaboost`. Do **not** add MetaBoost to the Podverse workspace `024f7732-767b-4be9-b45b-3b05f9fb7437` or to project `podverse`. Podverse is on Libre (160k strings), which allows one project in that workspace. A paid plan is out of scope.
10. Keep Podverse review work unchanged. Do not edit Podverse Weblate components, translation memory, announcements, or reviewer instructions. MetaBoost strings stay on `https://hosted.weblate.org/projects/metaboost/`.
11. One GitHub repo: `podverse/metaboost` on `develop`. `web` uses Hosted Weblate `github` pull-request VCS. The other two components link to `weblate://metaboost/web`.
12. Weblate edits sparse `overrides/*.json` only. `en-US` originals are the read-only template. Do not point Weblate at other `originals/` files or at `compiled/`.
13. `commit_policy` is skip translations marked as needing editing. Seed uploads `originals/` as fuzzy drafts with `conflicts=ignore`.
14. Catalog components use source language `en_US` and BCP filenames such as `pt-BR.json` and `el-GR.json`. JSON indent is 2 spaces.
15. Turn translation propagation **off** on `web`, `management-web`, and `helpers-i18n`, matching Podverse catalog components. Keep the MetaBoost workspace propagation scope at **Project**. Turn shared and workspace translation memory off on the MetaBoost project.
16. Plan 21 writes the configure and seed scripts. Agents do not call live Hosted Weblate. The operator requests Libre hosting, then runs configure and seed after the pull request is on `develop`. The scripts prompt for `WEBLATE_API_TOKEN`. Do not paste the token into chat or onto a command. The MetaBoost workspace UUID is not a secret.
17. Do not reuse the terminated empty Libre workspaces already listed on the billing page. Request a new Libre workspace for MetaBoost.
18. This whole set uses [#160](https://github.com/podverse/metaboost/issues/160). After the work is on `develop` and Weblate is seeded, the operator comments and closes the issue.
19. Update `docs/localization/I18N.md`, `.agents/skills/i18n/reference.md`, and `.cursor/rules/i18n-locale-language.mdc` so the supported-locale list, sparse-override process, and Weblate commands are documented once.
20. If `origin/chore/i18n-consolidate-keys` already contains the key-consolidation commit, plan 01 cherry-picks that commit onto `feature/i18n-weblate` instead of redoing the work.

## Required Weblate result

| Slug | Name | Base file | File mask |
| --- | --- | --- | --- |
| `web` | `Web` | `apps/web/i18n/originals/en-US.json` | `apps/web/i18n/overrides/*.json` |
| `management-web` | `Management Web` | `apps/management-web/i18n/originals/en-US.json` | `apps/management-web/i18n/overrides/*.json` |
| `helpers-i18n` | `Backend i18n` | `packages/helpers-i18n/i18n/originals/en-US.json` | `packages/helpers-i18n/i18n/overrides/*.json` |

Project: name `MetaBoost`, slug `metaboost`, website `https://metaboost.cc`, license `AGPL-3.0-or-later`, public access. The project lives in the MetaBoost Libre workspace, not in the Podverse workspace.

## Plan Map

| Order | Plan file | Scope |
| --- | --- | --- |
| 1 | `01-consolidate-keys.md` | Within-app duplicate keys |
| 2 | `02-sparse-overrides-status.md` | Sparse overrides, status, validate, docs |
| 3 | `03-register-locales.md` | Register 19 locales with English stubs |
| 4–20 | `04-locale-da.md` … `20-locale-tr.md` | One language after another on the same branch |
| 21 | `21-weblate-scripts.md` | Configure/seed scripts, workflow, docs. No live Weblate. |
| 22 | `22-operator-setup-and-close.md` | Archive the set. Operator then merges the pull request and runs the scripts. |
