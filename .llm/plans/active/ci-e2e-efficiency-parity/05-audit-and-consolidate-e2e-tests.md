**Model:** DeepSeek V4.1 Flash 1214 · **Reasoning:** high

# 05 — Audit MetaBoost E2E tests for consolidation and cost

## Issue

none (MetaBoost plans do not file GitHub issues)

## Scope

Match the Podverse E2E consolidation audit (PRs [#1143](https://github.com/podverse/podverse/pull/1143)
and [#1149](https://github.com/podverse/podverse/pull/1149)) for MetaBoost's web and
management-web Playwright suites. MetaBoost has about 103 web specs and 102 management-web
specs plus three web auth-mode configs. Produce a data-backed audit from a completed full
Nightly E2E run on `develop`, then stop for operator approval. Do not delete, merge, or edit
any test in this plan.

Mobile Maestro auditing is deferred until MetaBoost has a mobile app.

## Steps

1. Run `./org-shared/llm/scripts/check-submodule.sh`; stop if it fails.
2. Pick the newest completed full Nightly E2E run on `develop` with `nightly-report` (after
   PR #211; use the completed run id/SHA in the audit). Download the `nightly-report` artifact
   (or the per-job `playwright.json` files) into a temporary/artifact directory only; do not
   commit large artifacts.
3. Analyze per-spec timing, failure, retry, and skipped data for the `web` and
   `management-web` Playwright suites. Also note total suite durations and the unit/API job
   durations from the same run.
4. Write the audit file at
   `.llm/plans/active/ci-e2e-efficiency-parity/audit-<run-id>.md` containing:
   - run URL/id/SHA and artifact paths used;
   - spec counts and suite durations for web and management-web;
   - top ~20 slowest specs per suite and slowest clusters by source area;
   - failure/retry/skip summary and any obvious flakiness or timeout clusters;
   - overlap options where a Playwright spec repeats behavior already asserted by Vitest
     unit tests or API integration tests (verify by reading the test bodies and coverage);
   - duplicate/redundant navigation or setup patterns across specs and proposed consolidations
     or removals, each mapped to the remaining test that preserves coverage;
   - auth-mode coverage notes for default, signup-enabled, and admin-only-email web configs;
   - a ranked proposal table with estimated minutes saved and risk, referencing the shared
     `e2e-efficiency-anti-patterns` guidance and MetaBoost `scripts/testing/e2e-manifest.json`
     areas/smoke lists (note any manifest/order-list updates a change would need).
5. Do not edit `apps/web/e2e/**`, `apps/management-web/e2e/**`, `makefiles/local/e2e-spec-order-*`,
   or `scripts/testing/e2e-manifest.json` in this plan. Do not open follow-up implementation PRs
   until the operator approves the proposal.
6. In the final response, include a large bold heading with the concrete expected savings
   (for example `## **Expected Savings: ...**`) and ask the operator to approve or reject each
   proposed group.

## Key files

- `.llm/plans/active/ci-e2e-efficiency-parity/audit-<run-id>.md` (new audit output)
- `apps/web/e2e/**` and `apps/management-web/e2e/**` (read only)
- `scripts/testing/e2e-manifest.json` and `makefiles/local/e2e-spec-order-*` (read only)

## Verification

- Confirm every spec counted in the normalized nightly summary appears once in the audit tables.
- Confirm every proposed removal/merge names the remaining spec or non-E2E test that keeps the
  behavior covered.
- `git status --short` shows only the audit file added (no product/test edits).
- `git diff --check`
