**Model:** DeepSeek V4.1 Flash 1214 · **Reasoning:** high

# 01 — Lower MetaBoost Playwright CI retries from 2 to 1

## Issue

none (MetaBoost plans do not file GitHub issues)

## Scope

Match Podverse PR [#1157](https://github.com/podverse/podverse/pull/1157): in CI, Playwright
should retry a failed test once, not twice. Local runs keep zero retries. This reduces the
deterministic-failure cost from 3 attempts to 2 while still catching a single transient flake.
Do not change timeouts, workers, projects, or browser settings.

## Steps

1. Run `./org-shared/llm/scripts/check-submodule.sh`; stop if it fails.
2. In each of these files, change `retries: process.env.CI ? 2 : 0` to
   `retries: process.env.CI ? 1 : 0`:
   - `apps/web/playwright.config.ts`
   - `apps/web/playwright.signup-enabled.config.ts`
   - `apps/web/playwright.admin-only-email.config.ts`
   - `apps/management-web/playwright.config.ts`
3. Search `docs/` for any statement that CI Playwright retries are `2`; update it to `1` if
   present. Do not add new docs unless needed.
4. Do not add a new unit test for this static config value; verification is a search check and
   the repository lint/type checks.

## Key files

- `apps/web/playwright.config.ts`
- `apps/web/playwright.signup-enabled.config.ts`
- `apps/web/playwright.admin-only-email.config.ts`
- `apps/management-web/playwright.config.ts`

## Verification

- Confirm all four configs use `retries: process.env.CI ? 1 : 0` and no `process.env.CI ? 2`
  remains under `apps/**/playwright*.ts`.
- `npm run lint`
- `git diff --check`
