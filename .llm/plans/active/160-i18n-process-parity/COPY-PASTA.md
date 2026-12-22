# Copy-Pasta: MetaBoost i18n Process Parity (#160)

Operator walkthrough: [OPERATOR-WALKTHROUGH.md](OPERATOR-WALKTHROUGH.md).

Run this set from the **Metaboost Root** tab. Always pass `--worktrees`. The runner pauses before every heading after the first so you can review and merge one small PR group at a time.

This set does **not** set up Hosted Weblate. After it finishes, leave [../160-weblate-setup/](../160-weblate-setup/) in `active/` until you ask to connect Weblate.

Run:

```bash
node ../org-shared/agent-tools/plan-runner/run-plan-set.mjs 160-i18n-process-parity --worktrees
```

After each paused group:

1. If a branch was pushed and no pull request exists, open it into `develop`. The runner allows commit and push; it does not allow `gh pr create`.
2. Review and merge the pull request(s) into `develop`. Do not merge from the agent.
3. Pull `develop` in the launch checkout.
4. Start the same runner command again.

## Group 1 — PR 1: Consolidate keys

- [ ] **PR 1: Consolidate duplicate i18n keys within web and management-web**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** chore/i18n-consolidate-keys
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/01-consolidate-keys.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/01-consolidate-keys.md
```
**Operator step after Group 1:** merge the PR 1 pull request into `develop`, pull `develop`, then start the runner again.

## Group 2 — PR 2: Sparse overrides and status

**Runner:** pause

- [ ] **PR 2: Make i18n overrides sparse and add status**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-sparse-overrides-status
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/02-sparse-overrides-status.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/02-sparse-overrides-status.md
```
**Operator step after Group 2:** merge the PR 2 pull request into `develop`, pull `develop`, then start the runner again.

## Group 3 — PR 3: Register 19 locales

**Runner:** pause

- [ ] **PR 3: Register 19 locales with English stub catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-register-locales
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/03-register-locales.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/03-register-locales.md
```
**Operator step after Group 3:** merge the PR 3 pull request into `develop`, pull `develop`, then start the runner again. The next group runs all 17 locale worktrees in parallel.

## Group 4 — Locale PRs in parallel

**Runner:** pause

- [ ] **Locale PR: Danish (da)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-da
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/04-locale-da.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/04-locale-da.md
```
- [ ] **Locale PR: German (de)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-de
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/05-locale-de.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/05-locale-de.md
```
- [ ] **Locale PR: Greek (el-GR)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-el-gr
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/06-locale-el-gr.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/06-locale-el-gr.md
```
- [ ] **Locale PR: French (fr)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-fr
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/07-locale-fr.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/07-locale-fr.md
```
- [ ] **Locale PR: Interlingua (ia)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-ia
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/08-locale-ia.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/08-locale-ia.md
```
- [ ] **Locale PR: Italian (it)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-it
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/09-locale-it.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/09-locale-it.md
```
- [ ] **Locale PR: Japanese (ja)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-ja
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/10-locale-ja.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/10-locale-ja.md
```
- [ ] **Locale PR: Lithuanian (lt)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-lt
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/11-locale-lt.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/11-locale-lt.md
```
- [ ] **Locale PR: Norwegian Bokmal (nb)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-nb
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/12-locale-nb.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/12-locale-nb.md
```
- [ ] **Locale PR: Dutch (nl)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-nl
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/13-locale-nl.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/13-locale-nl.md
```
- [ ] **Locale PR: Occitan (oc)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-oc
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/14-locale-oc.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/14-locale-oc.md
```
- [ ] **Locale PR: Portuguese (pt)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-pt
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/15-locale-pt.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/15-locale-pt.md
```
- [ ] **Locale PR: Portuguese (Brazil) (pt-BR)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-pt-br
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/16-locale-pt-br.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/16-locale-pt-br.md
```
- [ ] **Locale PR: Russian (ru)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-ru
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/17-locale-ru.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/17-locale-ru.md
```
- [ ] **Locale PR: Swedish (sv)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-sv
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/18-locale-sv.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/18-locale-sv.md
```
- [ ] **Locale PR: Tamil (ta)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-ta
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/19-locale-ta.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/19-locale-ta.md
```
- [ ] **Locale PR: Turkish (tr)**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-locale-tr
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-i18n-process-parity .llm/plans/completed/160-i18n-process-parity && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/20-locale-tr.md .llm/plans/active/160-i18n-process-parity/ && cp ../metaboost/.llm/plans/active/160-i18n-process-parity/00-SUMMARY.md .llm/plans/active/160-i18n-process-parity/

```
Read and execute .llm/plans/active/160-i18n-process-parity/20-locale-tr.md
```
**Operator step after Group 4:** open any missing locale pull requests, review them (native speakers can review one language), merge all 17 into `develop`, pull `develop`, then start the runner again. Do not start Hosted Weblate setup.

## Group 5 — Close the process set

**Runner:** pause

- [ ] **Close the 160 i18n process parity plan set**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** low

```
Read and execute .llm/plans/active/160-i18n-process-parity/21-close-plan-set.md
```
**Operator step after Group 5:** run the cumulative checks the close prompt lists. Leave `#160` open. Leave `160-weblate-setup` in `active/`.
