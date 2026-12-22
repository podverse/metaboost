# Execution Order

Run this set from the MetaBoost root with one command. Every prompt uses worktree branch `feature/i18n-weblate`. The runner does not pause. After the runner finishes, the operator opens one pull request into `develop`, merges it, then runs the Weblate scripts.

## Agent prompts, in order

1. [01-consolidate-keys.md](01-consolidate-keys.md)
2. [02-sparse-overrides-status.md](02-sparse-overrides-status.md)
3. [03-register-locales.md](03-register-locales.md)
4. [04-locale-da.md](04-locale-da.md) through [20-locale-tr.md](20-locale-tr.md), one language after another
5. [21-weblate-scripts.md](21-weblate-scripts.md)
6. [22-operator-setup-and-close.md](22-operator-setup-and-close.md)

## After the runner

The operator opens and merges the one pull request, requests the MetaBoost Libre workspace, then runs `npm run i18n:weblate:configure` and `npm run i18n:weblate:seed`. Those live commands are operator-only.
