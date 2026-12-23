---
name: git-worktree-sibling
description: Use when creating a MetaBoost worktree. It is a sibling directory named metaboost_<branch_slug>.
---

# Git worktree

The primary checkout is read-only for agents and stays on whatever branch the operator has
open. Feature work goes in a sibling directory named `metaboost_<branch_slug>`.

The layout and the commands are in [reference.md](reference.md).
