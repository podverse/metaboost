---
name: ui-e2e-screenshot-report
description: Use when adding a page or flow that needs an end-to-end screenshot report.
version: 1.1.0
---

# UI Change E2E Screenshot Report

Use this skill when you modify **visual or interactive UI** in:

- `apps/web/src/**`
- `apps/management-web/src/**`
- `packages/ui/src/**` (when behavior or layout affects web or management-web)

## Agent verification (UI changes)

Run E2E yourself inside `org-sandbox` with a targeted screenshot report whenever the container
test stack supports it; do not defer to the operator by default. The image includes Playwright
Chromium from org-shared #320, so use the make targets from the repo root with no host Playwright
browser and no Docker socket:

1. Pick the **narrowest** spec that covers the changed surface (add or update the spec when behavior changed; see **e2e-page-tests**).
2. Run the matching make target inside `org-sandbox` (for example through `make sandbox_exec`
   from the host, or in the container shell).
3. Report the screenshot location and mention the concrete timestamped path printed by make:
   - Primary: `.artifacts/e2e-reports/latest/web/index.html` or `.artifacts/e2e-reports/latest/management-web/index.html`
   - Also mention the concrete timestamped path printed by make (e.g. `.artifacts/e2e-reports/20260528-143022/web/index.html`).
4. Only if the check cannot run because the sandbox image or consumer test stack lacks a browser,
   service, or port capability, treat that as a setup gap to fix/report and record the exact
   missing capability; do not claim API integration or Playwright E2E is operator-only when the
   container stack supports it.

## Commands

- Web: `make e2e_test_web_report_spec SPEC=e2e/<spec>.spec.ts`
- Management-web: `make e2e_test_management_web_report_spec SPEC=e2e/<spec>.spec.ts`
- Both apps: `make e2e_test_report_scoped WEB_SPEC=e2e/<web>.spec.ts MGMT_SPEC=e2e/<mgmt>.spec.ts`

Use `SPEC` paths relative to the app `e2e/` folder (e.g. `e2e/login.spec.ts`), not `apps/web/e2e/...`.

Do **not** use `npx playwright test` directly; make handles seed, deps, and report output.

## API gate

Do **not** add `E2E_API_GATE_MODE=on` unless the change also requires API integration tests. Metaboost Makefile defaults to skipping API tests during E2E report runs.

## Response format

End the implementation response with:

1. The report path under `.artifacts/e2e-reports/latest/` when you ran the E2E target.
2. A fenced `bash` block with the exact command only when the target could not run in the
   agent's `org-sandbox` and a genuinely operator-only or unsupported capability is missing
   (state the exact missing capability).

Before declaring completion or handing off, follow **completion-checks**: run the guidance
inventory check after guidance edits, inspect PR checks after pushing or updating the PR, and
verify a clean worktree, pushed commits, current handoff, and open operator steps. Fix
agent-fixable failures while context is loaded; this is normal safe agent work, not automatic
`@abcrunbyagent`. The operator E2E command does not replace these checks.

## When this skill does not apply

- API-only, ORM, or config-only changes with no UI impact: follow **response-ending-make-verify**.
- Documentation-only edits under `docs/` with no component changes.

## Related

- **response-ending-make-verify** — command tree and API gate policy
- **end-with-targeted-make-report-verify** rule — narrow E2E report check when UI or E2E specs change
