# Execution order

Read [00-WORKTREES.md](00-WORKTREES.md) for commands. Read [00-SUMMARY.md](00-SUMMARY.md) for
decisions. Phases below are about merge order. Worktrees in one phase may run at the same time.

Agents do not edit `.llm/plans/`. Several worktrees would otherwise rewrite `COPY-PASTA.md`.
The operator marks a prompt done in the primary checkout after that work merges.

## Phase 0 — baseline on the primary checkout

Run the bring-up commands in [00-WORKTREES.md](00-WORKTREES.md) on current `develop` (after
the doc commit). Non-dependency worktrees may proceed during that run. Do not merge
`chore/refresh-dependencies` until the baseline has been attempted.

If the baseline fails, fix that on `develop` or on `chore/refresh-baseline` before rebasing
the dependency branch. A baseline fix that only makes the current tree run is in scope.
Alignment refactors are not.

## Phase 1 — simultaneous worktrees

Start together. File ownership is in each plan. Do not add files another plan owns.

| Order inside the worktree | Plans | Branch |
| --- | --- | --- |
| 01 | [01-nix-flake.md](01-nix-flake.md) | `chore/refresh-nix-flake` |
| 02, then 14 | [02](02-org-guidance.md), [14](14-vscode-terminals.md) | `chore/refresh-guidance` |
| 03, 05, 06 in any order | [03](03-ci-validate.md), [05](05-i18n-workflow.md), [06](06-complete-feature-workflow.md) | `chore/refresh-github-workflows` |
| 04 | [04-publish-and-release-notes.md](04-publish-and-release-notes.md) | `chore/refresh-publish` |
| 07 | [07-abcplan-entrypoints.md](07-abcplan-entrypoints.md) | `chore/refresh-abcplan` |
| 08 | [08-root-scripts.md](08-root-scripts.md) | `chore/refresh-root-scripts` |
| 13, research first | [13-signing-package-version.md](13-signing-package-version.md) | `chore/refresh-signing` |
| 09, then 10, then 11 | [09](09-rate-limit-redis.md), [10](10-typeorm-1.md), [11](11-dependency-alignment.md) | `chore/refresh-dependencies` |

Plans 03, 05, and 06 edit different workflow files. One worktree keeps action-pin style
consistent. Splitting them into three worktrees is safe. Do not also edit
`vulnerability-scanner.yml` there. Plan 12 owns that file.

The dependency worktree must not start plan 12 in this phase.

## Phase 2 — after plan 08 is on develop

Rebase `chore/refresh-dependencies` onto `develop`. Then run
[12-audit-scanner.md](12-audit-scanner.md) in that same worktree.

If plan 13 found that the only difference from published `metaboost-signing@0.2.1` is the
version field, land that version bump after the dependency branch has merged, on a fresh
branch. Do not edit `packages/metaboost-signing/package.json` while the dependency worktree
is open.

## Phase 3 — import sort, after the dependency branch is on develop

Create `chore/refresh-import-sort` from that `develop`. Run
[15-import-sort.md](15-import-sort.md) there. Do not start it beside plans 09–12.

Root scripts (plan 08) and the audit overrides (plan 12) must already be on `develop`.
Plan 15 edits root `package.json` devDependencies and `package-lock.json`.

## Phase 4 — operator verification

After phase 3 has merged, one checkout runs the cumulative commands in
[00-WORKTREES.md](00-WORKTREES.md). API integration and Playwright share ports and
containers. One checkout at a time.

## Do not run in parallel with the dependency worktree

- A second dependency bump, including merging PR 45 or PR 46 as they stand.
- Plan 15. It is in this set, and it waits until phase 3.
- A k8s Prettier width reflow. That one is not planned.
- Any other edit to `package-lock.json`.

Mechanical overlap that is acceptable: plan 08 and earlier dependency commits touch
different keys of the root `package.json` only if someone merges carelessly. Avoid that.
Plan 12 is the only dependency step that edits the root manifest, and it runs after the
rebase.
