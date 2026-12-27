**Model:** DeepSeek V4.1 Flash 1214 · **Reasoning:** high

# 04 — Concise MetaBoost CI logging and error surfacing

## Issue

none (MetaBoost plans do not file GitHub issues)

## Scope

Match the Podverse nightly logging work (PRs [#1139](https://github.com/podverse/podverse/pull/1139)
and [#1150](https://github.com/podverse/podverse/pull/1150)) where MetaBoost has CI scripts.
MetaBoost currently dumps full test output to the Actions console from
`scripts/ci/run-nightly-web-api.sh`, `scripts/ci/run-on-demand-e2e.sh`, and
`scripts/ci/run-smoke.sh`, with no stage groups, no concise pass summary, and no `::error::`
annotations. Full logs already exist under `.artifacts/.../logs/`.

Keep full raw logs in artifacts and preserve every script's exit code and normalized report
fragment/schema behavior. Device-cloud heartbeat logging does not apply until MetaBoost has a
mobile cloud path.

## Steps

1. Run `./org-shared/llm/scripts/check-submodule.sh`; stop if it fails.
2. Create `scripts/ci/ci-log.sh` with small shell helpers shared by the three scripts:
   - `ci_stage <name>` prints a UTC timestamped stage-start line.
   - `ci_group_start <title>` / `ci_group_end` emit `::group::<title>` / `::endgroup::` only
     when `GITHUB_ACTIONS=true`; otherwise they emit a plain heading or nothing.
   - `ci_pass_summary <suite> <duration_ms> <log_rel>` prints one concise passing line, e.g.
     `PASS | <suite> | <seconds>s | <log_rel>`.
   - `ci_failure_annotation <suite> <message>` emits `::error title=<suite>::<message>` when
     `GITHUB_ACTIONS=true`, plus a plain stderr line locally.
   - Escape `%`, `\r`, and `\n` in annotation text as GitHub requires.
3. Update `scripts/ci/run-nightly-web-api.sh`:
   - Use `ci_stage` before major stages, `ci_group_start`/`ci_group_end` around verbose passing
     output (unit command and Playwright run), `ci_pass_summary` on pass, and
     `ci_failure_annotation` plus the last ~50 log lines on failure. Keep writing full output
     to `$LOG_DIR/<suite>.log` and keep fragment/manifest writes unchanged.
   - Apply the same treatment to the playwright seed failure path and retain existing
     `OVERALL_RC` behavior.
4. Update `scripts/ci/run-on-demand-e2e.sh`:
   - Group e2e deps, seed, and Playwright phases; emit stage lines and pass summaries; on
     failure emit `::error::` and a short log tail while preserving setup-failure fallback
     fragments and report normalization. Keep `make e2e_teardown` cleanup behavior.
5. Update `scripts/ci/run-smoke.sh`:
   - Apply the same helper functions to command suites and Playwright suites, including seed
     failure paths; keep smoke fragment writing, fallback logic, exit code, and upload layout
     unchanged. Do not change `SMOKE_SKIP_BUILD`/`SMOKE_SKIP_DEPS` behavior.
6. Add `scripts/ci/ci-log.test.mjs` using Node's test runner; test helper output with
   `GITHUB_ACTIONS=true` and unset (group/endgroup, annotation escaping, pass line format) by
   sourcing the helper in a separate bash subprocess. Do not require Docker or browsers.
7. Update docs:
   - Add a "Logs and failure annotations" section to `docs/testing/NIGHTLY-E2E.md` (created by
     plan 03) describing log groups, pass lines, `::error::` annotations, and where full logs
     live.
   - Add a short note to `docs/testing/E2E-PAGE-TESTING.md` for on-demand and smoke log output.

## Key files

- `scripts/ci/ci-log.sh` (new)
- `scripts/ci/ci-log.test.mjs` (new)
- `scripts/ci/run-nightly-web-api.sh`
- `scripts/ci/run-on-demand-e2e.sh`
- `scripts/ci/run-smoke.sh`
- `docs/testing/NIGHTLY-E2E.md`
- `docs/testing/E2E-PAGE-TESTING.md`

## Verification

- `node --test scripts/ci/ci-log.test.mjs`
- `bash -n scripts/ci/ci-log.sh scripts/ci/run-nightly-web-api.sh scripts/ci/run-on-demand-e2e.sh scripts/ci/run-smoke.sh`
- `shellcheck` on the changed shell scripts when available (fix warnings or record why not applicable).
- `npm run lint` and `npm run type-check`
- Operator checks: run the smoke gate locally/CI and dispatch a manual nightly and on-demand
  run; confirm grouped logs, PASS lines, `::error::` on a controlled failing check if feasible,
  and unchanged artifacts/report totals.
