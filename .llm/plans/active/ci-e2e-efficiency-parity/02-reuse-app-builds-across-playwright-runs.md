**Model:** DeepSeek V4.1 Flash 1214 · **Reasoning:** high

# 02 — Reuse app builds across MetaBoost Playwright runs

## Issue

none (MetaBoost plans do not file GitHub issues)

## Scope

Match Podverse PR [#1151](https://github.com/podverse/podverse/pull/1151) where it fits
MetaBoost. MetaBoost Playwright webServer commands rebuild API, sidecars, and Next apps inside
each Playwright invocation. The CI smoke gate runs `npm run build:apps` and then the Playwright
smoke suites rebuild those apps again. Local auth-mode runs (`make e2e_test`, `e2e_test_web`,
`e2e_test_playwright`, `e2e_test_report`) rebuild the web stack for default, signup-enabled, and
admin-only-email modes even though MetaBoost serves those values through runtime config.

Add an explicit opt-in `E2E_SKIP_BUILD=1` that reuses existing build outputs and fails fast when
outputs are missing. Keep the default behavior unchanged: local runs and any invocation without
the flag still build. Do not skip builds for standalone single-mode targets whose first run has
not built the stack.

## Steps

1. Run `./org-shared/llm/scripts/check-submodule.sh`; stop if it fails.
2. Audit the runtime-config path before wiring skip mode:
   - Read `apps/web/src/config/runtime-config*.ts`, `apps/web/src/config/env.ts`,
     `apps/web/src/app/layout.tsx`, and the equivalent `apps/management-web/src/config/*` files.
   - Confirm `NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE`, API base URLs, and sidecar values used by E2E
     come from the runtime sidecar (`RUNTIME_CONFIG_URL`) or server runtime env rather than
     being frozen into the Next build. If any variant genuinely needs a build-time
     `NEXT_PUBLIC_*` value, keep that workspace's build in the command for that variant and
     document why in the plan handoff and `docs/testing/E2E-PAGE-TESTING.md`.
3. Add `E2E_SKIP_BUILD=1` support:
   - In `apps/web/playwright.e2e-webservers.ts`: when `process.env.E2E_SKIP_BUILD === '1'`,
     omit the `npm run build -w @metaboost/api`, `npm run build -w @metaboost/web-sidecar`, and
     `npm run build -w @metaboost/web` prefixes; keep the existing start/dev:sidecar commands
     and their env prefixes intact.
   - In `apps/management-web/playwright.config.ts`: when `process.env.E2E_SKIP_BUILD === '1'`,
     omit the `npm run build -w @metaboost/management-api`,
     `npm run build -w @metaboost/management-web-sidecar`, and
     `npm run build -w @metaboost/management-web` prefixes; keep start/dev:sidecar env intact.
   - Before starting a server in skip mode, verify the expected output exists and fail with a
     clear message naming the missing workspace/build command. Check at least:
     `apps/api/dist/index.js`, `apps/management-api/dist/index.js`,
     `apps/web/sidecar/dist/server.js`, `apps/management-web/sidecar/dist/server.js`,
     `apps/web/.next/BUILD_ID`, and `apps/management-web/.next/BUILD_ID`.
   - Default behavior without the flag must remain byte-for-byte equivalent in intent: rebuild
     as today.
4. Add focused unit tests for any skip-build command/validation helper:
   - Extend `apps/web/src/test/playwright.e2e-server-env.test.ts` (or add a colocated test
     beside a new helper) to cover flag off (build prefixes present), flag on (build prefixes
     omitted, start/env commands preserved), and missing-output validation failure.
   - If a shared helper is placed in a new file, keep its test runnable with the existing
     `npm run test:unit -w @metaboost/web` command; avoid importing across apps.
5. Wire CI smoke reuse:
   - In `.github/workflows/ci.yml`, the `Run smoke gate` step already follows `npm run
     build:apps` and sets `SMOKE_SKIP_BUILD=1` / `SMOKE_SKIP_DEPS=1`; add `E2E_SKIP_BUILD: "1"`
     only after verifying locally that the `build:apps` output works with Playwright's runtime
     env prefixes (run the smoke command in Verification). If the audit finds a workspace whose
     build depends on E2E env, keep that workspace building and document the exception rather
     than weakening the smoke test.
6. Wire local repeated auth-mode runs in `makefiles/local/Makefile.local.e2e.mk`:
   - Add `E2E_SKIP_BUILD=1` to the signup-enabled and admin-only-email web invocations in
     `e2e_test_web`, `e2e_test`, `e2e_test_playwright`, and `e2e_test_report` (the first web
     invocation in each target builds the stack). Leave `e2e_test_web_signup_enabled`,
     `e2e_test_web_admin_only_email`, and single-spec/report targets unchanged so they build
     on their own.
   - Management-web builds its own stack; do not add skip mode there unless a preceding step in
     the same target already built it.
7. Update `docs/testing/E2E-PAGE-TESTING.md` to document `E2E_SKIP_BUILD=1`, its fail-fast
   checks, which targets use it, and that default local commands still build. Mention the CI
   smoke reuse.

## Key files

- `apps/web/playwright.e2e-webservers.ts`
- `apps/management-web/playwright.config.ts`
- `apps/web/src/test/playwright.e2e-server-env.test.ts`
- `.github/workflows/ci.yml`
- `makefiles/local/Makefile.local.e2e.mk`
- `docs/testing/E2E-PAGE-TESTING.md`

## Verification

- `node --test`/Vitest focused helper tests (run via the workspace test command configured for
  the test file added or extended).
- `npm run lint`
- `npm run type-check`
- `bash -n` on any changed shell script (if touched).
- Local operator checks after build: `make test_deps`, `npm run build:packages`,
  `npm run build:apps`, then `SMOKE_SKIP_BUILD=1 SMOKE_SKIP_DEPS=1 E2E_SKIP_BUILD=1 bash
  scripts/ci/run-smoke.sh`; and `make e2e_test_playwright` to confirm default, signup-enabled,
  and admin-only-email web modes restart cleanly with reused builds.
