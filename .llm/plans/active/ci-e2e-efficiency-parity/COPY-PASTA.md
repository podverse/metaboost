# MetaBoost CI and E2E efficiency parity — copy-paste prompts

Plan-only draft PR: https://github.com/podverse/metaboost/pull/219 (branch `llm/ci-e2e-efficiency-parity`).
Read plan files from that branch (or from `.llm/plans/active/ci-e2e-efficiency-parity/` in
the implementation worktree after checking it out). Run prompts in order; each starts from the
latest `origin/develop` after the previous PR merged. Do not file GitHub issues. Commit, push,
and open a PR for each prompt; do not merge. MetaBoost is the repository for all prompts.

- [ ] **01 — Lower MetaBoost Playwright CI retries from 2 to 1**

**Model:** DeepSeek V4.1 Flash 1214 · **Reasoning:** high

```text
Read plan `.llm/plans/active/ci-e2e-efficiency-parity/01-lower-playwright-ci-retries.md` from the `llm/ci-e2e-efficiency-parity` branch (draft PR). Follow MetaBoost AGENTS.md and git-worktree-sibling. Work in a new sibling worktree on `chore/lower-playwright-ci-retries` from `origin/develop`; do not edit the primary checkout. Do not file a GitHub issue. Run the plan's checks, commit, push, and open a PR into `develop`. Do not merge.
```

- [ ] **02 — Reuse app builds across Playwright runs**

**Model:** DeepSeek V4.1 Flash 1214 · **Reasoning:** high

```text
Read plan `.llm/plans/active/ci-e2e-efficiency-parity/02-reuse-app-builds-across-playwright-runs.md` from the `llm/ci-e2e-efficiency-parity` branch (draft PR). Start from `origin/develop` after the plan 01 PR has merged. Follow MetaBoost AGENTS.md and git-worktree-sibling. Work in a new sibling worktree on `chore/reuse-playwright-app-builds` from `origin/develop`; do not edit the primary checkout. Do not file a GitHub issue. Audit the runtime-config assumptions first and stop/report if a workspace needs a build-time E2E env value. Run the plan's checks, commit, push, and open a PR into `develop`. Do not merge.
```

- [ ] **03 — Split and parallelize the nightly web-api job**

**Model:** DeepSeek V4.1 Flash 1214 · **Reasoning:** high

```text
Read plan `.llm/plans/active/ci-e2e-efficiency-parity/03-split-nightly-web-api-jobs.md` from the `llm/ci-e2e-efficiency-parity` branch (draft PR). Start from `origin/develop` after plans 01 and 02 have merged. Follow MetaBoost AGENTS.md and git-worktree-sibling. Work in a new sibling worktree on `chore/split-nightly-web-api-jobs` from `origin/develop`; do not edit the primary checkout. Do not file a GitHub issue. Implement only that plan, including documentation and checks. Commit, push, and open a PR into `develop`. Do not merge. Report the operator verification dispatch steps.
```

- [ ] **04 — Concise MetaBoost CI logging and error surfacing**

**Model:** DeepSeek V4.1 Flash 1214 · **Reasoning:** high

```text
Read plan `.llm/plans/active/ci-e2e-efficiency-parity/04-concise-ci-logging-and-error-surfacing.md` from the `llm/ci-e2e-efficiency-parity` branch (draft PR). Start from `origin/develop` after plans 01–03 have merged. Follow MetaBoost AGENTS.md and git-worktree-sibling. Work in a new sibling worktree on `chore/concise-ci-logging` from `origin/develop`; do not edit the primary checkout. Do not file a GitHub issue. Implement only that plan, including helper tests and docs updates. Commit, push, and open a PR into `develop`. Do not merge. Report the operator checks.
```

- [ ] **05 — Audit MetaBoost E2E tests for consolidation and cost**

**Model:** DeepSeek V4.1 Flash 1214 · **Reasoning:** high

```text
Read plan `.llm/plans/active/ci-e2e-efficiency-parity/05-audit-and-consolidate-e2e-tests.md` from the `llm/ci-e2e-efficiency-parity` branch (draft PR). Follow MetaBoost AGENTS.md and git-worktree-sibling. Use a new sibling worktree on `chore/e2e-consolidation-audit` from `origin/develop`; do not edit the primary checkout. Do not file a GitHub issue. Produce only the audit file and proposal tables; do not edit or remove tests or open implementation issues. Stop and ask for operator approval. Include a large bold expected-savings heading in your final response.
```
