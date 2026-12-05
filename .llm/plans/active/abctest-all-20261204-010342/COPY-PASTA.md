# abctestall run abctest-all-20261204-010342

Started by `./scripts/abctest/run.sh all`, which copies this template into a fresh set and runs it
with plan-runner: one new agent per step, one step at a time. Every step follows the **abctestall**
skill § Runner steps. Do not paste these prompts into a chat.

The run stays in this checkout on the current branch. Do not create a git worktree. Do not run
`git add`, `git commit`, or `git push`. Leave every fix unstaged. This repo has no mobile app.

When the run pauses, fix the cause and continue the same agent:
`./scripts/abctest/run.sh all --resume 'What you changed.'`

## Unit

- [x] **01 — Unit tier**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
You are step 01 of abctestall run abctest-all-20261204-010342. Follow .cursor/skills/abctestall/SKILL.md § Runner steps.

Stay in this checkout on the current branch. Do not create a git worktree. Do not run git add, git commit, or git push. Leave every change unstaged.

Run tier 1 only (unit, packages and apps except API and management-api):
npm run test:unit
```

## Integration

- [x] **02 — API and management-api integration**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
You are step 02 of abctestall run abctest-all-20261204-010342. Follow .cursor/skills/abctestall/SKILL.md § Runner steps.

Stay in this checkout on the current branch. Do not create a git worktree. Do not run git add, git commit, or git push. Leave every change unstaged.

Run tier 2 only. Build packages first, because the unit step may have changed them:
npm run build:packages
make test_deps
npm run test:e2e:api
```

## Playwright

- [x] **03 — Web Playwright**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
You are step 03 of abctestall run abctest-all-20261204-010342. Follow .cursor/skills/abctestall/SKILL.md § Runner steps.

Stay in this checkout on the current branch. Do not create a git worktree. Do not run git add, git commit, or git push. Leave every change unstaged.

Run the base web Playwright suite only. Build packages first:
npm run build:packages
make e2e_test_web

Rerun one failing spec with make e2e_test_web_report_spec SPEC=<path>.
```

- [x] **04 — Web Playwright auth variants**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
You are step 04 of abctestall run abctest-all-20261204-010342. Follow .cursor/skills/abctestall/SKILL.md § Runner steps.

Stay in this checkout on the current branch. Do not create a git worktree. Do not run git add, git commit, or git push. Leave every change unstaged.

Run the web auth variants only, in this order:
make e2e_test_web_signup_enabled
make e2e_test_web_admin_only_email

Rerun one failing spec with make e2e_test_web_report_spec SPEC=<path>, or the admin-only report
target when that config owns the spec.
```

- [x] **05 — Management-web Playwright**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
You are step 05 of abctestall run abctest-all-20261204-010342. Follow .cursor/skills/abctestall/SKILL.md § Runner steps.

Stay in this checkout on the current branch. Do not create a git worktree. Do not run git add, git commit, or git push. Leave every change unstaged.

Run management-web only:
make e2e_test_management_web

Rerun one failing spec with make e2e_test_management_web_report_spec SPEC=<path>.
```

## Close

- [x] **Close — Sweep summary**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** low

```
You are the last step of abctestall run abctest-all-20261204-010342. Do not run tests or change code. Do not create a git worktree. Do not run git add, git commit, or git push.

Read every final message this run saved (01 through 05) and
.llm/plans/active/abctestall-deferred.md. Write the summary .cursor/skills/abctestall/SKILL.md § Done
describes: passes per tier, fixes (file, cause, rerun command, result), and deferred entries.
Name any tier whose post-fix rerun did not pass. If the deferred file has entries, end by telling
the operator to run ./scripts/abctest/run.sh deferred.
```
