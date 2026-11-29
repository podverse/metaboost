# Copy-pasta

Do not run this file through plan-runner in one checkout. Prompts under one heading are
separate worktrees. Paste a prompt in that worktree's window.

Agents do not edit `.llm/plans/`. Do not tick these boxes from a worktree.

How to use: [00-WORKTREES.md](00-WORKTREES.md).

## Phase 1 — start together

- [ ] **01 — Nix flake** (`chore/refresh-nix-flake`)

```text
Read and execute .llm/plans/active/metaboost-refresh/01-nix-flake.md

You are the only agent for this worktree. Do not edit files owned by another plan in this set.
```

- [ ] **02 — Org guidance** (`chore/refresh-guidance`)

```text
Read and execute .llm/plans/active/metaboost-refresh/02-org-guidance.md

You are the only agent for this worktree. Run plan 14 after this plan, in this same window.
Do not edit files owned by another plan in this set.
```

- [ ] **14 — VS Code terminals** (`chore/refresh-guidance`, after 02)

```text
Read and execute .llm/plans/active/metaboost-refresh/14-vscode-terminals.md

Plan 02 in this window is done. Do not edit files owned by another plan in this set.
```

- [ ] **03 — CI validate** (`chore/refresh-github-workflows`)

```text
Read and execute .llm/plans/active/metaboost-refresh/03-ci-validate.md

This window also runs plans 05 and 06, in any order. Do not edit vulnerability-scanner.yml.
```

- [ ] **05 — i18n workflow** (`chore/refresh-github-workflows`)

```text
Read and execute .llm/plans/active/metaboost-refresh/05-i18n-workflow.md

This window also runs plans 03 and 06. Do not edit vulnerability-scanner.yml.
```

- [ ] **06 — Complete Feature workflow** (`chore/refresh-github-workflows`)

```text
Read and execute .llm/plans/active/metaboost-refresh/06-complete-feature-workflow.md

The default is to remove the workflow. If the operator already said to keep it and repair
the GitHub App secret, do that instead of deleting the file.
```

- [ ] **04 — Publish and release notes** (`chore/refresh-publish`)

```text
Read and execute .llm/plans/active/metaboost-refresh/04-publish-and-release-notes.md

The default is the Podverse scratchpad. If the operator already said to keep tag-derived
release notes, align the audit gate and action pins only.
```

- [ ] **07 — abcplan entrypoints** (`chore/refresh-abcplan`)

```text
Read and execute .llm/plans/active/metaboost-refresh/07-abcplan-entrypoints.md

Do not edit the root package.json. Do not port abcdeployrun, abctriagereply, or abcissue.
```

- [ ] **08 — Root scripts** (`chore/refresh-root-scripts`)

```text
Read and execute .llm/plans/active/metaboost-refresh/08-root-scripts.md

Do not change dependency ranges, overrides, or package-lock.json.
```

- [ ] **13 — Signing package version** (`chore/refresh-signing`)

```text
Read and execute .llm/plans/active/metaboost-refresh/13-signing-package-version.md

Research first. Do not publish. Do not edit package.json while chore/refresh-dependencies
exists, unless the operator has said that worktree is not being used.
```

- [ ] **09 — rate-limit-redis** (`chore/refresh-dependencies`)

```text
Read and execute .llm/plans/active/metaboost-refresh/09-rate-limit-redis.md

This worktree then runs plans 10 and 11. Do not refresh the lockfile until 11 is done.
Do not start plan 12.
```

- [ ] **10 — TypeORM 1** (`chore/refresh-dependencies`, after 09)

```text
Read and execute .llm/plans/active/metaboost-refresh/10-typeorm-1.md

Plan 09 is done in this window. Target TypeORM ^1.1.2. Do not refresh the lockfile yet.
```

- [ ] **11 — Dependency alignment** (`chore/refresh-dependencies`, after 10)

```text
Read and execute .llm/plans/active/metaboost-refresh/11-dependency-alignment.md

Plans 09 and 10 are done in this window. Do not bump typeorm or rate-limit-redis again.
After the ranges are edited, stop and tell the operator to run
./scripts/development/update-lockfile-linux.sh
Do not start plan 12.
```

## Phase 2 — after root scripts is on develop

- [ ] **12 — Audit and scanner** (`chore/refresh-dependencies`, after rebase)

```text
Read and execute .llm/plans/active/metaboost-refresh/12-audit-scanner.md

chore/refresh-root-scripts is on develop and this branch is rebased onto it.
Do not re-bump the majors from plans 09, 10, and 11.
```

## Phase 3 — after the dependency branch is on develop

- [ ] **15 — Import sort** (`chore/refresh-import-sort`)

```text
Read and execute .llm/plans/active/metaboost-refresh/15-import-sort.md

chore/refresh-dependencies is on develop, including plan 12, and this worktree was
created from that develop. Replace eslint-plugin-perfectionist with
eslint-plugin-simple-import-sort using Podverse's groups, with @metaboost/ in place of
@podverse/. Apply the fixer across the tree. Do not change runtime behavior.
```

## Phase 4 — after the merged set

The last merged branch does not archive this set by itself. After every branch the
operator wants is on `develop`, archive from the primary checkout:

```text
Move .llm/plans/active/metaboost-refresh to .llm/plans/completed/metaboost-refresh.
Update .llm/plans/active/LLM-PLANS-ACTIVE.md so it no longer lists the active set.
Do not recreate custom-css-remote-file-operator-themes. That mirror was removed.

End with the cumulative commands in 00-WORKTREES.md under "After the set is on develop".
```
