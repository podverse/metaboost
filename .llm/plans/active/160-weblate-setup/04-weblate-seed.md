# 04 — Seed Hosted Weblate with Drafts

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

After the operator has configured Hosted Weblate project `metaboost` in the MetaBoost Libre workspace, seed every `originals/<locale>.json` as yellow `Needs editing` drafts without overwriting human translations. The operator runs the seed command in a terminal. The script prompts for the API token with hidden input when `WEBLATE_API_TOKEN` is unset. No agent runs the live seed command.

## Prerequisites

- [03-configure-weblate-api.md](03-configure-weblate-api.md) configured the `metaboost` project and the three components.
- GitHub Actions secret `WEBLATE_API_TOKEN` is stored for later CI seed. The operator types the token at the local prompt. Do not invent a token. Do not ask for the token in chat.

## Branch and PR

- This prompt does not open a product PR unless the seed script or workflow needs a fix.
- If a code fix is required, use worktree branch `feature/i18n-weblate-seed`, commit with `#160`, and push. Do not merge.

## Step-by-Step

1. This heading is operator-only. Do not run the live seed command from an agent. Do not ask for the token in chat.
2. The operator runs `npm run i18n:weblate:seed -- --dry-run`, then `npm run i18n:weblate:seed` from the MetaBoost repo root. The live command prompts for the Weblate API token with hidden input when `WEBLATE_API_TOKEN` is unset. Seed uses `method=fuzzy` and `conflicts=ignore`.
3. After the operator reports that seed finished, confirm human-verified override strings were not overwritten, that Weblate did not open a PR for yellow drafts, and that the Podverse project was left unchanged.
4. Operator smoke test: pick one yellow string, uncheck **Needs editing** or edit it, save, then commit and push from Weblate repository maintenance. Confirm Weblate opens a pull request into `develop` that changes only `overrides/<locale>.json` and that `i18n.yml` passes.
5. If the seed script or workflow is wrong, fix it on `feature/i18n-weblate-seed` and push.

## Plan Lifecycle

When this prompt finishes, move this file to `.llm/plans/completed/160-weblate-setup/04-weblate-seed.md`. Leave remaining files in `active/`.
