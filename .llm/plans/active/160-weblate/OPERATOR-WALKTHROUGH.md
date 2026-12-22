# Operator walkthrough: MetaBoost i18n and Hosted Weblate (#160)

Follow this file from top to bottom. One runner command executes every agent prompt. After the runner finishes, you merge one pull request and run the Weblate scripts.

Issue: [#160](https://github.com/podverse/metaboost/issues/160)

MetaBoost has never had Weblate, so there is no legacy freeze or retirement step. MetaBoost gets its own Libre workspace. Do not add it to the Podverse workspace or project.

## This window

Stay in this Cursor window. Use the MetaBoost checkout:

`/Users/mitcheldowney/repos/pv/metaboost`

Keep this launch checkout on `develop`. Do not add the runner's worktree folders to the workspace. The runner creates `../metaboost_feature_i18n_weblate` beside this repo and works inside it.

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

Leave `.llm/plans/active/160-weblate/` in this launch checkout. The runner copies that directory into the worktree.

Start the set:

```bash
node ../org-shared/agent-tools/plan-runner/run-plan-set.mjs 160-weblate --worktrees
```

The runner runs plans `01` through `22` on `feature/i18n-weblate` and does not pause. If a run stops with `RUNNER-STATUS: BLOCKED`, read the reason, fix it, and resume. Do not skip ahead.

## After the runner

The runner can commit and push. It cannot open the pull request. After the runner finishes:

1. Open the one pull request into `develop`.
2. Review it. Do not merge from the agent.
3. Merge it into `develop`.
4. Pull `develop` in this launch checkout.

```bash
gh pr create --base develop --head feature/i18n-weblate --title "Connect MetaBoost catalogs to Hosted Weblate (#160)" --body "Issue #160. Catalog process parity, 19 locales, and Weblate configure/seed scripts."
```

```bash
git checkout develop
git pull --ff-only
```

Then run the cumulative checks from the last prompt:

```bash
npm run test:e2e:api
make e2e_test_web_report_spec SPEC=e2e/settings-bucket-owner.spec.ts
make e2e_test_management_web_report_spec SPEC=e2e/settings-super-admin-full-crud.spec.ts
```

## Operator only — Libre workspace, token, and GitHub

Do this after the pull request is on `develop`, and before the live configure command.

1. Request Libre hosting for MetaBoost from the Hosted Weblate **+** menu: **Ask for Libre hosting**. Use the public `podverse/metaboost` repository, license `AGPL-3.0-or-later`, and website `https://metaboost.cc`. Wait until Weblate approves the request and a **new** workspace appears on [https://hosted.weblate.org/billing/](https://hosted.weblate.org/billing/).
2. Copy that new workspace UUID. Do not use the Podverse workspace `024f7732-767b-4be9-b45b-3b05f9fb7437`. Do not reuse a terminated empty Libre workspace.
3. Open the new workspace settings. Set translation propagation scope to **Project**. Leave workspace translation memory off.
4. Confirm Hosted Weblate can open pull requests against `podverse/metaboost`. If GitHub App access is missing, stop.
5. Confirm the GitHub webhook `https://hosted.weblate.org/hooks/github/` is active on `podverse/metaboost` for `push` events.
6. Store the API token as the GitHub Actions secret `WEBLATE_API_TOKEN` on `podverse/metaboost` with the repo secret script or secret card. Do not paste the token.

Do not add a MetaBoost project or component to the Podverse workspace or to project `podverse`. Do not create components by clicking through the Weblate UI. Do not start a paid plan.

## Operator only — Configure Weblate

From the MetaBoost repo root on `develop`:

```bash
npm run i18n:weblate:configure -- --dry-run
npm run i18n:weblate:configure
```

The live command prompts for the Weblate API token with hidden input. If it asks for a workspace UUID, paste the MetaBoost Libre workspace UUID, not the Podverse workspace UUID. Confirm project `metaboost` and components `web`, `management-web`, and `helpers-i18n`. Confirm the Podverse project is unchanged.

## Operator only — Seed Weblate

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

Then:

```bash
npm run i18n:validate
npm run i18n:status
```

After the work is on `develop` and seed is done, a short comment and close of `#160` are yours to post.

## If you need to resume

Start the same runner command. Ticked checkboxes in `COPY-PASTA.md` are skipped. Do not tick them by hand unless a prompt already finished outside the runner.
