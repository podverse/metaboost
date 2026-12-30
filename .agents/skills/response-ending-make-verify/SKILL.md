---
name: response-ending-make-verify
description: Read when adding a page or flow and the response needs the operator's API or web E2E commands. The agent already ran lint, type-check, and the narrow unit test.
version: 1.6.0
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

Run lint, type-check, and the narrow unit test for the code this turn touched. API integration
and E2E stay with the operator. The last **abcplan** prompt and every **abcrenovate** step run
lint, type-check, build, and `npm run test:unit`.

The operator block lists only API integration and web E2E. Omit lint, type-check, and unit
tests already run. Put those commands in a fenced `bash` block.

For UI changes (`apps/web/src`, `apps/management-web/src`, or `packages/ui` consumed by those
apps), follow **ui-e2e-screenshot-report** for the narrowest `make e2e_test_*_report_spec`
command. Reports are under `.artifacts/e2e-reports/latest/`.

## Required response behavior

1. End with a fenced `bash` block only for API integration and web E2E the agent did not run.
2. Omit lint, type-check, and unit tests already run. A plan-set prompt that is not the last omits the block.
3. Do not suggest direct Playwright execution (`npx playwright test ...` or `npm run test:e2e -w ...`) for standard E2E verification; use the `make` wrappers so seed/setup is included.
4. **E2E-affected changes:** If the change affects web or management-web UI or an E2E spec, the operator block includes the exact `make` command for that spec (for example `make e2e_test_web_report_spec SPEC=e2e/settings-bucket-owner.spec.ts`). An intermediate plan-set prompt still omits the block.
5. Prefer feature-scoped screenshot report commands over full-suite commands.
6. Choose the smallest command set that verifies the changed behavior.
7. Only recommend full-suite report mode when scope is broad or cross-cutting.
8. Render final verification commands inside a fenced `bash` code block so the UI shows a copy button.
9. Inside the fenced block, keep one command per line and avoid bullets/backticks.

## Command selection decision tree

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
- **Only when the change affected API tests:** If you modified API code, integration tests, auth, seed, or backend packages that could affect E2E outcomes, then give the user a command that **includes** API tests by prefixing with `E2E_API_GATE_MODE=on` (e.g. `make E2E_API_GATE_MODE=on e2e_test_web_report_spec SPEC=e2e/...`). Otherwise do **not** add the env var.
- **Optional:** User can pass `E2E_API_GATE_MODE=on` to run API tests before E2E; `E2E_API_GATE_MODE=auto` to run API tests only when changed files match API-impacting paths.

Examples (E2E-only, no API tests — use these by default):

- `make e2e_test_web_report_spec SPEC=e2e/<web-spec>.spec.ts`
- `make e2e_test_management_web_report_spec SPEC=e2e/<management-spec>.spec.ts`
- `make e2e_test_web_admin_only_email_report_spec SPEC=e2e/<spec>.spec.ts`

When API tests are needed (only if change affected API/integration tests):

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

1. The operator does not run API or E2E between COPY-PASTA prompts.
2. An **abcplan** last prompt already ran lint, type-check, build, and `npm run test:unit`. Collect
   **Verification** sections from each numbered plan file in the set.
3. Merge the operator-run checks into one fenced `bash` block: API integration and web E2E,
   scoped to the set. Omit lint, type-check, and unit tests already run.
4. Deduplicate commands. Order API, then web E2E. Scoped before a full suite.
5. Default E2E commands **without** `E2E_API_GATE_MODE` unless API or integration code changed across the set.
6. An intermediate COPY-PASTA prompt omits the block.

## Notes

- These report-mode targets capture step screenshots and write timestamped HTML reports in `.artifacts/e2e-reports/`.
- API gate: default is `off` (no API tests). Pass `E2E_API_GATE_MODE=on` to include API integration tests; `E2E_API_GATE_MODE=auto` for conditional run based on changed files.
- If a response includes non-UI/API-internal work, still end with the nearest relevant verification command and briefly explain why it is the best available check.
- If a verification command requires interactive input, stop and hand off using the **interactive-prompts** skill.
