# 08 — Root scripts

**Branch:** `chore/refresh-root-scripts`

## Goal

Make root scripts match the build-order rules and cover every workspace that already
defines `type-check`. Bring over Podverse's lint summary helper only where it fits
this repo's extra checks.

## Constraints

- Do not change dependency ranges, `overrides`, or `package-lock.json`.
- Do not run `npm install` in a way that rewrites the lockfile.
- Do not add `prettier-plugin-sh` or `format:shell`. That is a lockfile change. Leave
  it out.
- Do not switch the root `build` script to `npm run build --workspaces`. The
  build-order rule forbids that.
- Do not drop `security:check` from `lint`.
- Do not edit the root `Makefile`. Plan 07 owns the include line.
- `engines.node`: set it to Podverse's current floor (today `>=24.15.0`) after you
  re-read Podverse `package.json`. If this worktree's Nix `node` is older than that
  floor, keep the wider floor and say so. Do not invent a floor.

## Authority

- `.cursor/skills/build-order/SKILL.md`
- `.cursor/rules/build-order-doc-sync.mdc`
- `docs/development/tooling/DOCS-DEVELOPMENT-TOOLING-BUILD-ORDER.md`
- Podverse root `package.json` scripts `build`, `build:packages`, `lint`, and
  `scripts/ci/lint-with-summary.mjs`, `scripts/ci/lint-changed.mjs`
- This repo's root `package.json` and `scripts/ci/run-workspaces.mjs` (already the
  same file as Podverse)

## Starting points

- Root `type-check` omits `@metaboost/management-orm` and `@metaboost/helpers-i18n`.
  Both packages define `"type-check": "tsc --noEmit"`.
- `build:packages` is an ordered `-w` chain. Podverse calls `run-workspaces.mjs` with
  an ordered workspace list. Prefer that, keeping this repo's current order.
- Root `build` is `npm run build --workspaces --if-present`. CI does not call it. CI
  calls `build:packages` and `build:apps`. Point root `build` at those two, in that
  order. Add a tools stage only if a workspace in this repo has a build that the
  current chain skips and the build-order doc says it must run.
- `lint` is `type-check && eslint . --max-warnings 0 && security:check && prettier --check .`.
  Read `lint-with-summary.mjs`. Use it for the eslint portion if it can wrap that
  command. Keep type-check, security:check, and prettier in the lint script.
- `makefiles/local/Makefile.local.test.mk` target `validate_ci` comments say it matches
  CI, then runs `test_deps` and `npm run test`. CI skips tests. Fix the comment and
  the banner so they describe a local superset: CI steps, then the tests CI skips.
  Do not remove the test run.

## Steps

1. Read the build-order skill and both root manifests.
2. Fix the `type-check` workspace list.
3. Point `build:packages` and `build:apps` at `run-workspaces.mjs` with the current
   order. Keep `build:apps` covering the apps CI builds today.
4. Fix root `build`.
5. Adapt the lint helper. Port `lint-changed.mjs` only if `lint:changed` is a script
   you add and it works with this eslint config.
6. Update the build-order doc if the script behavior changes.
7. Fix the `validate_ci` comment and echo text.
8. Set `engines.node` per Constraints.

## Files

- `package.json` (scripts and engines only)
- `scripts/ci/lint-with-summary.mjs` (new, adapted)
- `scripts/ci/lint-changed.mjs` only if the script is real
- `docs/development/tooling/DOCS-DEVELOPMENT-TOOLING-BUILD-ORDER.md`
- `makefiles/local/Makefile.local.test.mk` (comment and banner only)

## Out of scope

- Workspace `package.json` dependency versions
- ESLint rule changes
- Flake (plan 01)

## Verification

Operator, in this worktree:

```bash
npm run build:packages
npm run lint
npm run build:apps
```

`npm run type-check` is already inside `lint`. A second explicit run is optional.
Do not start `make test_deps` here if another checkout is using the test ports.
