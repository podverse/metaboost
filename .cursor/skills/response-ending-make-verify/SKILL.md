---
name: response-ending-make-verify
description: End implementation responses with scoped make-based screenshot report commands for web and management-web verification.
version: 1.5.0
---

# Response-Ending Make Verification

The Cursor rule `end-with-targeted-make-report-verify` enforces this behavior; this skill is the extended reference (command tree, API gate, multi-spec).

Use this skill when answering implementation requests in this repo.

## Do not run tests during agent or plan work

- **Never run test or verification commands** (e.g. `make e2e_test_web`, `npm run test`, `make e2e_test_web_signup_enabled`) as part of your agent or plan implementation work.
- **Exceptions:** the last **abcplan** prompt and every **abcrenovate** step run lint, type-check, build, and `npm run test:unit` themselves (**abcplan**, **abcrenovate**).
- **Only instruct the user** to run those commands after your work is done. Provide the exact command(s) in a fenced `bash` block so the user can copy and run them.
- For **UI changes** (`apps/web/src`, `apps/management-web/src`, or `packages/ui/src` consumed by those apps), follow **ui-e2e-screenshot-report** to pick the narrowest `make e2e_test_*_report_spec` command and tell the operator where reports appear (`.artifacts/e2e-reports/latest/.../index.html`).
- This keeps agent sessions fast, avoids flaky runs in automation, and leaves verification to the user in their environment.

## Required response behavior

1. Give the user a runnable make command they can copy and run to verify the change; include it in a fenced `bash` code block at the end of the response.
2. End every implementation response with one or more runnable `make` commands.
3. Do not suggest direct Playwright execution (`npx playwright test ...` or `npm run test:e2e -w ...`) for standard E2E verification; use the `make` wrappers so seed/setup is included.
4. **E2E-affected changes (mandatory):** If the change affects E2E tests in any way (e.g. you modified UI in apps/web or apps/management-web, or you added/edited files under `apps/web/e2e/` or `apps/management-web/e2e/`), you **MUST** end the response with a fenced `bash` block containing the **EXACT** command(s) the user needs to run to E2E-verify that change. No exception. Use the specific spec path(s) that cover the changed behavior (e.g. `make e2e_test_web_report_spec SPEC=e2e/settings-bucket-owner.spec.ts`). This is non-negotiable.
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

1. Assume the operator ran every COPY-PASTA prompt back-to-back **without** running tests until this final step.
2. An **abcplan** last prompt already ran lint, type-check, build, and `npm run test:unit`. Collect
   **Verification** sections from each numbered plan file in the set.
3. Merge into one fenced `bash` block for the operator. After an abcplan gate, omit lint, build,
   and unit; list API and E2E only. Otherwise include `npm run build`, `npm run lint`,
   `npm run test:unit`, `npm run test:e2e:api`, scoped `make e2e_test_*_report_spec`, etc., as
   applicable to the set.
4. Deduplicate commands; order: build/lint → unit → API → E2E (scoped before full suite).
5. Default E2E commands **without** `E2E_API_GATE_MODE` unless API/integration code changed across the set.
6. For intermediate COPY-PASTA steps (not the last), end with verification commands for **that step only**.

## Notes

- These report-mode targets capture step screenshots and write timestamped HTML reports in `.artifacts/e2e-reports/`.
- API gate: default is `off` (no API tests). Pass `E2E_API_GATE_MODE=on` to include API integration tests; `E2E_API_GATE_MODE=auto` for conditional run based on changed files.
- If a response includes non-UI/API-internal work, still end with the nearest relevant verification command and briefly explain why it is the best available check.
- If a verification command requires interactive input, stop and hand off using the **interactive-prompts** skill.
