---
name: e2e-page-tests
description: Use when adding a page or flow in web or management-web. Add or update the Playwright spec.
---

# E2E page tests

A layout, behavior, or condition change in `apps/web` or `apps/management-web` updates the Playwright spec for that page.

Spec location and the make command are in [reference.md](reference.md).

## Completion

Before reporting complete or handing off, follow **completion-checks**: run the guidance
inventory check after guidance edits, inspect PR checks after pushing or updating the PR, and
verify a clean worktree, pushed commits, current handoff, and open operator steps. Fix
agent-fixable failures while context is loaded; this is normal safe agent work, not automatic
`@abcrunbyagent`.
