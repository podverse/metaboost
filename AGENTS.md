# AGENTS.md

## Git, worktree, and publish

A change is an issue, a `<type>/<slug>` branch in a sibling worktree, and a PR into `develop`.
The primary checkout is read-only: never edit, stage, commit, stash, reset, switch branches,
clean, or push from it. Every write uses a sibling worktree from `origin/develop` on a
`<type>/<slug>` branch; plan-only work uses `llm/<slug>` and a draft PR until complete. Keep
primary clean; do not plan when one shot suffices.

When done, commit, push, and open the PR (URL to operator). Draft only when unsafe to merge
(incomplete, stacked, checks/live verification owed), or includes unmerged plans. Mark ready
once safe. Ask only on ambiguity, failing check, or operator step. Never edit or commit in
primary checkout unless told to.

Commits must keep the operator's configured Git identity. Never override it (`-c user.name`/
`user.email`, `--author`, `GIT_AUTHOR_*`, `GIT_COMMITTER_*`) or use an agent/tool name or
placeholder email. Stop if identity is missing.

Before a PR with completed plans is ready, move them to `.llm/plans/completed/`, commit and
push, then delete them in a second commit and push; they stay in history. See
**plan-completion**.

Never merge, publish, or push a protected branch unless the message or skill says so; the
harness asks. Protected: `develop`, `staging`, `main`, `master` where trunk. Publish tags come
from `staging`; do not run Publish (main) or publish `metaboost-signing` unless the active
skill says so.

## Operator shorthand

**next** = do what's next; `r` repeats the recommendation. Do not ask again.

One Cursor window: do not open another or run abcplan unless asked. Worktrees are required for
writes; `abcwtpr` runs only when named.

`abcdeploysteps`/`abcdeployrun` need `podverse`/`metaboost` and `alpha`/`beta`/`production`;
`abcreleasenotes` needs the repo; `abcworktreesclean` the GitHub org/user;
`abcplan`/`abctestall` the checkout with the work. Ask if any is missing.

Operator commands: fish-safe `bash` fence (no heredoc, `VAR=value`, `[[ ]]`, arrays); agent
shell may use those. Name tabs from `org-shared/.vscode/terminals.json`; keep servers separate.

## Commands

Run from repo root; do not `cd` into a workspace or pass `-w` to a root-only script. Web and
management-web E2E use `make`; one spec: `make e2e_test_web_report_spec SPEC=e2e/home.spec.ts`.
Catalog: `commands-from-metaboost-root`.

Node.js 26, TypeScript strict, npm workspaces. Lower tiers cannot depend on higher; read
`architecture-tier-dependencies` before an import crosses a tier.

## Nix

Tools come from the Nix flake; no global Node. From repo root:
`eval "$(direnv export zsh)" && node --version`. If `node` is still missing, prefix with
`./scripts/nix/with-env`; allow Nix cache writes. Commands for the operator stay plain.

## Secrets

Treat every repository as public. Never commit or paste a key, token, password, `.env` value,
decrypted secret, database dump, or personal/account data; counts and product ids are fine.
Use the secret script/card and `read -r -s`; after a pasted secret, tell the operator to delete
that history entry.

## Checks

Before other work, run `./org-shared/llm/scripts/check-submodule.sh`; stop if it fails.

Run lint, type-check, and the narrow unit test for code you touched. API integration and E2E
stay with the operator. The last abcplan prompt and every abcrenovate step still run lint,
type-check, build, and `npm run test:unit`.

End an implementation response with a fish-safe `bash` block only for checks you did not run:
API integration and web E2E. Omit checks already run. Catalog: `response-ending-make-verify`.
A plan-set prompt that is not the last omits the block.

Answer briefly. Keep operator commands and risks; say when work leaves the request and wait.

After an approved shell prompt, offer safe allowlist entries at task end (alpha/non-critical,
never beta/prod); explain how, rate confidence, ask; never add unasked.
