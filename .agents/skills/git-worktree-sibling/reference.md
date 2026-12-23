# Git worktree — sibling directories

## When to use

- Starting or continuing any change in a sibling worktree while the primary checkout stays on
  whatever branch the operator has open.
- Keeping writes, commits, and branch changes out of the primary checkout.
- Telling the agent **which folder** to edit for a given branch.

## Layout

| Role                                 | Path                                                    |
| ------------------------------------ | ------------------------------------------------------- |
| Primary checkout (read-only for agents) | the `metaboost` directory                            |
| Parent of all worktrees              | the directory that holds the checkouts                  |
| Feature worktree                     | `metaboost_<branch_slug>`, next to the primary checkout |

Worktrees are **siblings** of `metaboost`, not subdirectories inside it.

## Directory naming (canonical)

```text
metaboost_<branch_slug>
```

Derive `<branch_slug>` from the git branch name:

1. Replace every `/` with `_`
2. Replace every `-` with `_`

Examples:

| Branch                       | Worktree directory                     |
| ---------------------------- | -------------------------------------- |
| `feature/billing-membership` | `metaboost_feature_billing_membership` |
| `chore/typeorm-v1`           | `metaboost_chore_typeorm_v1`           |
| `llm/cursor-hooks`           | `metaboost_llm_cursor_hooks`           |

## Create a worktree

Run from the primary checkout. Do not run `git checkout` or `git switch` there. Creating the
worktree does not change the primary checkout's branch. The new branch must **not** already be
checked out in any worktree.

```bash
git fetch origin develop
git worktree add -b feature/my-feature ../metaboost_feature_my_feature origin/develop
```

A new worktree does not populate the org-shared submodule. The symlinks under `.cursor/` are
already committed. From the new worktree root, before agent work in that window:

```bash
git submodule update --init --recursive
```

`org-shared/llm/MARKER` should be readable after that. Run the same command again after a later
pull in that worktree changes the recorded commit.
`./org-shared/llm/link-into-consumer.sh` is for a shared file that was added or removed.

Create a new branch at the same time:

```bash
git fetch origin develop
git worktree add -b feature/my-feature ../metaboost_feature_my_feature origin/develop
cd ../metaboost_feature_my_feature
git submodule update --init --recursive
make local_env_setup
./scripts/nix/with-env npm install
```

Interactive alternative from the primary checkout: `make start_feature_worktree`
(`scripts/start-feature-worktree.sh`). It asks for the type and slug, creates
`metaboost_<branch_slug>`, runs `git submodule update --init --recursive`, `make local_env_link`,
`make local_env_setup`, and `./scripts/nix/with-env npm install`. The two-block paste in § Plan
sets in a worktree is the non-interactive path. There is no `make local_env_worktree_setup`.

## Plan sets in a worktree

Every plan set runs in its own worktree on its own branch, one set per worktree and one PR per
set. **abctestall** and **abctestdeferred** also run in a sibling worktree and leave their
fixes unstaged there. The worktree is opened in its own Cursor window, so the chat that
answers a stopped run (**abcresume**), and any fix made by hand, works in that worktree.

The plan-runner run itself does not depend on the window: `run.sh` changes to its own checkout,
and every agent starts there.

### How an agent gives the commands

Lead the commands with a bold **Fresh worktree required** line that names the set and says why.
Then give two blocks, in this order.

**Block 1 — Root tab of the current window.** Create the worktree, allow its `.envrc`, and open
it in a new window. When the set is not committed on the base (a `00-REQUEST.md` or plan set this
chat just wrote), move that one folder into the worktree. Nothing else crosses over.

```bash
git fetch origin develop
git worktree add -b feature/<slug> ../metaboost_feature_<slug_underscored> origin/develop
mkdir -p ../metaboost_feature_<slug_underscored>/.llm/plans/active
mv .llm/plans/active/<slug> ../metaboost_feature_<slug_underscored>/.llm/plans/active/
direnv allow ../metaboost_feature_<slug_underscored>
cursor --new-window ../metaboost_feature_<slug_underscored>
```

Leave out the `mkdir` and `mv` lines when the set is already committed on the base.

**Block 2 — Root tab of the worktree's window.** A new worktree does not populate
`org-shared`. Start with the submodule checkout. A set that edits product code also sets up
env and installs dependencies. A guidance-only set can stop after the submodule line.

```bash
git submodule update --init --recursive
make local_env_link
make local_env_setup
./scripts/nix/with-env npm run deps:init
./scripts/abcplan/run.sh plan <slug>
```

Use `run <slug>` instead of `plan <slug>` when the set is already planned. A plain plan set uses
`node ../org-shared/agent-tools/plan-runner/run-plan-set.mjs <slug>`. `npm run deps:init` reinstalls
workspace dependencies and builds packages.

`org-shared/llm/MARKER` should be readable after the submodule command. Run that command again
after a later pull in that worktree changes the recorded commit.
`./org-shared/llm/link-into-consumer.sh` is for a shared file that was added or removed. Repo-local
skills that replaced a shared symlink stay in place; the linker reports them as conflicts.

### Base and scope

- The base is `origin/develop` unless the work needs committed but unmerged commits; then name
  that branch or commit. Work that needs uncommitted changes from another checkout waits until
  they are committed, and the reply says so.
- When a request splits into sets that could ship separately and share no files, recommend one
  worktree per set and give all of block 1 before any block 2.

## Across parallel worktrees

- Every set that adds a linear migration sees the same last number. The set that merges second
  rebases and renumbers its migration. Do not hand-merge generated baseline artifacts.
- Unit tests and lint run in any worktree at any time. API integration and Playwright share
  fixed ports, containers, and test databases, so they run in one worktree at a time.
- This repo has no mobile app, so there is no device or Maestro lane to share.

## Primary checkout has uncommitted work

The primary checkout belongs to the operator. If it is dirty or has a branch checked out, do
not stash, switch, restore, reset, clean, or commit there. Leave it as it is and ask the
operator. Start new work in a fresh sibling worktree from `origin/develop`.

## Daily workflow

- **Edit code and docs** only in a sibling worktree (`metaboost_*`), never in `metaboost` even
  when it is on `develop`.
- **Commands** run from that worktree's root: `./scripts/nix/with-env npm run lint`, `make e2e_test_web_report_spec`, etc.
- **First-time env in a worktree:** `make local_env_setup` (and `make local_env_link` if using home overrides).

List worktrees:

```bash
git worktree list
```

## Remove a worktree

When the operator asks to remove worktrees, the commands run from the primary checkout. Its
branch can stay as the operator left it; do not switch it. A checkout cannot remove itself.

Give `../org-shared/llm/scripts/remove-worktree.sh`. That is the org-shared repo beside this
checkout. `git worktree remove` stops when the worktree has a submodule checked out. The
script removes that kind of worktree and leaves the primary checkout's submodules in place.
It stops when the worktree has uncommitted or untracked files, or a submodule commit that is
only in that worktree, and it prints those paths. Say what `--force` would discard before
adding it. `--delete-branch` runs `git branch -d` and leaves a branch that is not in the
current tip.

```bash
../org-shared/llm/scripts/remove-worktree.sh --delete-branch ../metaboost_feature_my_feature
```

Several worktrees are extra path arguments on that same command. Do not paste
`git worktree remove` or `git worktree prune`. The always-on rule is
**worktree-remove-script**.

## Agent rules

1. Before editing files, confirm **which worktree** matches the user's branch (`git worktree list` or ask). Create one from `origin/develop` if none exists.
2. Never implement, edit, stage, commit, or switch branches in the primary checkout, including while it is on `develop`. The operator may explicitly tell you to work in the current checkout; otherwise use a sibling worktree.
3. When the user names a branch, resolve the directory as `metaboost_<branch_slug>` under `repos/pv/`.
4. Plans for deferred work live under `.llm/plans/active/` in the **worktree** that owns the feature branch.

## Related

- **abcplan** and **abcresume** — plan sets and stopped runs, both from the worktree's window
- `make start_feature_worktree` — interactive sibling worktree from the primary checkout
- [DOCS-DEVELOPMENT-LLM.md](/docs/development/llm/DOCS-DEVELOPMENT-LLM.md)
- **nix-terminal-wrapper** rule — `./scripts/nix/with-env` from worktree root
