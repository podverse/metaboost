---
name: git-worktree-sibling
description: Use when creating a MetaBoost worktree or saving plans.
---

# Git worktree

The primary checkout is read-only for agents and stays on whatever branch the operator has
open. Feature work goes in a sibling directory named `metaboost_<branch_slug>`. Plans and
plan fragments also go in a sibling worktree, on an `llm/<slug>` branch, with a PR; keep it
draft only under the draft PR rule in the root `AGENTS.md`. Never in the primary checkout.

The layout and the commands are in [reference.md](reference.md).

Before declaring complete, follow **completion-checks** and verify the worktree is clean and
its commits are pushed.
