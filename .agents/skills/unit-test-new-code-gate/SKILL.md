---
name: unit-test-new-code-gate
description: Use when adding a page, flow, or module with critical business logic.
version: 1.0.0
---

# Unit Test New Code Gate

## Gate

When changing critical business logic, add or update unit tests in the same change.

## Critical Logic Includes

- Auth, identity, token, session, and membership checks
- Management-api permission and invitation flows
- Rate limiting and abuse protection behavior
- ORM decision logic that affects persisted state (billing, bucket, user)
- Standard-endpoint signing and registry validation
- RSS parse policy and currency conversion edge cases

## Acceptable Exceptions

An exception is acceptable only when one of these is true:

1. Change is strictly non-behavioral (comment, rename, formatting)
2. Logic is fully exercised by existing tests and no branch behavior changed
3. Testability requires substantial refactor outside request scope

## Required Exception Note

If skipping tests for changed critical logic, document:

- Why tests were skipped
- What risk remains
- What follow-up test should be added later

## Verification

- Run workspace tests for changed areas first (`npm run test -w <workspace>` or root `npm run test:unit`).
- Run `make e2e_test_api` when API integration behavior changed.
- Run targeted E2E make targets when web/management-web behavior changed (see **response-ending-make-verify**).
- Run narrow API integration and web/management-web E2E yourself inside `org-sandbox` whenever the
  container test stack supports it; do not defer to the operator by default. Report an exact
  missing sandbox capability as a setup gap to fix/report.
