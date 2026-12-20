# MetaBoost Hosted Weblate i18n Rollout (#160)

Issue: [#160 — Connect MetaBoost catalogs to Hosted Weblate overrides with the Podverse NextGen locale set](https://github.com/podverse/metaboost/issues/160)

This plan set lands as **small pull requests**. Structural PRs run one at a time. After the shared locale registration PR, the 17 language PRs run in parallel, each in its own worktree. Operator Weblate steps stay with the operator; agent steps after those handoffs run on Cursor Grok 4.7.

MetaBoost has no legacy Weblate project, so it skips the v4 archive and legacy retirement steps used in Podverse `#903`.

See [OPERATOR-WALKTHROUGH.md](OPERATOR-WALKTHROUGH.md) for the operator command-line walkthrough, [00-EXECUTION-ORDER.md](00-EXECUTION-ORDER.md) for sequence, and [COPY-PASTA.md](COPY-PASTA.md) for the runner prompts.

## Locked Decisions

1. Keep MetaBoost's three i18n locations. Do **not** add `packages/i18n-catalog`.
2. Agents write `originals/` only; humans write `overrides/` only; non-empty overrides win at compile time.
3. Sparse `overrides/` marks human-verified keys. `npm run i18n:status` reports the counts.
4. New Hosted Weblate project for `podverse/metaboost`: 1 repo, 3 components (`web`, `management-web`, `helpers-i18n`).
5. PR 3 registers all 19 locales and writes English stubs. Each locale PR (`04`–`20`) edits only that locale's files.
6. Canonical 19-locale set matches Podverse NextGen `#903`.
7. This whole set uses [#160](https://github.com/podverse/metaboost/issues/160). Do not open a second issue for a locale PR.
8. Update `docs/localization/I18N.md` and `.agents/skills/i18n/reference.md` in the registration PR so the supported-locale list is documented once.

## Pull Request Map

| Order | Plan file | Branch | Scope |
| --- | --- | --- | --- |
| 1 | `01-consolidate-keys.md` | `chore/i18n-consolidate-keys` | Within-app duplicate keys |
| 2 | `02-sparse-overrides-weblate.md` | `feature/i18n-weblate-sparse-overrides` | Sparse overrides, status, seed script |
| 3 | `03-register-locales.md` | `feature/i18n-register-locales` | Register 19 locales with English stubs |
| 4–20 | `04-locale-da.md` … `20-locale-tr.md` | `feature/i18n-locale-<code>` | One language per PR, parallel |
| 21 | `21-weblate-seed.md` | none unless a fix is needed | Seed Weblate after operator setup |
| 22 | `22-close-plan-set.md` | none | Archive the plan set |

### Operator Runbook (no PR)

- [23-setup-weblate-ui.md](23-setup-weblate-ui.md)
