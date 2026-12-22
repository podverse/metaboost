# 22 — Operator Setup and Close

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** low

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

Archive this plan set after the agent work is on `feature/i18n-weblate`. Do **not** run live Hosted Weblate commands. Do **not** request Libre hosting. Do **not** ask for a token. The operator does those steps after the runner finishes.

## Prerequisites

- Plans 01–21 are done on `feature/i18n-weblate` and that branch is pushed.
- This prompt does not change product code.

## Step-by-Step

1. Confirm `scripts/i18n/weblate/configure.mjs` and `scripts/i18n/weblate/seed-originals.mjs` exist on the worktree, and that `package.json` has `i18n:weblate:configure` and `i18n:weblate:seed`.
2. Move remaining files from `.llm/plans/active/160-weblate/` to `.llm/plans/completed/160-weblate/`, including `22-operator-setup-and-close.md`, `00-SUMMARY.md`, `00-EXECUTION-ORDER.md`, `OPERATOR-WALKTHROUGH.md`, and `COPY-PASTA.md`.
3. Remove the now-empty `.llm/plans/active/160-weblate/` directory.
4. Commit and push `feature/i18n-weblate`. Do not open or merge the pull request.
5. End the final response with the operator steps below and the cumulative operator verification block. Do not run the live Weblate commands.

## Operator steps after this prompt

The runner cannot open or merge the pull request, and it cannot type the Weblate token. After the runner finishes:

1. Open one pull request into `develop` from `feature/i18n-weblate`.
2. Review and merge that pull request. Pull `develop`.
3. Request a new Libre workspace for MetaBoost. Do not use the Podverse workspace `024f7732-767b-4be9-b45b-3b05f9fb7437`. Store `WEBLATE_API_TOKEN` with the repo secret script. Do not paste the token.
4. From the MetaBoost repo root on `develop`, run the configure and seed scripts. The live commands prompt for the token with hidden input.

## Cumulative operator checks

```bash
gh pr create --base develop --head feature/i18n-weblate --title "Connect MetaBoost catalogs to Hosted Weblate (#160)" --body "Issue #160. Catalog process parity, 19 locales, and Weblate configure/seed scripts."
npm run test:e2e:api
make e2e_test_web_report_spec SPEC=e2e/settings-bucket-owner.spec.ts
make e2e_test_management_web_report_spec SPEC=e2e/settings-super-admin-full-crud.spec.ts
npm run i18n:weblate:configure -- --dry-run
npm run i18n:weblate:configure
npm run i18n:weblate:seed -- --dry-run
npm run i18n:weblate:seed
npm run i18n:validate
npm run i18n:status
```

Run the `gh pr create` command after the runner finishes. Merge that pull request and pull `develop` before the live configure and seed commands. Request the Libre workspace before the live configure command. After seed, a short comment and close of `#160` are yours to post.

## Plan Lifecycle

This is the last prompt. After the files move, the set lives only under `.llm/plans/completed/160-weblate/`.
