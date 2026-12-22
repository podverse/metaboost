# Operator walkthrough: MetaBoost i18n process parity (#160)

Follow this file from top to bottom. Agent groups run from the command line. This set does **not** create a Hosted Weblate project. After it finishes, the later set is [../160-weblate-setup/OPERATOR-WALKTHROUGH.md](../160-weblate-setup/OPERATOR-WALKTHROUGH.md).

Issue: [#160](https://github.com/podverse/metaboost/issues/160)

## New Grok Build window

Open a **new** Grok Build window. Add **only** this folder:

`/Users/mitcheldowney/repos/pv/metaboost`

Do not add Podverse, org-shared, worktree folders, or this current multi-repo window. The `org-shared` submodule is already inside MetaBoost. The plan-runner command uses the sibling checkout at `../org-shared` on disk; that sibling does not need to be in the workspace.

Keep this launch checkout on `develop`. Do not add the runner's worktree folders to the workspace. The runner creates them beside this repo and works inside them.

Worktrees stay in this plan because the command-line runner is allowed to commit and push only on a worktree branch. Sequential groups still stack: merge one group, pull `develop`, then start the next group. Locale groups use one worktree per language so those PRs can run together.

## Before you start

In the **Metaboost Root** tab, from the MetaBoost repo root:

```bash
eval "$(direnv export zsh)" && node --version
./org-shared/llm/scripts/check-submodule.sh
git checkout develop
git pull --ff-only
git status
```

If the submodule check fails, stop and repair `org-shared` before starting the runner.

`develop` must be clean except for the untracked or rewritten plan directories `.llm/plans/active/160-i18n-process-parity/` and `.llm/plans/active/160-weblate-setup/`. Leave those directories in this launch checkout. The runner copies the needed plan files into each worktree.

Start Group 1:

```bash
node ../org-shared/agent-tools/plan-runner/run-plan-set.mjs 160-i18n-process-parity --worktrees
```

The first run starts Group 1. Every later group is paused until you start the same command again.

## After every agent group

The runner can commit and push. It cannot open the pull request. After a group finishes:

1. Open any missing pull request into `develop`.
2. Review it. Do not merge from the agent.
3. Merge it into `develop`.
4. Pull `develop` in this launch checkout.
5. Start the runner again.

Pull `develop`:

```bash
git checkout develop
git pull --ff-only
```

If a run stops with `RUNNER-STATUS: BLOCKED`, read the reason, fix it, and run the same command again. Do not skip ahead.

---

## Group 1 — Consolidate keys

Start the runner. It runs `01-consolidate-keys.md` on worktree branch `chore/i18n-consolidate-keys`.

If the pull request is not open yet:

```bash
gh pr create --base develop --head chore/i18n-consolidate-keys --title "Consolidate duplicate i18n keys within web and management-web (#160)" --body "Issue #160. Consolidate within-app duplicate catalog keys."
```

Review and merge that pull request. Pull `develop`. Start the runner again.

---

## Group 2 — Sparse overrides and status

The runner runs `02-sparse-overrides-status.md` on `feature/i18n-sparse-overrides-status`.

```bash
gh pr create --base develop --head feature/i18n-sparse-overrides-status --title "Make i18n overrides sparse and add status (#160)" --body "Issue #160. Sparse human-verified overrides and status. Hosted Weblate stays later."
```

Review and merge. Pull `develop`. Start the runner again.

---

## Group 3 — Register 19 locales

The runner runs `03-register-locales.md` on `feature/i18n-register-locales`. This PR adds English stubs so the locale PRs can run in parallel.

```bash
gh pr create --base develop --head feature/i18n-register-locales --title "Register 19 locales with English stub catalogs (#160)" --body "Issue #160. Register the 19-locale set and English stubs."
```

Review and merge. Pull `develop`. Start the runner again. Group 4 starts 17 locale worktrees at once. That is expected, and it will take a while.

---

## Group 4 — Locale PRs in parallel

The runner runs `04-locale-da.md` through `20-locale-tr.md`, each on its own branch. After it finishes, open any missing pull requests:

```bash
gh pr create --base develop --head feature/i18n-locale-da --title "Translate Danish (da) catalogs (#160)" --body "Issue #160. Danish catalogs."
gh pr create --base develop --head feature/i18n-locale-de --title "Translate German (de) catalogs (#160)" --body "Issue #160. German catalogs."
gh pr create --base develop --head feature/i18n-locale-el-gr --title "Translate Greek (el-GR) catalogs (#160)" --body "Issue #160. Greek catalogs."
gh pr create --base develop --head feature/i18n-locale-fr --title "Translate French (fr) catalogs (#160)" --body "Issue #160. French catalogs."
gh pr create --base develop --head feature/i18n-locale-ia --title "Translate Interlingua (ia) catalogs (#160)" --body "Issue #160. Interlingua catalogs."
gh pr create --base develop --head feature/i18n-locale-it --title "Translate Italian (it) catalogs (#160)" --body "Issue #160. Italian catalogs."
gh pr create --base develop --head feature/i18n-locale-ja --title "Translate Japanese (ja) catalogs (#160)" --body "Issue #160. Japanese catalogs."
gh pr create --base develop --head feature/i18n-locale-lt --title "Translate Lithuanian (lt) catalogs (#160)" --body "Issue #160. Lithuanian catalogs."
gh pr create --base develop --head feature/i18n-locale-nb --title "Translate Norwegian Bokmal (nb) catalogs (#160)" --body "Issue #160. Norwegian Bokmal catalogs."
gh pr create --base develop --head feature/i18n-locale-nl --title "Translate Dutch (nl) catalogs (#160)" --body "Issue #160. Dutch catalogs."
gh pr create --base develop --head feature/i18n-locale-oc --title "Translate Occitan (oc) catalogs (#160)" --body "Issue #160. Occitan catalogs."
gh pr create --base develop --head feature/i18n-locale-pt --title "Translate Portuguese (pt) catalogs (#160)" --body "Issue #160. Portuguese catalogs."
gh pr create --base develop --head feature/i18n-locale-pt-br --title "Translate Portuguese (Brazil) (pt-BR) catalogs (#160)" --body "Issue #160. Brazilian Portuguese catalogs."
gh pr create --base develop --head feature/i18n-locale-ru --title "Translate Russian (ru) catalogs (#160)" --body "Issue #160. Russian catalogs."
gh pr create --base develop --head feature/i18n-locale-sv --title "Translate Swedish (sv) catalogs (#160)" --body "Issue #160. Swedish catalogs."
gh pr create --base develop --head feature/i18n-locale-ta --title "Translate Tamil (ta) catalogs (#160)" --body "Issue #160. Tamil catalogs."
gh pr create --base develop --head feature/i18n-locale-tr --title "Translate Turkish (tr) catalogs (#160)" --body "Issue #160. Turkish catalogs."
```

Review each language on its own. Native speakers can review one pull request. Merge all 17 into `develop`. If a later merge conflicts, rebase that locale branch onto `develop` and merge again. Pull `develop`. Start the runner again. Do **not** set up Hosted Weblate yet.

---

## Group 5 — Close the process set

The runner runs `21-close-plan-set.md` in this launch checkout. It archives this process set only.

Then run the cumulative checks from the **Metaboost Root** tab:

```bash
npm run test:e2e:api
make e2e_test_web_report_spec SPEC=e2e/settings-bucket-owner.spec.ts
make e2e_test_management_web_report_spec SPEC=e2e/settings-super-admin-full-crud.spec.ts
```

Leave `#160` open. Leave `.llm/plans/active/160-weblate-setup/` in place. Start that later set only when you ask to connect Hosted Weblate.

## If you need to resume

Start the same runner command. Ticked checkboxes in `COPY-PASTA.md` are skipped. Do not tick them by hand unless a group already finished outside the runner.
