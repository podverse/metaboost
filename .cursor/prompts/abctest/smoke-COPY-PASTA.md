# abctest smoke run {{SET}}

Started by `./scripts/abctest/run.sh smoke`, which copies this template into a fresh set and runs
it with plan-runner: one new agent per step, one step at a time. Every step follows the
**abctestall** skill § Runner steps. This repo has no separate smoke skill and no mobile app.
Do not paste these prompts into a chat.

When the run pauses, fix the cause and continue the same agent:
`./scripts/abctest/run.sh smoke --resume 'What you changed.'`

## Unit

- [ ] **01 — Unit tier**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
You are step 01 of abctest smoke run {{SET}}. Follow .cursor/skills/abctestall/SKILL.md § Runner steps.

Run tier 1 only (unit, packages and apps except API and management-api):
npm run test:unit
```

## Integration

- [ ] **02 — API and management-api integration**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
You are step 02 of abctest smoke run {{SET}}. Follow .cursor/skills/abctestall/SKILL.md § Runner steps.

Run tier 2 only. Build packages first, because the unit step may have changed them:
npm run build:packages
make test_deps
npm run test:e2e:api
```

## Startup

- [ ] **03 — Web and management-web home**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
You are step 03 of abctest smoke run {{SET}}. Follow .cursor/skills/abctestall/SKILL.md § Runner steps.

Run only these two startup specs, in this order. Do not run other specs:
make e2e_test_web_report_spec SPEC=e2e/home-unauthenticated.spec.ts
make e2e_test_management_web_report_spec SPEC=e2e/home-unauthenticated.spec.ts

Rerun one failing spec with the same command. Do not run the rest of the suite.
```

## Close

- [ ] **Close — Smoke summary**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** low

```
You are the last step of abctest smoke run {{SET}}. Do not run tests or change code.

Read every final message this run saved (01 through 03) and
.llm/plans/active/abctestall-deferred.md. Write the summary .cursor/skills/abctestall/SKILL.md § Done
describes: passes per tier, fixes (file, cause, rerun command, result), and deferred entries.
Name any tier whose post-fix rerun did not pass. If the deferred file has entries, end by telling
the operator to run ./scripts/abctest/run.sh deferred.
```
