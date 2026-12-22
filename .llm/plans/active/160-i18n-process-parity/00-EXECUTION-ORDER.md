# Execution Order

Run this set from the MetaBoost root with `--worktrees`. Each heading is one group. The runner pauses before every heading after the first. After a group finishes, the operator opens any missing pull requests, reviews, merges into `develop`, pulls `develop`, and starts the runner again.

Do **not** run [../160-weblate-setup/](../160-weblate-setup/) as part of this set.

## Group 1 — PR 1: Consolidate keys

1. [01-consolidate-keys.md](01-consolidate-keys.md) (`chore/i18n-consolidate-keys`)
   - Operator merges PR 1.

## Group 2 — PR 2: Sparse overrides and status

2. [02-sparse-overrides-status.md](02-sparse-overrides-status.md) (`feature/i18n-sparse-overrides-status`)
   - Operator merges PR 2.

## Group 3 — PR 3: Register 19 locales

3. [03-register-locales.md](03-register-locales.md) (`feature/i18n-register-locales`)
   - Operator merges PR 3. This is what makes the locale PRs independent.

## Group 4 — Locale PRs in parallel (17 worktrees)

4. [04-locale-da.md](04-locale-da.md) through [20-locale-tr.md](20-locale-tr.md)
   - Each language is its own worktree and pull request.
   - Operator reviews and merges all 17 PRs.

## Group 5 — Close this process set

5. [21-close-plan-set.md](21-close-plan-set.md)
   - Leave `#160` open. Leave `160-weblate-setup` in `active/`.
