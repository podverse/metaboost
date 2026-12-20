# 21 — Seed Hosted Weblate with AI Drafts

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

After the operator has created the MetaBoost Hosted Weblate project and stored `WEBLATE_API_TOKEN`, seed every `originals/<locale>.json` as yellow `Needs editing` drafts without writing unreviewed AI copy to git.

## Prerequisites

- All locale PRs (`04`–`20`) are merged into `develop`.
- The operator finished [23-setup-weblate-ui.md](23-setup-weblate-ui.md) through project creation, component setup, and adding `WEBLATE_API_TOKEN`.
- If the token is missing, stop this turn and report blocked. Do not invent a token.

## Branch and PR

- This prompt does not open a product PR unless the seed script or workflow needs a fix.
- If a code fix is required, use worktree branch `feature/i18n-weblate-seed`, commit with `#160`, and push. Do not merge.

## Step-by-Step

1. Run `./org-shared/llm/scripts/check-submodule.sh` first. Stop if it fails.
2. Confirm `WEBLATE_API_TOKEN` is set. If it is unset, stop and report blocked.
3. Run `npm run i18n:weblate:seed -- --dry-run`, then `npm run i18n:weblate:seed` with `method=fuzzy` and `conflicts=ignore`.
4. Confirm Weblate did not open a PR for yellow drafts.
5. If the seed script or workflow is wrong, fix it on `feature/i18n-weblate-seed` and push.

## Plan Lifecycle

When this prompt finishes, move this file to `.llm/plans/completed/160-weblate-i18n/21-weblate-seed.md`. Leave remaining files in `active/`.
