---
name: metaboost-abc
description: Read when running abcplan, abctestall, abctestdeferred, or abcrenovate.
---

# MetaBoost command notes

Also follow **abcmemory-vocabulary**.

- **abcplan** writes a plan set and runs it with `./scripts/abcplan/run.sh`. Do not file a
  GitHub issue. There is no repo word.
- **abcrenovate** finishes open Renovate pull requests with `./scripts/abcrenovate/run.sh`. It
  does not edit the Dependency Dashboard and does not merge.
- **abctestall** runs unit, API, and Playwright with `./scripts/abctest/run.sh`. This repo has
  no Maestro. There is no repo word.
- **abctestdeferred** works `.llm/plans/active/abctestall-deferred.md` via
  `./scripts/abctest/run.sh deferred`.
- Alpha deploys are operator-only on the host via `scripts/alpha-deploy/run-alpha-deploy.sh`
  in `org-shared`; see `org-shared/docs/ALPHA-DEPLOY.md`. Agents never run them and hand off.
  Only alpha is in use (`alpha.metaboost.cc`); this repo has no mobile app.

- `abcreleasenotes` needs the repo; `abcworktreesclean` needs the GitHub org/user;
  `abcplan`/`abctestall` need the checkout with the work. Ask if missing.
- One Cursor window: do not open another or run abcplan unless asked; `abcwtpr` only when named.
- Normal completion checks (guidance inventory, PR checks, clean worktree/push/handoff) are
  safe agent work under **completion-checks**, not `@abcrunbyagent`; archive checks stay
  read-only.
