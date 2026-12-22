# Operator walkthrough: MetaBoost Hosted Weblate setup (#160) — deferred

**Do not follow this file until** [../160-i18n-process-parity/](../160-i18n-process-parity/) is on `develop`. Catalog process parity comes first. Hosted Weblate comes after that.

Issue: [#160](https://github.com/podverse/metaboost/issues/160)

MetaBoost has never had Weblate, so there is no legacy freeze or retirement step. MetaBoost gets its own Libre workspace. Do not add it to the Podverse workspace or project.

## This window

Stay in this Cursor window. Use the MetaBoost checkout:

`/Users/mitcheldowney/repos/pv/metaboost`

Keep this launch checkout on `develop`. Do not add the runner's worktree folders to the workspace.

## Before you start

In the **Metaboost Root** tab, from the MetaBoost repo root:

```bash
eval "$(direnv export zsh)" && node --version
./org-shared/llm/scripts/check-submodule.sh
git checkout develop
git pull --ff-only
git status
```

Confirm `npm run i18n:status` works and all 19 locales are registered. Then start Group 1:

```bash
node ../org-shared/agent-tools/plan-runner/run-plan-set.mjs 160-weblate-setup --worktrees
```

## After every agent group

1. Open any missing pull request into `develop`.
2. Review it. Do not merge from the agent.
3. Merge it into `develop`.
4. Pull `develop` in this launch checkout.
5. Start the runner again, unless the next step is operator-only.

```bash
git checkout develop
git pull --ff-only
```

---

## Group 1 — Weblate scripts

The runner runs `01-weblate-scripts.md` on `feature/i18n-weblate-scripts`. This PR does not call live Weblate.

```bash
gh pr create --base develop --head feature/i18n-weblate-scripts --title "Add Weblate configure and seed scripts (#160)" --body "Issue #160. Add operator Weblate configure and seed scripts."
```

Review and merge. Pull `develop`. Then do the operator steps below.

---

## Operator only — Libre workspace, token, and GitHub

Follow [02-operator-token-and-github.md](02-operator-token-and-github.md). Request a new Libre workspace for MetaBoost. Store `WEBLATE_API_TOKEN` with the repo secret script. Do not paste the token. Do not add MetaBoost to the Podverse workspace.

When the new workspace UUID, GitHub access, and the secret are ready, start the runner again.

---

## Operator only — Configure Weblate

The runner starts `03-configure-weblate-api.md`. You run:

```bash
npm run i18n:weblate:configure -- --dry-run
npm run i18n:weblate:configure
```

The live command prompts for the Weblate API token with hidden input. If it asks for a workspace UUID, paste the MetaBoost Libre workspace UUID, not the Podverse workspace UUID. Confirm project `metaboost` and components `web`, `management-web`, and `helpers-i18n`. Confirm the Podverse project is unchanged. Then tell the agent configure is done.

---

## Operator only — Seed Weblate

The runner starts `04-weblate-seed.md`. You run:

```bash
npm run i18n:weblate:seed -- --dry-run
npm run i18n:weblate:seed
```

Then check Weblate yourself:

- Draft strings are yellow **Needs editing** in all 3 components.
- Weblate did not open a pull request for yellow drafts.
- The Podverse project still has only Podverse components.

Smoke-test one human edit:

1. Pick one yellow string, uncheck **Needs editing** or edit it, and **Save**.
2. **Manage** → **Repository maintenance** → **Commit** and **Push**.
3. Confirm Weblate opens a pull request into `develop` that changes only `overrides/<locale>.json` and that `i18n.yml` passes.

When that smoke test passes, tell the agent seed is done and start the runner again.

---

## Group 5 — Close the plan set

The runner runs `05-close-plan-set.md`. Then:

```bash
npm run i18n:validate
npm run i18n:status
```

After the work is on `develop`, a short comment and close of `#160` are yours to post.

## If you need to resume

Start the same runner command. Ticked checkboxes in `COPY-PASTA.md` are skipped. Do not tick them by hand unless a group already finished outside the runner.
