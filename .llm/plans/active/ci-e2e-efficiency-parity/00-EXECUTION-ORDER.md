# Execution order

Run these prompts sequentially from the MetaBoost checkout. Each prompt starts from the latest
`origin/develop` after the previous prompt's PR has merged into `develop`. Do not run overlapping
prompts in parallel because they edit shared Playwright configs, CI scripts, and nightly workflow
files.

1. [01-lower-playwright-ci-retries.md](01-lower-playwright-ci-retries.md)
2. [02-reuse-app-builds-across-playwright-runs.md](02-reuse-app-builds-across-playwright-runs.md)
3. [03-split-nightly-web-api-jobs.md](03-split-nightly-web-api-jobs.md)
4. [04-concise-ci-logging-and-error-surfacing.md](04-concise-ci-logging-and-error-surfacing.md)
5. [05-audit-and-consolidate-e2e-tests.md](05-audit-and-consolidate-e2e-tests.md) — stop after the audit report for operator approval.

Mobile/BrowserStack parity is deferred until MetaBoost has a mobile app; see the parity map in
`00-SUMMARY.md`. This plan-only draft PR stays draft and is never merged.
