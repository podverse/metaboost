---
name: completion-checks
description: Use when at a safe completion point to check the guidance budget and PR health and fix agent-fixable failures before reporting done or marking a PR ready.
version: 1.0.0
---

# Completion checks

At safe, reliable completion points, check repo and PR health yourself and fix agent-fixable
failures while context is loaded. This is normal safe agent work, not automatic
`@abcrunbyagent` invocation; archive checks stay read-only.

Run these checks at each completion point:

- Immediately after editing always-on guidance: `AGENTS.md`, skills, rules, opencode
  instructions, or other always-on guidance.
- After every push, open, or update of a PR, before reporting complete or handing off.
- Before marking a PR ready.

## Guidance inventory

After any always-on guidance edit, run from the repo root:

```bash
node org-shared/agent-tools/guidance-inventory/check.mjs --name metaboost
```

Fix byte-budget or check failures in the same change. Keep always-on text within the
4096-byte budget. Do not report done while guidance checks are unrun or failing.

## PR checks

After pushing or updating a PR, inspect its checks:

```bash
gh pr checks
gh pr view --json statusCheckRollup
```

Fix failing agent-fixable checks while context is loaded, including guidance, lint, type,
test, and label checks where relevant. If a pending or failing check is genuinely blocked on
CI or the operator, record the check names and exact follow-up in the PR `## Handoff` section
or the `> **Blocked:**` line with the `blocked` label. Do not report done while a fixable
required check is failing.

## Before declaring complete

Verify all of these:

- The worktree is clean and the commits are pushed to the PR branch.
- Checks are passing or any genuinely blocked ones are recorded as above.
- The PR `## Handoff` (Done, Next agent work, Operator decisions, Operator actions, Open
  questions and blockers) is current, including open questions and operator steps.
- Any guidance inventory check for changed guidance has passed.
- No work remains only in the worktree or chat.

Do not invoke `@abcrunbyagent` or `@abcarchive` automatically to perform these checks; the
agent runs them as normal safe work at completion points.
