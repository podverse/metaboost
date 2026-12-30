---
name: api-testing
description: Use when changing an API route, auth, or env-dependent behavior. Add or update the integration test.
---

# API integration tests

Auth and env-dependent routes have a matching integration test. A UI change that follows from the API also updates the E2E spec.

File layout and the test database are in [reference.md](reference.md).

## Completion

Before reporting complete or handing off, follow **completion-checks**: run the guidance
inventory check after guidance edits, inspect PR checks after pushing or updating the PR, and
verify a clean worktree, pushed commits, current handoff, and open operator steps. Fix
agent-fixable failures while context is loaded; this is normal safe agent work, not automatic
`@abcrunbyagent`.
