---
name: abctestall
description: >-
  Requires the repo word (`abctestall metaboost`). Run unit tests, API integration, and
  Playwright from lightest to heaviest. Fix clear failures, leave them unstaged, and defer
  unclear ones. Use when the operator runs /abctestall or says abctestall, and in every step
  of an abctestall plan-runner run.
---

# `abctestall`

## Repo

The word immediately after the command is the repo. Do not infer it from the open workspace, the
open files, or a GitHub URL. If that word is missing, or it is not `metaboost`, ask and stop.

`abctestall podverse` stops. This checkout is MetaBoost. This repo has no mobile app and no
Maestro. Do not run a Podverse mobile sweep from here.

For the fast tiers plus only the home startup specs, the operator runs
`./scripts/abctest/run.sh smoke`. Those steps follow § Runner steps. There is no separate smoke
skill.

A failing Playwright spec is reread from the make command that ran it. Step screenshots land
under `.artifacts/e2e-reports/`. Do not use **abce2etestdebug** or **abce2efulltestdebug**. Those
skills assume Podverse report paths and Maestro.

## When the operator invokes it

Do not run tests in that chat. The sweep runs under plan-runner: one fresh agent per step, one
step at a time, each on Cursor Grok 4.7 at the reasoning its template line names, with Fast off.
Reply with the command, labeled **Root**:

```bash
./scripts/abctest/run.sh all
```

Tell the operator, briefly:

- First time on a computer: `npm --prefix ../agent-tools/plan-runner install`, then
  `node ../agent-tools/plan-runner/run-plan-set.mjs --login`.
- When the run pauses, fix the cause and continue the same agent:
  `./scripts/abctest/run.sh all --resume 'What you changed.'`
- Progress prints in the terminal. Each step's final message is saved in
  `.artifacts/plan-runner/<set>/`; the Close step's message is the summary.
- A narrow startup check is `./scripts/abctest/run.sh smoke`.

The steps are in [all-COPY-PASTA.md](/.cursor/prompts/abctest/all-COPY-PASTA.md). The script copies
that template into a fresh set under `.llm/plans/active/` in this checkout and continues an open
run instead of starting a second one.

This sweep stays in the current checkout on the current branch. Do not create a git worktree and
do not move the plan set.

The rest of this skill is what each runner step follows.

## Runner steps

A step runs only the tier its prompt names, from the monorepo root. This step overrides the usual
"do not run tests during agent work" rule for those commands.

- Stay in this checkout on the current branch. Do not create a git worktree. Do not run `git add`,
  `git commit`, or `git push`. Leave every product and test fix unstaged.
- Read the previous step's final message in `.artifacts/plan-runner/<set>/` first, for services
  already started and notes for later steps.
- A test failure never blocks the run. Fix what is clear, defer the rest as § Failures describes,
  and finish with `RUNNER-STATUS: DONE`. This replaces the runner's "stop after two failed
  rounds" instruction for this run.
- Report `RUNNER-STATUS: BLOCKED` only when the tier cannot run at all and only the operator can
  fix it: Docker is not running, or Postgres or Valkey will not listen on the test ports. Say
  exactly what the operator must do.
- End with notes for later steps: services you started and their ports, fixes that touched shared
  code, and entries you deferred.

## Order

Tiers run lightest first. A tier is finished, including fixes and deferred entries, before the
next step starts.

1. **Unit** (packages and apps except API and management-api): `npm run test:unit`
2. **API and management-api integration**: `npm run build:packages`, `make test_deps`, then
   `npm run test:e2e:api`. Test Postgres is **5632** and test Valkey is **6579**.
3. **Web Playwright**: `make e2e_test_web`
4. **Web auth variants**, in order: `make e2e_test_web_signup_enabled`, then
   `make e2e_test_web_admin_only_email`
5. **Management-web Playwright**: `make e2e_test_management_web`

Static checks (`lint`, `type-check`, `i18n:validate`, `build`) are not part of this sweep.

Rerun one failing spec with `make e2e_test_web_report_spec SPEC=<path>` or
`make e2e_test_management_web_report_spec SPEC=<path>`.

## Services

The operator may have nothing running. `make test_deps` and the `make e2e_*` targets start what
the tier needs. Inspect listeners before starting anything yourself. Do not kill an unidentified
or operator-owned process. Do not create a second Postgres or Valkey when the test ports are
already healthy.

## Failures

Work one failing unit at a time: one Vitest file or workspace, or one Playwright spec. Read the
failure before editing. Fix the test or the product code when the cause is clear, then rerun the
narrowest command that covers that unit.

Do not raise timeouts, add retries, weaken assertions, or accept several outcomes as the first
response.

When the fix is not clear, stop changing that unit. Append an entry to
`.llm/plans/active/abctestall-deferred.md` (create the file on the first deferral) and continue
the tier. When an entry for the same test already exists, update it instead of adding another.
Each entry names the command, the assertion or error, what you tried, the competing
explanations, and what the operator would need to decide. Write it while the evidence is in
hand.

## Done

The Close step summarizes the run from every step's final message: passes per tier, fixes (file,
cause, rerun command, result), and deferred entries. Do not describe a tier as green when a
post-fix rerun has not actually passed.

**abctestdeferred** works the deferred file later. It resolves each entry, removes the entry
after a passing rerun, and deletes the file when none remain.
