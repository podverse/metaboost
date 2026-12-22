# MetaBoost Hosted Weblate Setup (#160) — deferred

Issue: [#160 — Connect MetaBoost catalogs to Hosted Weblate overrides with the Podverse NextGen locale set](https://github.com/podverse/metaboost/issues/160)

**Do not run this set until** [../160-i18n-process-parity/](../160-i18n-process-parity/) is on `develop`. The operator asked to defer Hosted Weblate for MetaBoost. This set is the later parity work with Podverse `#903`.

Podverse now configures Weblate with `npm run i18n:weblate:configure` and seeds with `npm run i18n:weblate:seed`. Those scripts prompt for the token with hidden input. MetaBoost should match that operator process, adapted to a **new** project and three components.

See [OPERATOR-WALKTHROUGH.md](OPERATOR-WALKTHROUGH.md), [00-EXECUTION-ORDER.md](00-EXECUTION-ORDER.md), and [COPY-PASTA.md](COPY-PASTA.md).

## Locked Decisions

1. Keep MetaBoost's three i18n locations. Components are `web`, `management-web`, and `helpers-i18n`.
2. Create a **new** Hosted Weblate project `metaboost`. MetaBoost has no legacy Weblate project.
3. One GitHub repo: `podverse/metaboost` on `develop`. `web` uses Hosted Weblate `github` pull-request VCS. The other two components link to `weblate://metaboost/web`.
4. Weblate edits sparse `overrides/*.json` only. `en-US` originals are the read-only template. Do not point Weblate at other `originals/` files or at `compiled/`.
5. `commit_policy` is skip translations marked as needing editing. Seed uploads `originals/` as fuzzy drafts with `conflicts=ignore`.
6. Catalog components use source language `en_US` and BCP filenames such as `pt-BR.json` and `el-GR.json`. JSON indent is 2 spaces.
7. Allow translation propagation on `web` and `management-web`. Turn it off on `helpers-i18n`.
8. The operator runs configure and seed. The scripts prompt for `WEBLATE_API_TOKEN`. Do not paste the token into chat or onto a command.
9. Stay on the current Hosted Weblate plan that can host this public project. Do not invent a second project slug.
10. This whole set uses [#160](https://github.com/podverse/metaboost/issues/160). After the work is on `develop`, the operator comments and closes the issue.

## Required Weblate result

| Slug | Name | Base file | File mask |
| --- | --- | --- | --- |
| `web` | `Web` | `apps/web/i18n/originals/en-US.json` | `apps/web/i18n/overrides/*.json` |
| `management-web` | `Management Web` | `apps/management-web/i18n/originals/en-US.json` | `apps/management-web/i18n/overrides/*.json` |
| `helpers-i18n` | `Backend i18n` | `packages/helpers-i18n/i18n/originals/en-US.json` | `packages/helpers-i18n/i18n/overrides/*.json` |

Project: name `MetaBoost`, slug `metaboost`, website `https://metaboost.cc`, license `AGPL-3.0-or-later`.

## Pull Request Map

| Order | Plan file | Branch | Scope |
| --- | --- | --- | --- |
| 1 | `01-weblate-scripts.md` | `feature/i18n-weblate-scripts` | Configure/seed scripts, workflow, docs. No live Weblate. |
| 2 | `03-configure-weblate-api.md` | none unless a fix is needed | Operator runs configure |
| 3 | `04-weblate-seed.md` | none unless a fix is needed | Operator runs seed |
| 4 | `05-close-plan-set.md` | none | Archive this set |

### Operator runbooks (no PR)

- [02-operator-token-and-github.md](02-operator-token-and-github.md)
