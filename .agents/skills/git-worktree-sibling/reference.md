# Git worktree — sibling directories

## When to use

- Starting or continuing any change in a sibling worktree while the primary checkout stays on
  whatever branch the operator has open.
- Keeping writes, commits, and branch changes out of the primary checkout.
- Telling the agent **which folder** to edit for a given branch.

## Layout

| Role                                    | Path                                                    |
| --------------------------------------- | ------------------------------------------------------- |
| Primary checkout (read-only for agents) | the `metaboost` directory                               |
| Parent of all worktrees                 | the directory that holds the checkouts                  |
| Feature worktree                        | `metaboost_<branch_slug>`, next to the primary checkout |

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
make local_env_worktree_setup
```

Provision the worktree's container-owned Linux `node_modules` with `make sandbox_deps` (or
`../org-shared/sandbox/bin/org-sandbox deps --repo metaboost --worktree .`). Do not run workspace
`npm install` on the macOS host or restore host `node_modules`.

Interactive alternative from the primary checkout: `make start_feature_worktree`
(`scripts/start-feature-worktree.sh`). It asks for the type and slug, creates
`metaboost_<branch_slug>`, runs `git submodule update --init --recursive`,
`make local_env_worktree_setup` (which runs `local_env_link`, slot-aware `local_env_setup`,
and ensures this slot's dev databases exist in `metaboost_local_postgres`), and
`org-sandbox deps` to provision container-owned Linux dependencies. The two-block paste in
§ Plan sets in a worktree is the non-interactive path.

## Plan sets in a worktree

Every plan set runs in its own worktree on its own branch, one set per worktree and one PR per
set. A plan-only change uses an `llm/<slug>` branch and opens a draft PR that stays draft until
work is complete; never create or edit plan files in the primary checkout. Keep a PR draft
only under the draft PR rule in the root `AGENTS.md`. When a PR includes plan files with
completed work, follow
**plan-completion** § Plan Files in a PR: move plans to `completed/`, commit and push, then
delete them from the tree in a second commit and push before marking the PR ready; they stay
in branch history but not in the final PR. **abctestall** and **abctestdeferred**
also run in a sibling worktree and leave their fixes unstaged there. The worktree is opened in
its own Cursor window, so the chat that answers a stopped run (**abcresume**), and any fix
made by hand, works in that worktree.

The plan-runner run itself does not depend on the window: `run.sh` changes to its own checkout,
and every agent starts there.

### How an agent gives the commands

Lead the commands with a bold **Fresh worktree required** line that names the set and says why.
Then give two blocks, in this order.

**Block 1 — Root tab of the current window.** Create the worktree, allow its `.envrc`, and open
it in a new window. A plan-only set uses an `llm/<slug>` branch. Plan files are written in that
worktree, never in the primary checkout. If a plan folder exists in the primary checkout from
an earlier mistake, move only that folder into the worktree; nothing else crosses over. For
implementation use a `feature/` or `fix/` branch instead.

```bash
git fetch origin develop
git worktree add -b llm/<slug> ../metaboost_llm_<slug_underscored> origin/develop
direnv allow ../metaboost_llm_<slug_underscored>
cursor --new-window ../metaboost_llm_<slug_underscored>
```

For implementation, replace the branch with `feature/<slug>` or `fix/<slug>` and use the
matching `metaboost_feature_<slug>` or `metaboost_fix_<slug>` directory.

Leave out the `mkdir` and `mv` lines when the set is already committed on the base.

**Block 2 — Root tab of the worktree's window.** A new worktree does not populate
`org-shared`. Start with the submodule checkout and host-side env setup. A set that edits product
code also installs dependencies inside the worktree's Linux `org-sandbox` container. A
guidance-only set can stop after the submodule line.

```bash
git submodule update --init --recursive
make local_env_worktree_setup
make sandbox_deps
./scripts/abcplan/run.sh plan <slug>
```

Use `run <slug>` instead of `plan <slug>` when the set is already planned. A plain plan set uses
`node ../org-shared/agent-tools/plan-runner/run-plan-set.mjs <slug>`. `make sandbox_deps`
provisions container-owned Linux `node_modules` inside the worktree container and builds packages
there; do not run workspace `npm install` on the macOS host or restore host `node_modules`.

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
- **Parallel slot isolation (`org-shared/worktree-env`):** Primary checkout is Slot `0` (legacy
  default ports/DBs); linked worktrees receive sticky Slots `1..4` via
  `scripts/local-env/resolve-slot-env.sh`. Each slot gets non-overlapping dev/Vitest/E2E host
  ports, isolated databases (`metaboost_app[_sN]`, `metaboost_management[_sN]`,
  `metaboost_app_test[_sN]`, `metaboost_management_test[_sN]`) inside the single shared
  `metaboost_local_postgres` (`:5532`), and isolated Valkey logical DB indices (`KEYVALDB_DB=slot*2`,
  `TEST_KEYVALDB_DB=slot*2+1`) inside the single shared `metaboost_local_valkey` (`:6479`,
  `--databases 32`). E2E Mailpit runs on `1026`/`8026` so it never collides with Podverse's
  `1025`/`8025`.
- Unit tests, lint, API integration tests, and Playwright E2E can run in parallel across worktrees.
  Playwright Make targets automatically acquire the machine-wide E2E semaphore
  (`WORKTREE_MAX_CONCURRENT_E2E=2`) via `worktree-slot exec-e2e`.
- Before removing a linked worktree, `scripts/local-env/cleanup-slot.sh` drops only that slot's
  databases and flushes only that slot's Valkey DBs (never touching Slot `0`).
- This repo has no mobile app, so there is no device or Maestro lane to share.

## Primary checkout has uncommitted work

The primary checkout belongs to the operator. If it is dirty or has a branch checked out, do
not stash, switch, restore, reset, clean, or commit there. Leave it as it is and ask the
operator. Start new work in a fresh sibling worktree from `origin/develop`.

## Daily workflow

- **Edit code and docs** only in a sibling worktree (`metaboost_*`), never in `metaboost` even
  when it is on `develop`.
- **Commands** run in that worktree's Linux `org-sandbox` container (`make sandbox_exec CMD="npm run lint"`, `make sandbox_dev_up`, etc.). Do not install or restore host workspace `node_modules`.
- **First-time env in a worktree:** on the host, `make local_env_worktree_setup` (runs `local_env_link`, slot-aware `local_env_setup`, and creates/migrates this slot's dev DBs in `metaboost_local_postgres` if running); `make sandbox_deps` provisions container-owned Linux dependencies; `make sandbox_dev_up` starts the dev stack and `make sandbox_dev_ports` prints host-browser URLs.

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
4. Plans for deferred work, plan-only work, and plan fragments live under `.llm/plans/active/` in the **worktree** that owns the branch, never in the primary checkout. A plan-only branch uses `llm/<slug>` and opens a draft PR that stays draft until work is complete.
5. Never create, edit, stage, or commit any file, including a plan file, in the primary checkout. If a request is only to save a plan or plan fragment, use a sibling worktree named for the branch and open a PR; keep it draft only under the root draft PR rule.

## Related

- **abcplan** and **abcresume** — plan sets and stopped runs, both from the worktree's window
- `make start_feature_worktree` — interactive sibling worktree from the primary checkout
- [DOCS-DEVELOPMENT-LLM.md](/docs/development/llm/DOCS-DEVELOPMENT-LLM.md)
- **nix-terminal-wrapper** rule — `./scripts/nix/with-env` from worktree root
