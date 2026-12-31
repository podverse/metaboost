---
name: github
description: gh CLI and GitHub issue/PR workflow for agents. Use when referencing PRs, issues, or Renovate updates.
version: 1.0.0
---

# GitHub Workflows & Issue Management

## Agent policy: `gh` is a git operation

`gh` follows the Git and publish section of the root `AGENTS.md`. Agents commit, push the
working branch, and open the pull request. Open it as a draft only when it is not safe to
merge as is (incomplete, stacked on an unmerged PR, or checks/live verification still owed),
or when it includes plan changes whose plan has not been merged yet. The agent marks its own
PR ready as soon as it is safe to merge; do not leave that to the operator and do not leave a
safe PR in draft. After pushing, opening, or updating a PR, inspect checks with `gh pr checks`
or `gh pr view --json statusCheckRollup`; fix failing agent-fixable checks or record
pending/failing check names and exact follow-up in the PR `## Handoff`/blocked line. Before
marking ready or declaring complete, follow **completion-checks** and verify a clean worktree,
pushed commits, current handoff, and open operator steps. This is normal safe agent work, not
automatic `@abcrunbyagent`; archive checks stay read-only. Read-only `gh` is fine (`gh pr view`,
`gh issue list`, `gh run list`).

Never merge, publish, or push a protected branch unless the current message or the active
skill says so. Comment and close stay with the operator.

**abcrenovate** may `gh pr comment` on the pull request it is finishing. It does not merge,
approve, close, or edit. See **abcrenovate**.

Branch types and pull request titles are the `branch-naming` skill. Hand the operator a
protected step in a fish-safe `bash` block.

## Repository information

- **Repository**: `podverse/metaboost`
- **Full URL**: https://github.com/podverse/metaboost
- **Issues**: https://github.com/podverse/metaboost/issues
- **Pull Requests**: https://github.com/podverse/metaboost/pulls

## Accessing PRs and issues

### Using GitHub CLI (when available)

```bash
gh pr view 35
gh pr list
gh issue view 42
gh issue list
```

The `gh` CLI requires network permissions. If certificate errors occur, the command may need full
permissions in sandboxed environments.

### Direct URLs

- **PR**: `https://github.com/podverse/metaboost/pull/{number}`
- **Issue**: `https://github.com/podverse/metaboost/issues/{number}`

## Common Renovate PR patterns

Renovate opens dependency PRs against `develop` and never merges them. The rules are in
`renovate.json` and the shared preset `podverse/renovate-config`. See
[RENOVATE.md](/docs/repo-management/RENOVATE.md). Renovate PRs live on `renovate/` branches.

### PR title format

```
chore(deps): update dependency {package} to v{new-version}
chore(deps): update {group name}
```

A major update, and Node, wait for approval on the Dependency Dashboard issue before a PR opens.

### Labels

See [docs/repo-management/GITHUB-LABELS.md](/docs/repo-management/GITHUB-LABELS.md).

### Finding affected files

```bash
grep -r "@types/node" --include="package.json"
```

## Workflow for dependency updates

Normal dependency work happens inside the Linux `org-sandbox` container, so `package-lock.json`
stays Linux-canonical without a macOS host install or restore step.

1. Identify affected workspaces
2. Update versions consistently inside the Linux `org-sandbox` container and commit the updated
   `package-lock.json` (use `make sandbox_deps` to re-provision container Linux deps)
3. Do not run workspace `npm install` on the macOS host or restore host `node_modules`
4. Operator runs `make sandbox_exec CMD="npm run lint"` and targeted tests in the container

## Git history for PRs

```bash
git log --all --oneline --grep="#35"
git log --all --oneline --grep="chore(deps)"
git branch -vv
```

## Related documentation

- [GITHUB-LABELS.md](/docs/repo-management/GITHUB-LABELS.md)
- [CONTRIBUTING.md](/docs/development/CONTRIBUTING.md) — when present
- [global](/.agents/skills/global/SKILL.md) — repo-wide patterns
