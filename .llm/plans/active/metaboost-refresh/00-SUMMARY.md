# MetaBoost refresh

Scoped briefs for agents to research and implement. Podverse is the practice authority.
Product behavior stays as it is. Tests keep their current objectives. An agent may update a
test when a type or runner change forces it, and may not change what the test claims about
the product.

This is not a second pass over the finished sets
`.llm/plans/completed/metaboost-podverse-alignment/`,
`metaboost-podverse-alignment-triage/`, and `metaboost-podverse-parity-gaps/`. Those already
landed env layout, linear migrations, k8s app-of-apps, shared process rules (now symlinks
into `llm-guidance/`), and `scripts/ci/run-workspaces.mjs`. Do not copy those again.

Remote custom themes are not part of this set. Podverse already ships that feature.
The MetaBoost mirror under `custom-css-remote-file-operator-themes/` was removed. It
pointed at a worktree that is gone, and its four files were stubs. A later MetaBoost
port starts from Podverse's shipped code (`packages/ui/src/lib/customThemes/`,
`NEXT_PUBLIC_CUSTOM_THEMES_URL`, and
`docs/operations/branding/REMOTE-CUSTOM-THEMES.md`), after this refresh.

## What is already true

- `llm-guidance` in this checkout matches the commit `develop` records.
- CI `validate` last succeeded on 2026-06-24. Later CI rows are skipped `/test` comments,
  mostly from Dependabot. The job still skips tests on purpose, matching Podverse.
- Open Dependabot pull requests: [#45](https://github.com/podverse/metaboost/pull/45)
  (`rate-limit-redis` 4.3.1 → 5.0.0) and [#46](https://github.com/podverse/metaboost/pull/46)
  (`typeorm` 0.3.30 → 1.0.0). Podverse is already on TypeORM `^1.1.2`. PR 46 does not
  convert the call sites 1.0 removes.
- Vulnerability Scanner is failing on advisories above `low`. Complete Feature is failing
  while generating a GitHub App token. i18n Sync last failed while committing to `develop`.
- The primary checkout has uncommitted branch-naming doc edits. Commit those before creating
  worktrees. See [00-WORKTREES.md](00-WORKTREES.md).

## Plans

| Plan | Change | Worktree |
| --- | --- | --- |
| [01](01-nix-flake.md) | Refresh the Nix shell | `chore/refresh-nix-flake` |
| [02](02-org-guidance.md) | Repo-only practice rules for later edits | `chore/refresh-guidance` |
| [03](03-ci-validate.md) | CI validate job | `chore/refresh-github-workflows` |
| [04](04-publish-and-release-notes.md) | Publish gates and release notes | `chore/refresh-publish` |
| [05](05-i18n-workflow.md) | i18n check on pull requests | `chore/refresh-github-workflows` |
| [06](06-complete-feature-workflow.md) | Failing history workflow | `chore/refresh-github-workflows` |
| [07](07-abcplan-entrypoints.md) | plan-runner wrappers and abc skills | `chore/refresh-abcplan` |
| [08](08-root-scripts.md) | Root scripts, type-check list, lint wrapper | `chore/refresh-root-scripts` |
| [09](09-rate-limit-redis.md) | Dependabot PR 45 | `chore/refresh-dependencies` |
| [10](10-typeorm-1.md) | TypeORM 1.1, replacing PR 46 | `chore/refresh-dependencies` |
| [11](11-dependency-alignment.md) | Majors where this repo is behind Podverse | `chore/refresh-dependencies` |
| [12](12-audit-scanner.md) | Audit overrides and the scanner workflow | `chore/refresh-dependencies` |
| [13](13-signing-package-version.md) | `metaboost-signing` 0.1.16 vs published 0.2.1 | `chore/refresh-signing` |
| [14](14-vscode-terminals.md) | VS Code terminal tabs | `chore/refresh-guidance` |
| [15](15-import-sort.md) | `simple-import-sort`, matching Podverse | `chore/refresh-import-sort` |

## Decisions already made

- No product feature work. Remote custom themes are a later port, not this set.
- No retroactive rewrite of comments, UI strings, or spacing. New rules apply to later
  edits. An agent rewrites a stale comment only in a file it already has to touch.
- Import order uses `eslint-plugin-simple-import-sort`, as Podverse does. Plan 15 applies
  the fixer across the tree. The parity-gaps note that kept Perfectionist is superseded.
  Plan 15 starts only after the dependency branch is on `develop`, because it rewrites
  the same TypeScript files as plan 10 and the root manifest plan 08 and plan 12 edit.
- Keep `verbatimModuleSyntax`. It is stricter than Podverse.
- Keep MetaBoost OpenAPI in TypeScript. Do not port `openapi:check` on a YAML file.
- Keep linear baseline **0003**. Podverse 0004/0005 is a different schema history.
- Keep Dockerfiles under `infra/docker/local/`. Do not move them into `apps/`.
- Keep the E2E API gate default off, Mailpit in `test_deps`, and `security:check`.
- Keep git hooks as they are.
- Do not add `SnakeNamingStrategy`. Column names are explicit.
- Do not introduce `@dotenvx/dotenvx`. Podverse APIs use it. This repo's dotenv bump stays
  on the `dotenv` package.
- Do not retarget Dependabot's docker directories or drop this repo's extra `@types/node`
  major ignores.
- CI continues to skip tests. Local runs stay the place tests execute.
- `gh issue create` for feature plans stays disallowed. That is a git-policy change, and
  this set does not add product features.
- No new shared repository. See below.

## Defaults the operator can override before those worktrees start

- **Complete Feature.** Remove `.github/workflows/complete-feature.yml`. The history scaffold
  is already disabled in `scripts/start-feature.sh`, Podverse has no equivalent, and the
  workflow fails on `APP_ID` / `APP_PRIVATE_KEY`. History folders stay. Override: repair the
  secrets and keep the workflow. Say so before the workflows worktree runs plan 06.
- **Release notes.** Adopt Podverse's scratchpad: agents append
  `release-notes/scratchpad.md`, and staging promotion refuses while it has entries. This
  changes the release process. Override: keep deriving notes from git log at ship time, and
  plan 04 only aligns the audit gate and action pins. Say so before the publish worktree
  starts.

## Asks that are not given a plan

- Prettier `printWidth` 140 on `infra/k8s/**/*.yml`. Podverse has it. Applying it reflows
  k8s YAML for no behavior change. Not worth it.
- Empty `infra/k8s/base/membership-product/source` beside the real `base/product-membership`.
  Trivial. Not a plan.
- Promoting MetaBoost-only skills back to Podverse. The list is
  `.llm/plans/completed/metaboost-podverse-parity-gaps/PROMOTE-TO-PODVERSE-NOTES.md`.
  That is Podverse work.
- A shared UI package, a shared request-helper package, or a shared ESLint package. UI
  components have diverged. Request helpers are different code that shares a few file
  names. The relative-import ESLint rule is one file and not worth a repository.
- `metaboost-signing` is already the shared package (npm, unscoped). `metaboost-registry`
  is a different repo. Do not extract signing again. Plan 13 only reconciles the version
  story. `release-notes-suggest.mdc` currently names `@metaboost/signing`, which is the
  wrong package name. Plan 04 fixes that phrase.

## Shared tools already in use

- `llm-guidance` submodule for rules and skills that are the same text in every repo.
- Sibling `agent-tools` (`../agent-tools`). Plan-runner is `../agent-tools/plan-runner`.
  Plan 07 adds the wrapper Podverse has. Do not fork plan-runner or add a `../plan-runner`
  directory.
- New practice rules stay in this repo. They are adapted (no mobile, no podcast, no v4).
  Moving them into `llm-guidance` waits until a second consumer would use the same text.

## Dependency lane

Plans 09, 10, 11, and 12 share `package-lock.json` and overlap on workspace `package.json`
files. One worktree, in that order. Plan 12 also edits the `overrides` key in the root
`package.json`. Plan 08 edits the `scripts` and `engines` keys. Plan 12 waits until plan 08
is on `develop` and this branch is rebased.

Declared gaps the lane starts from (ranges, not the lockfile):

| Package | This repo | Podverse apps |
| --- | --- | --- |
| typeorm | `^0.3.29` | `^1.1.2` |
| rate-limit-redis | `^4.3.1` | not used |
| vitest | 4.x | 5.x |
| ioredis | `^5.10.1` | `^6.0.0` |
| nanoid | `^5.1.15` | `^6.0.1` |
| dotenv | 16 and 17 | 18 on web surfaces |
| express, joi, next, react | same major, older floor | newer floor |

Express 5, Joi 18, ESLint 10, TypeScript 5.9, and Prettier 3.4 already match on major.
