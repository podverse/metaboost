# AGENTS.md

## Git, worktree, and publish

A change is an issue, a `<type>/<slug>` branch in a sibling worktree from `origin/develop`, and
a PR into `develop`. Primary checkout is read-only: never edit, stage, commit, stash, reset,
switch, clean, or push there; writes use sibling worktrees. Plans use `llm/<slug>` and a draft
PR; skip planning when one shot suffices. See **git-worktree-sibling** and **branch-naming**.

Done: commit, push, open PR; draft only if unsafe to merge or has unmerged plans, mark ready
when safe. Ask only on ambiguity, blockers, or operator steps. Never override Git identity
(`user.*`, `--author`, `GIT_*`); stop if missing. Completed plans: move to
`.llm/plans/completed/`, commit/push, then delete in a second commit/push
(**plan-completion**).

Never merge/publish/push protected branches (`develop`, `staging`, `main`, `master`)
unless told; tags from `staging`. Do not run Publish or publish `metaboost-signing` unless
told. See **org-packages-release**, **standalone-package-release**.

## Operator shorthand

**next** = do what's next; do not ask. One Cursor window: no extra abcplan unless asked;
`abcwtpr` only when named. See **metaboost-abc**. Operator commands
are fish-safe `bash` fences (no heredoc, `VAR=value`, `[[ ]]`, arrays); agent shell may use those.
Name tabs from `org-shared/.vscode/terminals.json`; keep servers separate.

## Commands

Run from repo root; no `cd` into a workspace or `-w` on root-only scripts. Catalog:
`commands-from-metaboost-root`. E2E uses `make`. Node 26, strict TS, npm workspaces; read
`architecture-tier-dependencies` before cross-tier imports.

## Secrets

Treat repos as public: never commit/paste keys, tokens, passwords, `.env` values, secrets,
dumps, or personal data. Use the secret script/card and `read -r -s`; delete history after a
pasted secret.

## Checks

Before work, run `./org-shared/llm/scripts/check-submodule.sh`; stop if it fails. Run
lint, type-check, and the narrow unit test for touched code; API integration and E2E stay with
the operator. End with a fish-safe `bash` block only for unrun checks; see
`response-ending-make-verify`.

## Completion checks

Follow **completion-checks** at completion points: after always-on guidance edits, each PR
push/open/update before reporting complete or handing off, and before marking ready. Check
repo/PR health yourself and fix agent-fixable failures while context is loaded; normal safe
work, not automatic `@abcrunbyagent`; archive checks stay read-only. Run
`node org-shared/agent-tools/guidance-inventory/check.mjs --name metaboost` after any
AGENTS.md, skill, rule, opencode instruction, or always-on guidance edit; fix failures
within 4096 bytes. After each push/update, inspect `gh pr checks` or
`gh pr view --json statusCheckRollup`; fix agent-fixable failures or record failing/pending
check names and exact follow-up in PR `## Handoff`/blocked line if blocked. Before declaring
complete, verify clean worktree, pushed commits, current handoff, and open
questions/operator steps; never report done while a fixable required check is failing or
guidance checks are unrun.

Answer briefly; keep risks. After shell approval, offer safe allowlist entries
(alpha/non-critical, never beta/prod), never unasked.
