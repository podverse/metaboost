# 22 — Close the Plan Set

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** low

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

Archive the remaining plan files after the operator has finished Hosted Weblate setup and seeding.

## Prerequisites

- Locale PRs, Weblate UI setup, and seed are done.
- This prompt does not change product code.

## Step-by-Step

1. Move `22-close-plan-set.md`, `00-SUMMARY.md`, `00-EXECUTION-ORDER.md`, `23-setup-weblate-ui.md`, `OPERATOR-WALKTHROUGH.md`, and `COPY-PASTA.md` from `.llm/plans/active/160-weblate-i18n/` to `.llm/plans/completed/160-weblate-i18n/`.
2. Remove the now-empty `.llm/plans/active/160-weblate-i18n/` directory.
3. End the final response with the cumulative operator verification block (API integration and web E2E).

## Plan Lifecycle

This is the last prompt. After the files move, the set lives only under `.llm/plans/completed/160-weblate-i18n/`.
