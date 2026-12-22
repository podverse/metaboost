# 02 — Operator: Libre workspace, Weblate token, and GitHub connection

This heading is operator-only. Do not start it until `01-weblate-scripts.md` is merged into `develop`.

Issue: [#160](https://github.com/podverse/metaboost/issues/160)

## Goal

Give MetaBoost its own Hosted Weblate Libre workspace, give Hosted Weblate permission to open pull requests against `podverse/metaboost`, and store `WEBLATE_API_TOKEN` as a GitHub Actions secret. Do not paste the token into chat, a plan file, or a command.

## Steps

1. Request Libre hosting for MetaBoost from the Hosted Weblate **+** menu: **Ask for Libre hosting**. Use the public `podverse/metaboost` repository, license `AGPL-3.0-or-later`, and website `https://metaboost.cc`. Wait until Weblate approves the request and a **new** workspace appears on [https://hosted.weblate.org/billing/](https://hosted.weblate.org/billing/).
2. Copy that new workspace UUID. Do not use the Podverse workspace `024f7732-767b-4be9-b45b-3b05f9fb7437`. Do not reuse a terminated empty Libre workspace.
3. Open the new workspace settings. Set translation propagation scope to **Project**. Leave workspace translation memory off.
4. Confirm Hosted Weblate can open pull requests against `podverse/metaboost`. If GitHub App access is missing, stop and report blocked.
5. Confirm the GitHub webhook `https://hosted.weblate.org/hooks/github/` is active on `podverse/metaboost` for `push` events.
6. Store the API token as the GitHub Actions secret `WEBLATE_API_TOKEN` on `podverse/metaboost` with the repo secret script or secret card. The local configure and seed commands prompt for the token; they do not need the secret in the agent environment.
7. Hand control back. The next step is [03-configure-weblate-api.md](03-configure-weblate-api.md). Give the agent the MetaBoost workspace UUID. Do not give the token.

## Do not

- Do not add a MetaBoost project or component to the Podverse workspace or to project `podverse`.
- Do not change Podverse Weblate settings, components, or reviewer instructions.
- Do not create components by clicking through the Weblate UI. The configure script owns project and component settings.
- Do not put the token in a pasted command.
- Do not start a paid plan or a commercial trial.
