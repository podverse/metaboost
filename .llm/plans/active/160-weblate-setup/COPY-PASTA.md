# Copy-Pasta: MetaBoost Hosted Weblate Setup (#160) — deferred

**Do not run this set until** `160-i18n-process-parity` is on `develop`. Operator walkthrough: [OPERATOR-WALKTHROUGH.md](OPERATOR-WALKTHROUGH.md).

Run this set from the **Metaboost Root** tab. Always pass `--worktrees`. The runner pauses before every heading after the first.

Run:

```bash
node ../org-shared/agent-tools/plan-runner/run-plan-set.mjs 160-weblate-setup --worktrees
```

After each paused group:

1. If a branch was pushed and no pull request exists, open it into `develop`. The runner allows commit and push; it does not allow `gh pr create`.
2. Review and merge the pull request(s) into `develop`. Do not merge from the agent.
3. Pull `develop` in the launch checkout.
4. Start the same runner command again, unless the next heading is operator-only.

## Group 1 — PR 1: Weblate scripts

- [ ] **PR 1: Add Weblate configure and seed scripts**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate-scripts
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-weblate-setup .llm/plans/completed/160-weblate-setup && cp ../metaboost/.llm/plans/active/160-weblate-setup/01-weblate-scripts.md .llm/plans/active/160-weblate-setup/ && cp ../metaboost/.llm/plans/active/160-weblate-setup/00-SUMMARY.md .llm/plans/active/160-weblate-setup/

```
Read and execute .llm/plans/active/160-weblate-setup/01-weblate-scripts.md
```
**Operator step after Group 1:** merge the PR 1 pull request into `develop`, pull `develop`. Then do the operator Libre workspace, token, and GitHub steps. Do not start configure until those are done.

## Operator Libre workspace, token, and GitHub

**Runner:** pause

This heading has no agent prompt. Follow `.llm/plans/active/160-weblate-setup/02-operator-token-and-github.md`. Request a new Libre workspace for MetaBoost. Do not add MetaBoost to the Podverse workspace. Do not put the token in chat or in a pasted command.

When the new workspace UUID, GitHub access, and the secret are ready, hand control back and start the runner again.

## Operator configure Weblate

**Runner:** pause

- [ ] **Configure Hosted Weblate with the API**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/160-weblate-setup/03-configure-weblate-api.md
```
**Operator step:** run `npm run i18n:weblate:configure -- --dry-run`, then `npm run i18n:weblate:configure`. The live command prompts for the token. If it asks for a workspace UUID, paste the MetaBoost Libre workspace UUID. After configure finishes, tell the agent it is done.

## Operator seed Weblate

**Runner:** pause

- [ ] **Seed Hosted Weblate with drafts**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/160-weblate-setup/04-weblate-seed.md
```
**Operator step:** run `npm run i18n:weblate:seed -- --dry-run`, then `npm run i18n:weblate:seed`. Smoke-test one human Weblate edit. Then tell the agent it is done.

## Group 5 — Close the plan set

**Runner:** pause

- [ ] **Close the 160 Weblate setup plan set**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** low

```
Read and execute .llm/plans/active/160-weblate-setup/05-close-plan-set.md
```
**Operator step after Group 5:** run the cumulative checks the close prompt lists. After the merge into `develop`, a short comment and close of `#160` are yours to post.
