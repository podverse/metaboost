# Operator walkthrough: MetaBoost Hosted Weblate i18n (#160)

Follow this file from top to bottom. Agent groups run from the command line. When a step is marked **Operator only**, stop the runner, do that step yourself, then start the runner again.

Issue: [#160](https://github.com/podverse/metaboost/issues/160)

MetaBoost has never had Weblate, so there is no legacy freeze or retirement step.

## New Grok Build window

Open a **new** Grok Build window. Add **only** this folder:

`/Users/mitcheldowney/repos/pv/metaboost`

Do not add Podverse, org-shared, worktree folders, or this current multi-repo window. The `org-shared` submodule is already inside MetaBoost. The plan-runner command uses the sibling checkout at `../org-shared` on disk; that sibling does not need to be in the workspace.

Keep this launch checkout on `develop`. Do not add the runner's worktree folders to the workspace. The runner creates them beside this repo and works inside them.

Worktrees stay in this plan because the command-line runner is allowed to commit and push only on a worktree branch. Sequential groups still stack: merge one group, pull `develop`, then start the next group. Locale groups use one worktree per language so those PRs can run together.

Podverse `#903` is a separate window with only the Podverse folder. The two repos can run at the same time.

## Before you start

In the **Metaboost Root** tab, from the MetaBoost repo root:

```bash
eval "$(direnv export zsh)" && node --version
./org-shared/llm/scripts/check-submodule.sh
git checkout develop
git pull --ff-only
git status
```

`develop` must be clean except for the untracked plan directory `.llm/plans/active/160-weblate-i18n/`. Leave that directory in this launch checkout. The runner copies the needed plan files into each worktree.

Start Group 1:

```bash
node ../org-shared/agent-tools/plan-runner/run-plan-set.mjs 160-weblate-i18n --worktrees
```

The first run starts Group 1. Every later group is paused until you start the same command again.

## After every agent group

The runner can commit and push. It cannot open the pull request. After a group finishes:

1. Open any missing pull request into `develop`.
2. Review it. Do not merge from the agent.
3. Merge it into `develop`.
4. Pull `develop` in this launch checkout.
5. Start the runner again, unless the next step is **Operator only**.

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

## Group 2 — Sparse overrides and Weblate tooling

The runner runs `02-sparse-overrides-weblate.md` on `feature/i18n-weblate-sparse-overrides`.

```bash
gh pr create --base develop --head feature/i18n-weblate-sparse-overrides --title "Make i18n overrides sparse and Weblate-ready (#160)" --body "Issue #160. Sparse human-verified overrides, status, and seed script."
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

Review each language on its own. Native speakers can review one pull request. Merge all 17 into `develop`. If a later merge conflicts, rebase that locale branch onto `develop` and merge again. Pull `develop`. Then do the Weblate UI setup below. Do not start Group 5 until the project exists and `WEBLATE_API_TOKEN` is stored.

---

## Operator only — Hosted Weblate UI setup

Do this yourself. Wait until Group 4 is merged so Weblate opens with all 19 locales.

This setup uses **1 GitHub repo** (`podverse/metaboost`, branch `develop`), **1 new project**, and **3 components**.

| Component | Base file (read-only) | File mask (Weblate edits) |
| --- | --- | --- |
| `web` | `apps/web/i18n/originals/en-US.json` | `apps/web/i18n/overrides/*.json` |
| `management-web` | `apps/management-web/i18n/originals/en-US.json` | `apps/management-web/i18n/overrides/*.json` |
| `helpers-i18n` | `packages/helpers-i18n/i18n/originals/en-US.json` | `packages/helpers-i18n/i18n/overrides/*.json` |

Do not point Weblate at `originals/*.json` except the `en-US` base file. Do not point it at `compiled/`.

Keep **Allow translation propagation = On** on `web` and `management-web`, and **Off** on `helpers-i18n`.

### Create the project

1. Click **+** → **Add new translation project**.
2. **Project name:** `MetaBoost`
3. **URL slug:** `metaboost`
4. **Project website:** `https://metaboost.cc`
5. **Translation instructions:** say that yellow **Needs editing** strings are AI drafts; confirming or editing a yellow string marks it human-verified and writes it to `overrides/`; keep `{placeholders}` and XML tags intact.
6. Click **Save**.

### Project settings

Open `https://hosted.weblate.org/projects/metaboost/` → **Manage** → **Settings**:

1. **Enable reviews:** Off
2. **Translation quality filter:** `Skip translations marked as needing editing`
3. **Adding new translation:** Contact maintainers
4. **Language code style:** BCP style using hyphen as a separator
5. **Enable hooks:** On
6. **Translation license:** match the `podverse/metaboost` repository license
7. Click **Save**.

### Component 1 — web

1. **+** → **Add new translation component** → **From version control** (or GitHub).
2. **Component name:** `Web` · **URL slug:** `web`
3. **Version control system:** GitHub Pull Request
4. **Source code repository:** `https://github.com/podverse/metaboost.git`
5. **Repository branch:** `develop`
6. **File format:** JSON nested structure file
7. **Monolingual base language file:** `apps/web/i18n/originals/en-US.json`
8. **File mask:** `apps/web/i18n/overrides/*.json`
9. **Edit base file:** Off · **Manage strings:** Off · **Template for new translations:** Empty
10. Save, then **Web** → **Manage** → **Settings**:
    - Merge style: Rebase
    - Push on commit: On
    - Push on update: Off
    - Allow translation propagation: On
    - Enable suggestions: On
    - Translation flags: `icu-message-format, icu-flags:xml`
11. **Manage** → **Add-ons** → install **Remove blank strings**.

### Components 2 and 3

Add `management-web` and `helpers-i18n` with **Source code repository** `weblate://metaboost/web`. Use the base file and file mask from the table. Copy the same Off/Empty/add-on settings as `web`.

- `management-web`: propagation On, flags `icu-message-format, icu-flags:xml`
- `helpers-i18n`: propagation Off, flags `icu-message-format`

### Token and webhook

1. Confirm the GitHub webhook `https://hosted.weblate.org/hooks/github/` is active on `podverse/metaboost` for `push` events.
2. Open `https://hosted.weblate.org/accounts/profile/#api` and copy the API token into the GitHub Actions secret `WEBLATE_API_TOKEN` on `podverse/metaboost`. Do not paste the token in chat, in this file, or in a command.

When the project exists and the secret is stored, hand control back: start the runner again.

---

## Group 5 — Seed Weblate

The runner runs `21-weblate-seed.md`. If `WEBLATE_API_TOKEN` is missing from the environment, the agent stops. Set the token with the repo secret script or secret card. Do not put it on a command you paste.

After seeding, check Weblate yourself:

- AI strings are yellow **Needs editing** in all 3 components.
- Weblate did not open a pull request for yellow drafts.

Then smoke-test one human edit:

1. Pick one yellow string, uncheck **Needs editing** or edit it, and **Save**.
2. **Manage** → **Repository maintenance** → **Commit** and **Push**.
3. Confirm Weblate opens a pull request into `develop` that changes only `overrides/<locale>.json` and that `i18n.yml` passes.

When that smoke test passes, hand control back: start the runner again.

---

## Group 6 — Close the plan set

The runner runs `22-close-plan-set.md` in this launch checkout. It archives the remaining plan files.

Then run the cumulative checks from the **Metaboost Root** tab:

```bash
npm run test:e2e:api
make e2e_test_web_report_spec SPEC=e2e/settings-bucket-owner.spec.ts
make e2e_test_management_web_report_spec SPEC=e2e/settings-super-admin-full-crud.spec.ts
```

After the work is on `develop`, a short comment and close of #160 are yours to post.

## If you need to resume

Start the same runner command. Ticked checkboxes in `COPY-PASTA.md` are skipped. Do not tick them by hand unless a group already finished outside the runner.
