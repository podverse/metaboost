**Model:** DeepSeek V4.1 Flash 1214 · **Reasoning:** high

# 03 — Split and parallelize the MetaBoost nightly web-api job

## Issue

none (MetaBoost plans do not file GitHub issues)

## Scope

Match the Podverse split/shard direction from PR [#1152](https://github.com/podverse/podverse/pull/1152)
without copying the mobile jobs MetaBoost does not have. MetaBoost's nightly `web-api` job runs
unit tests, API integration tests, the web Playwright suite (103 specs), and the
management-web Playwright suite (102 specs) sequentially in one job. Split them into four
parallel jobs with separate artifacts and keep the normalized `nightly-report` output contract
unchanged.

Do not add Playwright sharding or mobile/cloud jobs in this plan. Measure the split jobs'
durations after a full nightly run and open a follow-up if further sharding is worthwhile.

## Steps

1. Run `./org-shared/llm/scripts/check-submodule.sh`; stop if it fails.
2. Extend `scripts/ci/run-nightly-web-api.sh` with a job selector:
   - Accept `NIGHTLY_JOB` (`unit`, `api-integration`, `web`, `management-web`, or `all`) with
     `all` as default for local/backward compatibility.
   - In single-job mode run only that phase and write the same fragment/manifest layout into
     that job's artifact directory (`NIGHTLY_ARTIFACT_DIR`), with `manifest.json` `job` set to
     the selected job id. Keep the existing suite ids (`unit`, `api-integration`, `web`,
     `management-web`) so normalized totals and report grouping stay unchanged.
   - `unit` must not require database/Playwright setup; `api-integration`, `web`, and
     `management-web` run the required `make test_deps` (and seed/teardown as today). Keep the
     existing `cleanup`/`make e2e_teardown` behavior for jobs that need it.
3. Update `.github/workflows/nightly-e2e.yml`:
   - Keep `guard` and `report` and the existing schedule/change-gate behavior unchanged.
   - Replace the single `web-api` job with four `needs: guard` jobs:
     `unit-tests`, `api-integration`, `web-e2e`, and `management-web-e2e`. Each uses the same
     `if: needs.guard.outputs.run_suite == 'true'` and `permissions: contents: read, actions: read`.
     - `unit-tests`: checkout, setup-node, `npm ci` with retry, `npm run build:packages`,
       run the script with `NIGHTLY_JOB=unit`, upload artifact `nightly-unit-tests`.
     - `api-integration`: same base setup, then `NIGHTLY_JOB=api-integration` (starts test
       deps in script), upload `nightly-api-integration`.
     - `web-e2e`: same base setup plus Playwright Chromium cache/install, then
       `NIGHTLY_JOB=web`, upload `nightly-web-e2e`.
     - `management-web-e2e`: same base setup plus Playwright Chromium cache/install, then
       `NIGHTLY_JOB=management-web`, upload `nightly-management-web-e2e`.
     - Each artifact uses the existing `.artifacts/nightly/<job>` path and 30-day retention;
       upload steps use `if: always()`.
   - Update `report` to `needs: [guard, unit-tests, api-integration, web-e2e,
     management-web-e2e]`; download artifacts with `pattern: nightly-*` and
     `merge-multiple: false`; collect `--fragment` args from every downloaded
     `*/manifest.json`. Replace the single web-api fallback with per-job fallbacks using the
     four job results and the existing suite ids (`unit`, `api-integration`, `web`,
     `management-web`). Keep `nightly-report` upload, `test-run-summary.json`/`.md`, and the
     GitHub step summary unchanged in schema.
   - Keep workflow actions SHA-pinned and checkouts on `persist-credentials: false` as today.
4. Create `docs/testing/NIGHTLY-E2E.md` for MetaBoost (there is no MetaBoost nightly doc yet):
   - Document schedule/guard/change gate, all jobs and artifact names, report normalization,
     manual dispatch (`workflow_dispatch` from `develop`), and links to
     `docs/testing/E2E-PAGE-TESTING.md`.
   - State that mobile cloud/BrowserStack jobs are deferred until MetaBoost has a mobile app.
5. Do not change `scripts/ci/nightly-change-gate.mjs` unless a job-name dependency requires
   it; update its tests only if needed. Do not change on-demand E2E behavior in this plan.

## Key files

- `.github/workflows/nightly-e2e.yml`
- `scripts/ci/run-nightly-web-api.sh`
- `docs/testing/NIGHTLY-E2E.md` (new)
- `scripts/ci/nightly-change-gate.mjs` / `.test.mjs` (only if job-name matching needs it)

## Verification

- `bash -n scripts/ci/run-nightly-web-api.sh`
- YAML parse check across `.github/workflows/*.yml`
- `node --test scripts/ci/nightly-change-gate.test.mjs`
- `npm run lint` and `npm run type-check`
- Operator dispatch check: run `nightly-e2e.yml` with `workflow_dispatch` on a branch/develop
  after the PR is merged and confirm all four job artifacts exist, `nightly-report` has no
  fallback suites on a clean run, and normalized totals match the pre-split baseline
  (unit tests, API integration suites, web specs, management-web specs).
