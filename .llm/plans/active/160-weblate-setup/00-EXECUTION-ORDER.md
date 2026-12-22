# Execution Order

Do **not** start this set until `160-i18n-process-parity` is on `develop`.

Run agent groups from the MetaBoost root with `--worktrees`. The runner pauses before every heading after the first.

## Group 1 — PR 1: Weblate scripts

1. [01-weblate-scripts.md](01-weblate-scripts.md) (`feature/i18n-weblate-scripts`)
   - Operator merges PR 1. This PR does not call live Hosted Weblate.

## Operator Libre workspace, token, and GitHub

2. Follow [02-operator-token-and-github.md](02-operator-token-and-github.md). Request a new Libre workspace for MetaBoost. Store `WEBLATE_API_TOKEN` with the repo secret script. Connect Hosted Weblate to `podverse/metaboost` if needed. Do not paste the token. Do not add MetaBoost to the Podverse workspace.

## Operator configure Weblate

3. [03-configure-weblate-api.md](03-configure-weblate-api.md)
   - Operator runs `npm run i18n:weblate:configure`. The script prompts for the token and uses the MetaBoost workspace UUID.

## Operator seed Weblate

4. [04-weblate-seed.md](04-weblate-seed.md)
   - Operator runs `npm run i18n:weblate:seed`. The script prompts for the token.
   - Operator smoke-tests one human edit in Weblate.

## Group 5 — Close

5. [05-close-plan-set.md](05-close-plan-set.md)
