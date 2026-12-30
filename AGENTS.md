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
`abcwtpr` only when named. See **metaboost-abc**. Operator commands are fish-safe `bash`
fences (no heredoc, `VAR=value`, `[[ ]]`, arrays); agent shell may use those. Name tabs from
`org-shared/.vscode/terminals.json`; keep servers separate.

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
lint, type-check, and the narrow unit test for touched code. Run narrow API integration and
web/management-web E2E make targets yourself inside `org-sandbox` using the image-installed
Playwright Chromium whenever the container stack supports it; do not defer to the operator
by default. Hand off only genuinely operator-only steps (host hardware/devices or
BrowserStack/cloud, secrets, or an environment gap outside the agent's control) and report
the exact missing capability. A missing sandbox/test-stack capability is a setup gap to fix
or report, not an automatic handoff. End with a fish-safe `bash` block only for genuinely
operator-only or unsupported checks; see `response-ending-make-verify`.

## Completion checks

Follow **completion-checks** at completion points: after always-on guidance edits, PR
push/open/update, and before marking ready. Run
`node org-shared/agent-tools/guidance-inventory/check.mjs --name metaboost` after guidance
edits (fix under 4096 bytes); inspect `gh pr checks` after pushes; fix agent-fixable failures
or record blocked checks in PR Handoff/blocked line. Verify clean worktree, pushed commits,
current handoff, and open questions/operator steps before reporting done.

Answer briefly; keep risks. After shell approval, offer safe allowlist entries
(alpha/non-critical, never beta/prod), never unasked.
