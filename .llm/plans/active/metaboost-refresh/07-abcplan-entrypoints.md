# 07 — abcplan entrypoints

**Branch:** `chore/refresh-abcplan`

## Goal

Let this repo run plan-runner the way Podverse does: a wrapper script, the skills that
write plan sets, and a worktree helper. plan-runner stays the tool at
`../agent-tools/plan-runner`. Do not fork it. Do not recreate a `../plan-runner` directory.

## Constraints

- Do not port `abcdeployrun`, `abctriagereply`, `abcissue`, `abcbranchesmerge`, or
  `grok-bot-guide-sync`. Those are Podverse deploy, triage, and git-write flows.
- Do not allow `gh issue create`. MetaBoost's git overlay forbids it.
- Do not edit root `package.json` or `package-lock.json`.
- The root `Makefile` change is one include line. Plan 08 does not edit that file.
- Adapt skills so they name MetaBoost paths (`metaboost_<branch_slug>`, `make`
  E2E targets, no Maestro, no mobile store).
- Port a skill only after reading it and confirming it does not require a Podverse app.

## Authority

- Podverse `scripts/abcplan/run.sh`
- Podverse `scripts/abcresume/find-stops.mjs`
- Podverse `scripts/abctest/run.sh`
- Podverse `scripts/start-feature-worktree.sh` and `makefiles/git/Makefile.git.mk`
- Podverse `.cursor/skills/abcplan/SKILL.md`, `abcresume`, `abccommitmsg`,
  `abcremember`, `abconeatatime`, `abctestall`, `abctestdeferred`
- Podverse `.cursor/prompts/abcplan/` and `.cursor/prompts/abctest/`
- Podverse `.cursor/rules/copy-pasta-recommend-model.mdc`
- This repo's `.cursor/skills/git-worktree-sibling/SKILL.md` and root `Makefile`
- Sibling `../agent-tools/plan-runner/README.md` if present

Skip `abce2efulltestdebug` and `abce2etestdebug` when they assume Maestro or Podverse
report paths. MetaBoost E2E is `make e2e_*`. A thin pointer inside `abctestall` is
enough if the Podverse debug skills do not apply.

## Steps

1. Read `run.sh` and the prompt templates. Copy them and replace Podverse path names.
   The runner directory remains `../agent-tools/plan-runner`.
2. Copy `find-stops.mjs` and `abctest/run.sh` the same way. Point templates at
   `.cursor/prompts/abctest/`.
3. Add `scripts/start-feature-worktree.sh` and `makefiles/git/Makefile.git.mk` with a
   `start_feature_worktree` target. Include that makefile from the root `Makefile`
   next to `makefiles/local/Makefile.local.mk`. Directory names follow
   `git-worktree-sibling`: `metaboost_<branch_slug>`.
4. Update `git-worktree-sibling` so it mentions the helper and the submodule init a
   new worktree needs. Do not contradict `00-WORKTREES.md` in the refresh set. The
   skill is the lasting doc. The plan set is temporary.
5. Add `copy-pasta-recommend-model.mdc` with the Podverse model table. Drop mobile-only
   rows or mark them as not used in this repo. Keep the rule's job: pick the least
   expensive model that can do the prompt.
6. Add the skills listed above, rewritten for this repo's commands and git policy.
   `abcplan` must not tell agents to open GitHub issues.
7. Extend `.cursor/rules/abcmemory-vocabulary-metaboost.mdc` with the commands you
   actually added. One line each. Do not claim `abcdeployrun` works here beyond the
   line that file already has.

## Files

- `scripts/abcplan/run.sh`
- `scripts/abcresume/find-stops.mjs`
- `scripts/abctest/run.sh`
- `scripts/start-feature-worktree.sh`
- `makefiles/git/Makefile.git.mk`
- `Makefile` (one include)
- `.cursor/prompts/abcplan/**`
- `.cursor/prompts/abctest/**`
- `.cursor/skills/abcplan/SKILL.md` and the other skills you port
- `.cursor/skills/git-worktree-sibling/SKILL.md`
- `.cursor/rules/copy-pasta-recommend-model.mdc`
- `.cursor/rules/abcmemory-vocabulary-metaboost.mdc`

## Out of scope

- Implementing the refresh set via `run.sh`. The operator is running these prompts by hand.
- Installing plan-runner. The PR body tells the operator, once per machine:

```bash
npm --prefix ../agent-tools/plan-runner install
node ../agent-tools/plan-runner/run-plan-set.mjs --login
```

## Verification

Operator, in this worktree, after plan-runner is installed next door:

```bash
./scripts/abcplan/run.sh
./scripts/abctest/run.sh
```

Both should print usage and exit non-zero, which is the expected no-argument result.
Do not start a plan run.
