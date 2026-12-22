# 03 — Configure Hosted Weblate with the API

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Issue

[#160](https://github.com/podverse/metaboost/issues/160)

## Goal

The operator runs `npm run i18n:weblate:configure` in a terminal to create or update Hosted Weblate project **MetaBoost** (`metaboost`) in the MetaBoost Libre workspace and add the three catalog components. The script prompts for the API token with hidden input when `WEBLATE_API_TOKEN` is unset. No agent runs the live configure command, and the token does not go into the agent environment.

## Prerequisites

- [01-weblate-scripts.md](01-weblate-scripts.md) is merged into `develop`.
- [02-operator-token-and-github.md](02-operator-token-and-github.md) is done, including an approved MetaBoost Libre workspace.
- Process parity is on `develop`: sparse overrides, 19 locales, translated originals.

## Branch and PR

- This prompt does not open a product PR unless the configure script needs a fix.
- If a code fix is required, use worktree branch `feature/i18n-weblate-configure`, commit with `#160`, and push. Do not merge.
- Configuring Weblate itself is not a git commit.

## Required Weblate result

Use the project, component, and settings table in [00-SUMMARY.md](00-SUMMARY.md). After configure:

- Project `metaboost` exists in the MetaBoost Libre workspace.
- Project `metaboost` is not in workspace `024f7732-767b-4be9-b45b-3b05f9fb7437`.
- Components `web`, `management-web`, and `helpers-i18n` exist.
- File masks point at `overrides/*.json`.
- Templates point at `originals/en-US.json`.
- No component points at `compiled/`.
- Shared and workspace translation memory are off.
- Translation propagation is off on all three components.
- Project `podverse` is unchanged.

## Step-by-Step

1. This heading is operator-only. Do not run the live configure command from an agent. Do not ask for the token in chat.
2. The operator runs `npm run i18n:weblate:configure -- --dry-run`, then `npm run i18n:weblate:configure` from the MetaBoost repo root. The live command prompts for the Weblate API token with hidden input when `WEBLATE_API_TOKEN` is unset. When `WEBLATE_WORKSPACE` is unset, the live command asks for the MetaBoost workspace UUID.
3. After the operator reports that configure finished, `GET` `https://hosted.weblate.org/api/projects/metaboost/` and each component without authentication if the project is public, or stop and let the operator confirm in the Weblate UI. Confirm the required result, including the workspace UUID.
4. If the configure script is wrong, fix it on `feature/i18n-weblate-configure` and push.

## Verification (Agent)

- The operator ran `npm run i18n:weblate:configure`
- Live project and component settings match the required Weblate result
- The Podverse project and workspace were left unchanged

## Plan Lifecycle

When this prompt finishes, move this file to `.llm/plans/completed/160-weblate-setup/03-configure-weblate-api.md`. Leave remaining files in `active/`.
