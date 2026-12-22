# Copy-Pasta: MetaBoost i18n and Hosted Weblate (#160)

Operator walkthrough: [OPERATOR-WALKTHROUGH.md](OPERATOR-WALKTHROUGH.md).

Run this set from the **Metaboost Root** tab. One command runs every prompt in order on `feature/i18n-weblate`. The runner does not pause.

```bash
node ../org-shared/agent-tools/plan-runner/run-plan-set.mjs 160-weblate --worktrees
```

After the runner finishes, open one pull request into `develop`, merge it, then run the operator Weblate scripts in [OPERATOR-WALKTHROUGH.md](OPERATOR-WALKTHROUGH.md).

## All prompts — one branch, one pull request

- [ ] **01 — Consolidate duplicate i18n keys within web and management-web**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push
**Setup:** npm run deps:init
**Setup:** mkdir -p .llm/plans/active/160-weblate .llm/plans/completed/160-weblate && cp -R ../metaboost/.llm/plans/active/160-weblate/. .llm/plans/active/160-weblate/

```
Read and execute .llm/plans/active/160-weblate/01-consolidate-keys.md
```

- [ ] **02 — Make i18n overrides sparse and add status**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/02-sparse-overrides-status.md
```

- [ ] **03 — Register 19 locales with English stub catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/03-register-locales.md
```

- [ ] **04 — Translate Danish (da) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/04-locale-da.md
```

- [ ] **05 — Translate German (de) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/05-locale-de.md
```

- [ ] **06 — Translate Greek (el-GR) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/06-locale-el-gr.md
```

- [ ] **07 — Translate French (fr) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/07-locale-fr.md
```

- [ ] **08 — Translate Interlingua (ia) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/08-locale-ia.md
```

- [ ] **09 — Translate Italian (it) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/09-locale-it.md
```

- [ ] **10 — Translate Japanese (ja) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/10-locale-ja.md
```

- [ ] **11 — Translate Lithuanian (lt) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/11-locale-lt.md
```

- [ ] **12 — Translate Norwegian Bokmal (nb) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/12-locale-nb.md
```

- [ ] **13 — Translate Dutch (nl) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/13-locale-nl.md
```

- [ ] **14 — Translate Occitan (oc) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/14-locale-oc.md
```

- [ ] **15 — Translate Portuguese (pt) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/15-locale-pt.md
```

- [ ] **16 — Translate Portuguese (Brazil) (pt-BR) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/16-locale-pt-br.md
```

- [ ] **17 — Translate Russian (ru) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/17-locale-ru.md
```

- [ ] **18 — Translate Swedish (sv) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/18-locale-sv.md
```

- [ ] **19 — Translate Tamil (ta) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/19-locale-ta.md
```

- [ ] **20 — Translate Turkish (tr) catalogs**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/20-locale-tr.md
```

- [ ] **21 — Add Weblate configure and seed scripts**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/21-weblate-scripts.md
```

- [ ] **22 — Archive the set for operator Weblate setup**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** low
**Worktree:** feature/i18n-weblate
**Git:** push

```
Read and execute .llm/plans/active/160-weblate/22-operator-setup-and-close.md
```
