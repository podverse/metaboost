# 02 — Operator: Weblate token and GitHub connection

This heading is operator-only. Do not start it until `01-weblate-scripts.md` is merged into `develop`.

Issue: [#160](https://github.com/podverse/metaboost/issues/160)

## Goal

Give Hosted Weblate permission to open pull requests against `podverse/metaboost`, and store `WEBLATE_API_TOKEN` as a GitHub Actions secret. Do not paste the token into chat, a plan file, or a command.

## Steps

1. Confirm Hosted Weblate can open pull requests against `podverse/metaboost`. If GitHub App access is missing, stop and report blocked.
2. Confirm the GitHub webhook `https://hosted.weblate.org/hooks/github/` is active on `podverse/metaboost` for `push` events.
3. Store the API token as the GitHub Actions secret `WEBLATE_API_TOKEN` on `podverse/metaboost` with the repo secret script or secret card. The local configure and seed commands prompt for the token; they do not need the secret in the agent environment.
4. Hand control back. The next step is [03-configure-weblate-api.md](03-configure-weblate-api.md).

## Do not

- Do not create components by clicking through the Weblate UI. The configure script owns project and component settings.
- Do not put the token in a pasted command.
