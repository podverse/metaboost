# MetaBoost Hosted Weblate Setup (#160) — deferred

Issue: [#160 — Connect MetaBoost catalogs to Hosted Weblate overrides with the Podverse NextGen locale set](https://github.com/podverse/metaboost/issues/160)

**Do not run this set until** [../160-i18n-process-parity/](../160-i18n-process-parity/) is on `develop`. Catalog process parity comes first. Hosted Weblate comes after that.

Podverse configures Weblate with `npm run i18n:weblate:configure` and seeds with `npm run i18n:weblate:seed`. Those scripts prompt for the token with hidden input. MetaBoost should match that operator process, adapted to a **new** Libre workspace, a **new** project, and three components.

See [OPERATOR-WALKTHROUGH.md](OPERATOR-WALKTHROUGH.md), [00-EXECUTION-ORDER.md](00-EXECUTION-ORDER.md), and [COPY-PASTA.md](COPY-PASTA.md).

## Locked Decisions

1. Keep MetaBoost's three i18n locations. Components are `web`, `management-web`, and `helpers-i18n`.
2. Host MetaBoost on its own gratis Libre workspace and project `metaboost`. Do **not** add MetaBoost to the Podverse workspace `024f7732-767b-4be9-b45b-3b05f9fb7437` or to project `podverse`. Podverse is on Libre (160k strings), which allows one project in that workspace. A paid plan is out of scope.
3. Keep Podverse review work unchanged. Do not edit Podverse Weblate components, translation memory, announcements, or reviewer instructions. MetaBoost strings stay on `https://hosted.weblate.org/projects/metaboost/`.
4. One GitHub repo: `podverse/metaboost` on `develop`. `web` uses Hosted Weblate `github` pull-request VCS. The other two components link to `weblate://metaboost/web`.
5. Weblate edits sparse `overrides/*.json` only. `en-US` originals are the read-only template. Do not point Weblate at other `originals/` files or at `compiled/`.
6. `commit_policy` is skip translations marked as needing editing. Seed uploads `originals/` as fuzzy drafts with `conflicts=ignore`.
7. Catalog components use source language `en_US` and BCP filenames such as `pt-BR.json` and `el-GR.json`. JSON indent is 2 spaces.
8. Turn translation propagation **off** on `web`, `management-web`, and `helpers-i18n`, matching Podverse catalog components. Keep the MetaBoost workspace propagation scope at **Project**. Turn shared and workspace translation memory off on the MetaBoost project.
9. The operator requests Libre hosting, then runs configure and seed. The scripts prompt for `WEBLATE_API_TOKEN`. Do not paste the token into chat or onto a command. The MetaBoost workspace UUID is not a secret.
10. Do not reuse the terminated empty Libre workspaces already listed on the billing page. Request a new Libre workspace for MetaBoost.
11. This whole set uses [#160](https://github.com/podverse/metaboost/issues/160). After the work is on `develop`, the operator comments and closes the issue.

## Required Weblate result

| Slug | Name | Base file | File mask |
| --- | --- | --- | --- |
| `web` | `Web` | `apps/web/i18n/originals/en-US.json` | `apps/web/i18n/overrides/*.json` |
| `management-web` | `Management Web` | `apps/management-web/i18n/originals/en-US.json` | `apps/management-web/i18n/overrides/*.json` |
| `helpers-i18n` | `Backend i18n` | `packages/helpers-i18n/i18n/originals/en-US.json` | `packages/helpers-i18n/i18n/overrides/*.json` |

Project: name `MetaBoost`, slug `metaboost`, website `https://metaboost.cc`, license `AGPL-3.0-or-later`, public access. The project lives in the MetaBoost Libre workspace, not in the Podverse workspace.

## Pull Request Map

| Order | Plan file | Branch | Scope |
| --- | --- | --- | --- |
| 1 | `01-weblate-scripts.md` | `feature/i18n-weblate-scripts` | Configure/seed scripts, workflow, docs. No live Weblate. |
| 2 | `03-configure-weblate-api.md` | none unless a fix is needed | Operator runs configure |
| 3 | `04-weblate-seed.md` | none unless a fix is needed | Operator runs seed |
| 4 | `05-close-plan-set.md` | none | Archive this set |

### Operator runbooks (no PR)

- [02-operator-token-and-github.md](02-operator-token-and-github.md)
