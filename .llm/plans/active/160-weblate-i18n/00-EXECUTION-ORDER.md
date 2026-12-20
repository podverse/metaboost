# Execution Order

Run the command-line set from the MetaBoost root with `--worktrees`. Each heading is one group. The runner pauses before every heading after the first. After a group finishes, the operator opens any missing pull requests, reviews, merges into `develop`, pulls `develop`, and starts the runner again.

This MetaBoost set can run at the same time as Podverse `903-weblate-i18n`. They are different repos.

## Group 1 — PR 1: Consolidate keys

1. [01-consolidate-keys.md](01-consolidate-keys.md) (`chore/i18n-consolidate-keys`)
   - Operator merges PR 1.

## Group 2 — PR 2: Sparse overrides and Weblate tooling

2. [02-sparse-overrides-weblate.md](02-sparse-overrides-weblate.md) (`feature/i18n-weblate-sparse-overrides`)
   - Operator merges PR 2.

## Group 3 — PR 3: Register 19 locales

3. [03-register-locales.md](03-register-locales.md) (`feature/i18n-register-locales`)
   - Operator merges PR 3. This is what makes the locale PRs independent.

## Group 4 — Locale PRs in parallel (17 worktrees)

4. [04-locale-da.md](04-locale-da.md) through [20-locale-tr.md](20-locale-tr.md)
   - Each language is its own worktree and pull request.
   - Operator reviews and merges all 17 PRs.

## Operator Weblate setup

5. Follow [23-setup-weblate-ui.md](23-setup-weblate-ui.md) through project creation, components, webhook, and `WEBLATE_API_TOKEN`. Then hand control back to the agent.

## Group 5 — Seed Weblate

6. [21-weblate-seed.md](21-weblate-seed.md)
   - Operator smoke-tests one human edit in Weblate.

## Group 6 — Close

7. [22-close-plan-set.md](22-close-plan-set.md)
