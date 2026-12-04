# Worktrees

Eight worktrees can run at the same time. The dependency worktree is one lane, not four.
Plan 12 inside that lane waits until `chore/refresh-root-scripts` is on `develop`.
A ninth window, `chore/refresh-import-sort`, opens only after that dependency branch is
on `develop`. It is plan 15.

MetaBoost has no `.vscode/terminals.json` yet (plan 14 adds a Root tab). Run the blocks
below from a terminal whose cwd is the checkout the block names.

Phase 1 can run unattended from this checkout. The runner is `../agent-tools/plan-runner`.
There is no `../plan-runner` directory.

```bash
node ../agent-tools/plan-runner/run-plan-set.mjs metaboost-refresh --worktrees
```

That command creates the eight phase-1 worktrees, runs prompts that share a branch in order,
and runs different branches at the same time. It stops before phase 2. The blocks below are
the same lanes when you want a window per branch instead.

Fish paste. Each fence is valid fish. Do not insert a bash heredoc.

## Before any worktree

The primary checkout is on `develop` and has uncommitted branch-naming edits:

- `.cursor/skills/llm-cursor-source/SKILL.md`
- `.llm/context/conventions.md`
- `README.md`
- `docs/GITFLOW.md`
- `docs/development/llm/DOCS-DEVELOPMENT-LLM.md`

Commit those, then commit this plan set, from the primary checkout. Worktrees created
before that commit will not contain the plans or the branch-naming text.

```bash
git add .cursor/skills/llm-cursor-source/SKILL.md .llm/context/conventions.md README.md docs/GITFLOW.md docs/development/llm/DOCS-DEVELOPMENT-LLM.md
git commit -m 'Document branch names as a type and a slug.'
git add .llm/plans/active/LLM-PLANS-ACTIVE.md .llm/plans/active/metaboost-refresh
git commit -m 'Add the MetaBoost refresh plan set.'
```

## Baseline while the worktrees run

Run this on the primary checkout after the commits above. It is the check that the tree
still builds and its tests still match their objectives before dependency merges. Do not
run it in a second checkout at the same time as API or Playwright tests. Unit tests and
lint may run in any worktree.

```bash
make local_env_prepare
make local_env_link
make local_env_setup
npm ci
npm run build:packages
npm run lint
npm run build:apps
make test_deps
npm run test:unit
npm run test:e2e:api
```

Playwright after the API run is green:

```bash
make e2e_test_report
```

If this fails, fix the failure on `develop` or `chore/refresh-baseline` before rebasing
`chore/refresh-dependencies`. Tell the dependency window what landed.

## Block 1 — primary checkout

Creates every worktree, allows direnv, and opens a window. Safe to run together.

```bash
git worktree add -b chore/refresh-nix-flake ../metaboost_chore_refresh_nix_flake develop && direnv allow ../metaboost_chore_refresh_nix_flake && cursor --new-window ../metaboost_chore_refresh_nix_flake
git worktree add -b chore/refresh-guidance ../metaboost_chore_refresh_guidance develop && direnv allow ../metaboost_chore_refresh_guidance && cursor --new-window ../metaboost_chore_refresh_guidance
git worktree add -b chore/refresh-github-workflows ../metaboost_chore_refresh_github_workflows develop && direnv allow ../metaboost_chore_refresh_github_workflows && cursor --new-window ../metaboost_chore_refresh_github_workflows
git worktree add -b chore/refresh-publish ../metaboost_chore_refresh_publish develop && direnv allow ../metaboost_chore_refresh_publish && cursor --new-window ../metaboost_chore_refresh_publish
git worktree add -b chore/refresh-abcplan ../metaboost_chore_refresh_abcplan develop && direnv allow ../metaboost_chore_refresh_abcplan && cursor --new-window ../metaboost_chore_refresh_abcplan
git worktree add -b chore/refresh-root-scripts ../metaboost_chore_refresh_root_scripts develop && direnv allow ../metaboost_chore_refresh_root_scripts && cursor --new-window ../metaboost_chore_refresh_root_scripts
git worktree add -b chore/refresh-signing ../metaboost_chore_refresh_signing develop && direnv allow ../metaboost_chore_refresh_signing && cursor --new-window ../metaboost_chore_refresh_signing
git worktree add -b chore/refresh-dependencies ../metaboost_chore_refresh_dependencies develop && direnv allow ../metaboost_chore_refresh_dependencies && cursor --new-window ../metaboost_chore_refresh_dependencies
```

A new worktree does not populate `llm-guidance`. The window's first command does.

## Block 2 — each new window

cwd is that worktree. Paste only that window's block.

Every window:

```bash
git submodule update --init --recursive
```

Then the prompt for that window from [COPY-PASTA.md](COPY-PASTA.md).

These two windows also install dependencies before the agent edits:

Root scripts window:

```bash
git submodule update --init --recursive
make local_env_setup
npm ci
```

Dependency window:

```bash
git submodule update --init --recursive
make local_env_setup
npm ci
```

Guidance, workflows, publish, abcplan, flake, and signing do not need `npm ci` to edit
their files.

## What may run together

| Window | Plans | Collides badly with |
| --- | --- | --- |
| Nix flake | 01 | nothing else in this set |
| Guidance | 02 then 14 | a second edit of `.cursorrules` or `AGENTS.md` |
| GitHub workflows | 03, 05, 06 | a second edit of those three YAML files |
| Publish | 04 | a second edit of `release-notes-suggest.mdc` or `scripts/publish/` |
| abcplan | 07 | a second edit of the root `Makefile` include list |
| Root scripts | 08 | plan 12 until this branch is merged |
| Signing | 13 | the dependency window, if this window edits `packages/metaboost-signing/package.json` |
| Dependencies | 09, 10, 11, then pause | any other lockfile edit. Plan 12 after rebase. Plan 15 after this branch merges |

Splitting the three workflow plans into three windows is optional and safe. Keeping them
together is the recommendation.

## Dependency window, internal order

1. Plan 09, then 10, then 11. Version ranges only. Do not refresh the lockfile between them.
2. Operator, in that window, once:

```bash
./scripts/development/update-lockfile-linux.sh
```

3. Stop. Wait until `chore/refresh-root-scripts` is on `develop`.
4. Rebase this branch onto `develop`.
5. Plan 12. If it changes root `overrides`, run `update-lockfile-linux.sh` again.

Do not merge Dependabot PR 45 or 46. After the dependency branch is on `develop`, close
them from the primary checkout:

```bash
gh pr close 45 --repo podverse/metaboost --comment 'Superseded by the rate-limit-redis 5 bump on develop.'
gh pr close 46 --repo podverse/metaboost --comment 'Superseded by the TypeORM 1.1 bump on develop. TypeORM 1.0 removes string relations and select that 1.0.0 alone would not convert.'
```

## Merge order

Any phase-1 branch except the dependency branch may merge when its review is done.
Merge `chore/refresh-root-scripts` before rebasing the dependency branch for plan 12.
Merge the dependency branch after plan 12. Then create the import-sort worktree from
that `develop`. Do not create it in block 1. A window opened early would format files
plan 10 is also editing.

```bash
git worktree add -b chore/refresh-import-sort ../metaboost_chore_refresh_import_sort develop && direnv allow ../metaboost_chore_refresh_import_sort && cursor --new-window ../metaboost_chore_refresh_import_sort
```

In that window:

```bash
git submodule update --init --recursive
make local_env_setup
npm ci
```

Paste the plan 15 prompt from [COPY-PASTA.md](COPY-PASTA.md). This window owns
`eslint.config.mjs`, the import-sort devDependency, the lockfile, and the formatter
diff. Nothing else in the set should still be editing TypeScript or the root manifest.

Rebase open worktrees after each merge that touches a file they also have. Expect small
overlaps in `AGENTS.md` only if an agent ignored file ownership. They should not.

## After the set is on develop

One checkout:

```bash
npm ci
npm run build:packages
npm run lint
npm run build:apps
make test_deps
npm run test:unit
npm run test:e2e:api
make e2e_test_report
```

Push to `develop` for Argo CD only when a merged branch changed `infra/k8s/`. This set
should not.

## Remove a worktree after its branch is merged

From the primary checkout on `develop`:

```bash
../llm-guidance/scripts/remove-worktree.sh --delete-branch ../metaboost_chore_refresh_nix_flake
```

Repeat for each sibling directory by adding its path to that same command. The script
removes a worktree that has a submodule checked out. It stops when that worktree has
uncommitted files, and it prints those paths.
