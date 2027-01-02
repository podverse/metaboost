# Nightly E2E (MetaBoost)

How the Nightly E2E workflow runs unit tests, API integration tests, web Playwright E2E, and
management-web Playwright E2E from the external nightly scheduler, and how the normalized report
is produced.

## Schedule and change gate

`.github/workflows/nightly-e2e.yml` is `workflow_dispatch`-only. The external Air host scheduler
(`org-shared/scripts/testing/nightly-e2e-scheduler.mjs`) evaluates **04:00 America/Chicago**
and dispatches `develop` with `source=scheduler` only when needed; see
[NIGHTLY-E2E-SCHEDULER.md](/org-shared/docs/testing/NIGHTLY-E2E-SCHEDULER.md).

- Outside 04:00 America/Chicago, the scheduler exits without calling GitHub (`outside-window`).
- It looks up the newest completed `nightly-e2e.yml` run on the same branch whose suite job
  (`unit-tests`, `api-integration`, `web-e2e`, `management-web-e2e`, or legacy `web-api`) or
  `report` job actually ran. It ignores cancelled, guard-only, and change-gate-skipped runs.
- If the current SHA matches the last tested SHA, it skips with `no-changes`.
- If every changed path since the last tested commit is docs-only (`docs/**`, `**/*.md`,
  `.llm/**`, `.agents/**`, `.cursor/**`, `release-notes/**`, `LICENSE`), it skips with
  `docs-only`.
- If there is no baseline or the comparison fails, the scheduler fails closed and dispatches the
  full suite.
- Skipped evaluations create no Actions run and write no test-summary artifact.

`workflow_dispatch` bypasses the change gate and accepts an optional `ref` input that defaults
to `develop` plus `source` (`manual` default or `scheduler`). Dispatch the workflow from
`develop`:

```bash
gh workflow run nightly-e2e.yml --ref develop
```

## Jobs

All four suite jobs `needs: prepare`, run on GitHub-hosted `ubuntu-latest`, and declare
`permissions: contents: read, actions: read`.
Each checks out the prepared SHA with `persist-credentials: false`, pins npm, installs
dependencies with retry, builds packages, and compiles i18n catalogs. Both E2E jobs also cache
and install Playwright Chromium.

- **`prepare`** — resolves the target ref/SHA and exposes metadata for downstream jobs; the
  external scheduler already applied the schedule/change gate.
- **`unit-tests`** — runs `scripts/ci/run-nightly-web-api.sh` with `NIGHTLY_JOB=unit`. It runs
  `npm run test:unit` only, with no database, seed, or Playwright setup.
- **`api-integration`** — runs the script with `NIGHTLY_JOB=api-integration`. The script runs
  `make test_deps`, then `npm run test:e2e:api` for `apps/api` and `apps/management-api`, and
  tears down afterward.
- **`web-e2e`** — runs the script with `NIGHTLY_JOB=web`. The script runs `make test_deps`,
  then the web Playwright suites (default, signup-enabled, and admin-only-email auth modes)
  with their existing seeds, and tears down afterward.
- **`management-web-e2e`** — runs the script with `NIGHTLY_JOB=management-web`. The script runs
  `make test_deps`, seeds the main app and management test databases (`tools/web/seed-e2e.mjs`
  then `tools/management-web/seed-e2e.mjs`), then the management-web Playwright suite, and tears
  down afterward.
- **`report`** — `needs` `prepare` and all four suite jobs. It runs with `if: always()` after a
  successful `prepare` and normalizes the suite artifacts.

Playwright sharding is not enabled in this workflow. Measure the split jobs' durations after a
full nightly run and open a follow-up if sharding `web-e2e` is worthwhile.

## Artifacts

Each suite job uploads its artifact with `if: always()` and 30-day retention. The workflow
stores artifacts under `.artifacts/nightly/<job>`; the `report` job downloads them into
`.artifacts/nightly-download/<artifact>`.

| Artifact                     | Job                  | Contents                                                                                        | Retention |
| ---------------------------- | -------------------- | ----------------------------------------------------------------------------------------------- | --------- |
| `nightly-unit-tests`         | `unit-tests`         | `manifest.json`, `fragments/unit.json`, `logs/`                                                 | 30 days   |
| `nightly-api-integration`    | `api-integration`    | `manifest.json`, `fragments/api-integration.json`, `logs/`                                      | 30 days   |
| `nightly-web-e2e`            | `web-e2e`            | `manifest.json`, `e2e-reports/*/playwright.json`, HTML reports, logs, seed logs                 | 30 days   |
| `nightly-management-web-e2e` | `management-web-e2e` | `manifest.json`, `e2e-reports/management-web/playwright.json`, HTML report, logs, seed log      | 30 days   |
| `nightly-report`             | `report`             | `reports/test-run-summary.json`, `reports/test-run-summary.md`, and `fallback/*.json` if needed | 30 days   |

## Report normalization

The `report` job downloads `nightly-*` artifacts with `merge-multiple: false`, then reads every
downloaded `*/manifest.json`. Each manifest entry becomes a `--fragment` argument preserving
its adapter and suite id; suite ids remain `unit`, `api-integration`, `web` (with the existing
web auth-mode variants), and `management-web` so normalized totals and grouping stay
unchanged.

If a job's artifact is missing or contributes zero fragments, `report` writes a generic failure
fragment for that job using the suite ids `unit`, `api-integration`, `web`, and
`management-web` and includes the job result. It then runs
`org-shared/scripts/testing/test-report/normalize.mjs` with `--tier full` and
`org-shared/scripts/testing/test-report/summary.mjs` to write `test-run-summary.json`,
`test-run-summary.md`, and the GitHub step summary. The `nightly-report` artifact keeps the
same schema as before the split.

## Logs and failure annotations

Each nightly suite job runs `scripts/ci/run-nightly-web-api.sh`, which sources
`scripts/ci/ci-log.sh` and writes full raw output under `.artifacts/nightly/<job>/logs/`
(or `NIGHTLY_ARTIFACT_DIR/logs/`) and uploads it in the job's 30-day artifact.

- `ci_stage` prints a UTC timestamped line such as `[17:45:03 UTC] Starting unit` before
  major stages (deps, seeds, suites, and Playwright runs).
- In GitHub Actions (`GITHUB_ACTIONS=true`), verbose command, seed, and Playwright output is
  wrapped in `::group::` / `::endgroup::` markers so it is collapsed by default. Locally the
  same boundaries print as plain `--- <title>` headings.
- Passing suites print one concise line:
  `PASS | <suite> | <seconds>s | <log path>`. Full output stays in the log file rather than
  being repeated as a summary.
- Failures print a GitHub Actions annotation (`::error title=<suite>::<message>`, with `%`,
  `\r`, and `\n` escaped) and the last ~50 lines of the suite log. Locally the annotation is a
  plain `FAIL | <suite> | <message>` stderr line. Failure fragments, manifest entries, report
  normalization, and exit codes are unchanged.

## Local reproduction

`scripts/ci/run-nightly-web-api.sh` accepts `NIGHTLY_JOB=unit|api-integration|web|management-web|all`
and defaults to `all` for local/backward compatibility. `all` writes the combined layout to
`.artifacts/nightly/web-api`; a single job writes to `.artifacts/nightly/<job>` unless
`NIGHTLY_ARTIFACT_DIR` overrides it.

```bash
NIGHTLY_JOB=unit bash scripts/ci/run-nightly-web-api.sh
NIGHTLY_JOB=api-integration bash scripts/ci/run-nightly-web-api.sh
NIGHTLY_JOB=web bash scripts/ci/run-nightly-web-api.sh
NIGHTLY_JOB=management-web bash scripts/ci/run-nightly-web-api.sh
```

Local web setup, seeds, and report commands are documented in
[E2E-PAGE-TESTING.md](E2E-PAGE-TESTING.md), [E2E-SPEC-REPORT-COMMANDS.md](E2E-SPEC-REPORT-COMMANDS.md),
and [TEST-SETUP.md](TEST-SETUP.md).

## Mobile and BrowserStack

MetaBoost has no mobile app, so this workflow intentionally has no mobile, mobile-cloud, or
BrowserStack device jobs. `scripts/ci/device-cloud-manifest.json` remains only a scaffold;
mobile cloud/BrowserStack parity is deferred until MetaBoost has a mobile app.
