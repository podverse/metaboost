# MetaBoost CI and E2E efficiency parity with Podverse

Plan-only draft PR for bringing the recent Podverse CI and Playwright E2E efficiency
improvements into MetaBoost. This set does not implement product changes.

## Current parity

Already done in MetaBoost:

- CI workflow security hardening and SHA pinning (PR #209).
- Smoke gate and normalized test reports (PR #210).
- Nightly E2E and On-demand E2E workflows, selector manifest, and device-cloud manifest
  scaffold (PR #211).
- Shared `e2e-efficiency-anti-patterns` guidance synced through
  `org-shared` PR #161 and MetaBoost PR #218.

Not yet planned in MetaBoost before this set: MetaBoost `.llm/plans/active/` had only the
plan index and `.gitkeep`; no efficiency or BrowserStack parity plans existed.

## Podverse-to-MetaBoost parity map

| Podverse change | Applies to MetaBoost? | MetaBoost plan |
| --- | --- | --- |
| [PR #1157](https://github.com/podverse/podverse/pull/1157) lower CI Playwright retries from 2 to 1 | Yes; four MetaBoost Playwright configs still use `retries: process.env.CI ? 2 : 0` | 01 |
| [PR #1151](https://github.com/podverse/podverse/pull/1151) reuse one build across Playwright variants | Yes; MetaBoost rebuilds API/sidecar/Next inside every Playwright webServer and rebuilds apps in the smoke path after `build:apps`; local auth-mode runs rebuild the web stack three times | 02 |
| [PR #1152](https://github.com/podverse/podverse/pull/1152) split and shard nightly web-api jobs | Yes; MetaBoost nightly still runs unit, API integration, web, and management-web sequentially in one `web-api` job | 03 |
| [PR #1139](https://github.com/podverse/podverse/pull/1139) / [PR #1150](https://github.com/podverse/podverse/pull/1150) nightly logging and error surfacing | Yes; MetaBoost nightly, on-demand, and smoke scripts dump full logs with no stage groups or `::error::` annotations. Device-cloud heartbeat is deferred until a MetaBoost mobile app exists | 04 |
| [PR #1143](https://github.com/podverse/podverse/pull/1143) / [PR #1149](https://github.com/podverse/podverse/pull/1149) E2E test consolidation audit | Yes for MetaBoost web and management-web Playwright specs; mobile Maestro audit deferred until a mobile app exists | 05 |

## Deferred: mobile and BrowserStack parity

MetaBoost has no mobile app and its nightly/on-demand workflows intentionally have no mobile
or BrowserStack jobs yet. `scripts/ci/device-cloud-manifest.json` is only a scaffold. Do not
create MetaBoost mobile/BrowserStack implementation plans yet. When a MetaBoost mobile app or
secret-bearing device-cloud CI path is introduced, apply the Podverse mobile cloud work:

- failure-only heavy artifacts and bounded-concurrency downloads (Podverse PR #1148),
- parallel mobile cloud platforms (Podverse PR #1156),
- Tier 1 Maestro flow consolidation and optional BrowserStack sharding (Podverse PR #1158),
- device-cloud heartbeat and concisely surfaced polling errors (Podverse PR #1150),
- mobile audit/consolidation from the E2E audit (Podverse PR #1149),
- OpenBao OIDC/Tailscale WIF wiring and the MetaBoost mobile BrowserStack runbook.

## Plan map

1. [01-lower-playwright-ci-retries.md](01-lower-playwright-ci-retries.md) — set CI retries to 1 in all four Playwright configs.
2. [02-reuse-app-builds-across-playwright-runs.md](02-reuse-app-builds-across-playwright-runs.md) — add opt-in `E2E_SKIP_BUILD=1`, reuse builds in CI smoke and local auth-mode runs, and document it.
3. [03-split-nightly-web-api-jobs.md](03-split-nightly-web-api-jobs.md) — split the nightly `web-api` job into four parallel jobs, update report aggregation, and add MetaBoost nightly documentation.
4. [04-concise-ci-logging-and-error-surfacing.md](04-concise-ci-logging-and-error-surfacing.md) — stage banners, log groups, one-line pass summaries, and `::error::` failure annotations for nightly, on-demand, and smoke scripts.
5. [05-audit-and-consolidate-e2e-tests.md](05-audit-and-consolidate-e2e-tests.md) — data-backed audit of MetaBoost web and management-web Playwright specs from a completed full nightly run, stopping for operator sign-off before any test edits.

Run plans in order 01 through 05. They share Playwright configs, `scripts/ci/run-*.sh`,
`.github/workflows/nightly-e2e.yml`, and `docs/testing/`; do not run them in parallel in the
same checkout.

## Settled decisions

- Follow Podverse decisions that fit MetaBoost: CI Playwright retries `2 -> 1`; default local behavior keeps rebuilding unless `E2E_SKIP_BUILD=1` is explicitly set; nightly report schema and artifact normalization stay unchanged; audit stops before any test removal/merge until operator approval.
- MetaBoost has no mobile app, so mobile/BrowserStack efficiency work is deferred rather than stubbed into nightly/on-demand workflows.
- MetaBoost has no GitHub issue requirement for these plans per the MetaBoost `abcplan` rules; do not file GitHub issues for these planning changes.

## Handoff

- **Done:** Plans 01–05 implemented and merged (#220/#221/#225/#223/#227/#228/#229/#230). Manual Nightly E2E run [52055402946](https://github.com/podverse/metaboost/actions/runs/52055402946) on `develop` verified the guard, four split jobs and artifacts, report normalization with no fallback suites, and concise PASS logging; `management-web-e2e` failed 61/199 tests because the split job did not seed the main app test DB. Fix opened in #231 (`fix/nightly-management-web-seed`).
- **Next agent work:** Merge #231, then no further work in this plan set; any test consolidation/removal from the audit waits for operator approval in plan 05.
- **Operator decisions:** Review the plan 05 audit findings in #229 and approve/reject any proposed E2E test merges/removals.
- **Operator actions:** Review and merge #231; the next normal MetaBoost Nightly E2E run will verify the management-web seed fix (no second dispatch was started for run 52055402946).
- **Open questions and blockers:** Live verification of #231 is owed until the next normal Nightly E2E run.
