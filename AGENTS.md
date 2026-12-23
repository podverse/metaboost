# AGENTS.md

## Git, worktree, and publish

A change is an issue, a `<type>/<slug>` branch in a sibling worktree, and a PR into `develop`
(trunk). The primary checkout is read-only for agents: read/inspect okay; never edit, stage,
commit, stash, reset, switch/checkout branches, clean, or push from it. Any write starts in a
sibling worktree from `origin/develop` without switching the primary branch. If the primary
checkout is dirty or holds the branch, leave it and ask; do not stash or clean it.
Any write, including a planning-only file under `.llm/plans/active/`, starts in a sibling
worktree from `origin/develop` on a `<type>/<slug>` branch. A plan-only change uses
`llm/<slug>`, commits the plan there, and opens a PR; never leave plan files untracked
or modified in the primary checkout. Do not plan when one shot suffices.

When work is complete and its checks pass, commit in the worktree, push the named branch, and
open the PR (return its URL); name the branch in the push. Open a PR as a draft only when it is
not safe to merge as is (for example, incomplete work, a stack on an unmerged PR, or
checks/live verification still owed), or when it includes plan changes whose plan has not been
merged yet. The agent marks its own PR ready as soon as it is safe to merge; do not leave that
to the operator and do not leave a safe PR in draft. Ask only on ambiguity, failing checks
needing a decision, or an operator-only step. Unless explicitly told to work in the current
checkout, never edit or commit there.

When a PR includes plan files under `.llm/plans/` along with completed work, the final
ready-to-merge PR must not add or change those plan files. As the final step before marking
the PR ready, move the plan files to `.llm/plans/completed/` and commit and push that
completed state, then delete the plan files from the tree in a second commit and push. They
stay in branch history but are absent from the final PR.

Never merge, publish, or push a protected branch unless the message or skill says so; the
harness asks. Protected: `develop`, `staging`, `main`, `master` where trunk. Publish tags come
from `staging`; do not run Publish (main) or publish `metaboost-signing` unless the active
skill says so.

## Operator shorthand

**next** = do what's next; a lone `r` repeats the prior recommendation. Do not ask again.

One Cursor window: do not open another or run abcplan unless the message says it. Worktrees
are required for writes and need no command; `abcwtpr` runs only when named.

`abcdeploysteps`/`abcdeployrun` need `podverse` or `metaboost`, then `alpha`, `beta`, or
`production`; `abcreleasenotes` needs the repo word; `abcworktreesclean` needs the GitHub org or
username; `abcplan`/`abctestall` need the checkout with the work. Ask when any is missing.

Operator commands: fish-safe `bash` fence (no heredoc, `VAR=value`, `[[ ]]`, arrays); agent
shell may use those. When a reply contains an operator command, name the terminal tab from
`org-shared/.vscode/terminals.json`; keep leave-running servers separate.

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

Treat every repository as public. Never commit or paste a key, token, password, real `.env`
value, decrypted secret, database dump, or personal/account data; counts and product ids are
fine. Use the secret script/card and `read -r -s`; after a pasted secret, tell the operator to
delete that history entry.

## Checks

Before other work, run `./org-shared/llm/scripts/check-submodule.sh`; stop if it fails.

Run lint, type-check, and the narrow unit test for code you touched. API integration and E2E
stay with the operator. The last abcplan prompt and every abcrenovate step still run lint,
type-check, build, and `npm run test:unit`.

End an implementation response with a fish-safe `bash` block only for checks you did not run:
API integration and web E2E. Omit checks already run. Catalog: `response-ending-make-verify`.
A plan-set prompt that is not the last omits the block.

Answer briefly. Keep operator commands and risks; say when work leaves the request and wait.
