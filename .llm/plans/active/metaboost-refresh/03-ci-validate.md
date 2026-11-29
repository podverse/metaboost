# 03 — CI validate

**Branch:** `chore/refresh-github-workflows`

## Goal

Make `.github/workflows/ci.yml` honest and aligned with Podverse's validate job, without
turning GitHub into the test runner and without copying Podverse product steps.

## Constraints

- Tests stay skipped in this workflow. Podverse skips them too.
- Keep Node `"24"` and `npm@11.13.0`.
- Keep the `/test` comment gate.
- Do not copy mobile unit tests, `openapi:check`, the cronjob contract, or baseline
  numbers 0004/0005. This repo's baseline step is 0003.
- Do not edit `i18n.yml`, `complete-feature.yml`, or `vulnerability-scanner.yml` in this
  plan. Plans 05, 06, and 12 own them. You may share pin style with 05 and 06 because
  you are the same worktree. Pin only the actions this file uses.
- No product or test-assertion changes.

## Authority

- Podverse `.github/workflows/ci.yml` for action SHAs, the success comment, and which
  services it does not start.
- This repo's `.github/workflows/ci.yml`.
- Root `package.json` scripts `test:unit`, `test:e2e:api`, `test:e2e:web`.

## Starting points

- The job builds packages, lints, builds apps, validates i18n, and type-checks.
- It also starts `postgres:18.3` and `valkey/valkey:7-alpine`, runs a long `db-init`
  step, and then the test step only prints a warning.
- `lint` already runs `type-check` and `security:check`. A later standalone type-check
  step repeats work. Keep it if Podverse's shape is not the goal and the repeat is
  cheap. Drop it only when you have confirmed nothing unique runs there.
- The success comment tells maintainers to run `make E2E_API_GATE_MODE=on e2e_test`.
  That skips `npm run test:unit` and forces the API gate. MetaBoost's default E2E gate
  is off. The reminder should name the three local tiers: `npm run test:unit`,
  `npm run test:e2e:api` (after `make test_deps`), and `make e2e_test_report`.

## Steps

1. Read the whole workflow. List every step that needs the Postgres or Valkey service.
2. Keep services and db-init when a check that actually runs depends on them (baseline,
   bootstrap contract, init sync). Remove a step only when its sole consumer is the
   skipped test step.
3. Pin `actions/checkout`, `actions/setup-node`, and `actions/github-script` to the same
   commit SHAs Podverse uses for those actions, with the same version comment. Read the
   Podverse file. Do not invent SHAs.
4. Rewrite the skipped-test warning and the success comment as in Starting points.
5. Leave `make check_k8s_postgres_init_sync` and the 0003 baseline check in place.

## Files

- `.github/workflows/ci.yml`

## Out of scope

- Enabling tests on GitHub
- `makefiles/local/Makefile.local.test.mk` (plan 08 fixes the `validate_ci` comment)
- Publish workflows

## Verification

Operator: open a draft PR or re-read the workflow and confirm `actionlint` if this repo
already runs it in lint. Do not add a new linter. A YAML structure read is enough when
no linter covers workflows. Push and `/test` stay with the operator.
