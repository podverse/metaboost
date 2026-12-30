---
name: response-ending-make-verify
description: Read when adding a page or flow and the response needs verification commands. Run supported API integration and web E2E yourself inside org-sandbox; the block lists only unrun genuinely operator-only or unsupported checks.
version: 1.7.0
---

# Response-ending verification commands

Use this skill when the reply needs a command the agent did not run.

## Completion checks

Before the final response or handoff, follow **completion-checks**: run the guidance inventory
check after guidance edits, inspect PR checks after pushing or updating a PR, and verify a
clean worktree, pushed commits, current handoff, and open operator steps. Never report done
while a fixable required check is failing or guidance checks are unrun. This is normal safe
agent work, not automatic `@abcrunbyagent`.

## What the agent runs

Run lint, type-check, and the narrow unit test for the code this turn touched. Run narrow
API integration and web/management-web E2E make targets yourself inside `org-sandbox` whenever
the container test stack supports it, using the image-installed Playwright Chromium from
org-shared #320 (no host Playwright browser and no Docker socket). Do not defer those checks to
the operator by default. The last **abcplan** prompt and every **abcrenovate** step run lint,
type-check, build, `npm run test:unit`, and supported narrow API integration/Playwright checks.

The verification block lists only genuinely operator-only or unsupported checks the agent did
not run. Omit lint, type-check, unit tests, and supported API integration and web E2E already
run. Put unrun checks in a fenced `bash` block.

Hand off only genuinely operator-only steps: host hardware/devices or Maestro,
BrowserStack/cloud, secrets/credentials, or an environment gap outside the agent's control. Report
the exact missing capability. A missing sandbox or consumer container test-stack capability (for
example no browser, service, or port support) is a setup gap to fix or report, not an automatic
operator handoff.

For UI changes (`apps/web/src`, `apps/management-web/src`, or `packages/ui` consumed by those
apps), follow **ui-e2e-screenshot-report** for the narrowest `make e2e_test_*_report_spec`
command. Reports are under `.artifacts/e2e-reports/latest/`.

## Required response behavior

1. Run the narrow checks yourself inside `org-sandbox` first. End with a fenced `bash` block only for API integration or web E2E that you could not run (genuinely operator-only or unsupported; name the exact missing capability).
2. Omit lint, type-check, and unit tests already run. A plan-set prompt that is not the last omits the block.
3. Do not suggest direct Playwright execution (`npx playwright test ...` or `npm run test:e2e -w ...`) for standard E2E verification; use the `make` wrappers so seed/setup is included.
4. **E2E-affected changes:** If the change affects web or management-web UI or an E2E spec, run the exact `make` command for that spec (for example `make e2e_test_web_report_spec SPEC=e2e/settings-bucket-owner.spec.ts`) inside `org-sandbox`; include it in the block only if it could not run. An intermediate plan-set prompt still omits the block.
5. Prefer feature-scoped screenshot report commands over full-suite commands.
6. Choose the smallest command set that verifies the changed behavior.
7. Only recommend full-suite report mode when scope is broad or cross-cutting.
8. Render final verification commands inside a fenced `bash` code block so the UI shows a copy button.
9. Inside the fenced block, keep one command per line and avoid bullets/backticks.

## Command selection decision tree

- API integration change:
  - `make e2e_test_api` (run inside `org-sandbox`; uses `make test_deps`)
- Web-only feature (single page/flow):
  - `make e2e_test_web_report_spec SPEC=e2e/<web-spec>.spec.ts`
- Signup-enabled web flows (duplicate email, successful signup redirect):
  - `make e2e_test_web_signup_enabled`
- Management-web-only feature (single page/flow):
  - `make e2e_test_management_web_report_spec SPEC=e2e/<management-spec>.spec.ts`
- Cross-app feature touching both web and management-web:
  - `make e2e_test_report_scoped WEB_SPEC=e2e/<web-spec>.spec.ts MGMT_SPEC=e2e/<management-spec>.spec.ts`
- Lightweight broad smoke check:
  - `make e2e_test_home_report`
- Broad regression or pre-deploy confidence (four reports: one per web auth mode + management-web):
  - `make e2e_test_report`

## API gate: default is no API tests (required)

- **Default (no env var):** E2E commands **do not run** API integration tests. The Makefile default is `E2E_API_GATE_MODE=off`. When you give the user E2E verification commands, **always** give them without `E2E_API_GATE_MODE` so they get the default (skip API tests). This is required for all E2E-only verification.
- **Only when the change affected API tests:** If you modified API code, integration tests, auth, seed, or backend packages that could affect E2E outcomes, run the API integration check separately with `make e2e_test_api` (or give the E2E command with `E2E_API_GATE_MODE=on` when it could not run in the agent's container). Otherwise do **not** add the env var.
- **Optional:** User can pass `E2E_API_GATE_MODE=on` to run API tests before E2E; `E2E_API_GATE_MODE=auto` to run API tests only when changed files match API-impacting paths.

Examples (E2E-only, no API tests — use these by default):

- `make e2e_test_web_report_spec SPEC=e2e/<web-spec>.spec.ts`
- `make e2e_test_management_web_report_spec SPEC=e2e/<management-spec>.spec.ts`
- `make e2e_test_web_admin_only_email_report_spec SPEC=e2e/<spec>.spec.ts`

When API tests are needed (only if change affected API/integration tests):

- `make e2e_test_api`
- `make E2E_API_GATE_MODE=on e2e_test_web_report_spec SPEC=e2e/<web-spec>.spec.ts`
- `make E2E_API_GATE_MODE=on e2e_test_management_web_report_spec SPEC=e2e/<management-spec>.spec.ts`
- `make E2E_API_GATE_MODE=on e2e_test_report_scoped WEB_SPEC=... MGMT_SPEC=...`

Multi-spec input:

- `SPEC`, `WEB_SPEC`, and `MGMT_SPEC` support comma-separated values.
- Example:
  - `make e2e_test_web_report_spec SPEC=e2e/buckets.spec.ts,e2e/invite.spec.ts`
  - `make e2e_test_report_scoped WEB_SPEC=e2e/buckets.spec.ts,e2e/bucket-detail.spec.ts MGMT_SPEC=e2e/buckets.spec.ts,e2e/events.spec.ts`

## Copy-pasta final prompt (cumulative verification)

When you complete the **last** step in a plan set (`COPY-PASTA.md` / `00-EXECUTION-ORDER.md`):

1. The agent runs the supported API integration and web E2E checks inside `org-sandbox` between
   COPY-PASTA prompts; do not defer them to the operator by default.
2. An **abcplan** last prompt already ran lint, type-check, build, and `npm run test:unit`, plus
   supported narrow API integration/Playwright checks. Collect **Verification** sections from each
   numbered plan file in the set.
3. Run any still-unrun supported API integration and web E2E inside `org-sandbox`, then put only
   genuinely operator-only or unsupported checks in one fenced `bash` block, scoped to the set and
   naming any exact missing capability. Omit lint, type-check, unit tests, and checks already run.
4. Deduplicate commands. Order API, then web E2E. Scoped before a full suite.
5. Default E2E commands **without** `E2E_API_GATE_MODE` unless API or integration code changed across the set.
6. An intermediate COPY-PASTA prompt omits the block.

## Notes

- These report-mode targets capture step screenshots and write timestamped HTML reports in `.artifacts/e2e-reports/`.
- API gate: default is `off` (no API tests). Pass `E2E_API_GATE_MODE=on` to include API integration tests; `E2E_API_GATE_MODE=auto` for conditional run based on changed files.
- If a response includes non-UI/API-internal work, run the nearest relevant supported check; include a command in the block only if it could not run and explain why.
- If a verification command requires interactive input, stop and hand off using the **interactive-prompts** skill.
