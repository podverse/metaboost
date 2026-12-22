# 05 — Close the Weblate Setup Plan Set

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** low

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

Archive the remaining Weblate setup plan files after configure, seed, and the operator smoke test.

## Prerequisites

- Scripts PR, configure, seed, and the smoke-test Weblate pull request are done.
- This prompt does not change product code.

## Step-by-Step

1. Move remaining files from `.llm/plans/active/160-weblate-setup/` to `.llm/plans/completed/160-weblate-setup/`, including `05-close-plan-set.md`, `00-SUMMARY.md`, `00-EXECUTION-ORDER.md`, `02-operator-token-and-github.md`, `03-configure-weblate-api.md`, `04-weblate-seed.md`, `OPERATOR-WALKTHROUGH.md`, and `COPY-PASTA.md` when they are still in `active/`.
2. Remove the now-empty `.llm/plans/active/160-weblate-setup/` directory.
3. End the final response with the cumulative operator verification block.
4. After the work is on `develop`, a short comment and close of `#160` are the operator's to post. Do not run `gh issue comment` or `gh issue close`.

## Cumulative operator checks

```bash
npm run i18n:validate
npm run i18n:status
```

## Plan Lifecycle

This is the last prompt. After the files move, the set lives only under `.llm/plans/completed/160-weblate-setup/`.
