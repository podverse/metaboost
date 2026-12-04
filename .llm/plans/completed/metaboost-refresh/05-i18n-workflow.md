# 05 — i18n workflow

**Branch:** `chore/refresh-github-workflows`

## Goal

Stop the workflow that commits i18n output to `develop` and fails. Check catalogs on
pull requests, which is what Podverse does and what CI already does with
`npm run i18n:validate`.

## Constraints

- Keep `i18n:sync` and `i18n:compile` as local scripts. Do not delete them.
- Do not switch this repo to `packages/i18n-catalog`. Paths stay the MetaBoost originals.
- Do not edit `ci.yml` except if you are also doing plan 03 in this window and that plan
  owns `ci.yml`. This plan's file is `i18n.yml` only.
- No catalog copy changes.

## Authority

- Podverse `.github/workflows/i18n.yml`: pull_request, path filters, `npm ci` retries,
  `npm run i18n:validate`.
- This repo's `.github/workflows/i18n.yml` and `package.json` scripts `i18n:sync`,
  `i18n:compile`, `i18n:validate`.

## Starting points

- This workflow runs on push to `develop` when en-US originals change, then commits as
  `github-actions[bot]` with `--no-verify`. Last failure was the commit step
  (2026-06-22). Branch protection is the likely cause. Do not weaken branch protection.
- CI `validate` already runs `npm run i18n:validate`. A second workflow should not
  duplicate the full install on every PR. Use path filters the way Podverse does, pointed
  at this repo's originals, the validate script, and root `package.json`.

## Steps

1. Read both workflows and the MetaBoost i18n script paths.
2. Replace the push-and-commit job with a pull_request validate job.
3. Use `npm ci` with the same retry approach as CI. Pin checkout and setup-node to the
   SHAs plan 03 uses (Podverse's SHAs).
4. Delete the bot commit step and the GitHub App token step if one exists here.
5. Confirm compiled catalogs stay gitignored. Do not start committing them.

## Files

- `.github/workflows/i18n.yml`

## Out of scope

- Rewriting translation strings
- `ci.yml` reminder text (plan 03)

## Verification

Operator: confirm the workflow file has no `git commit` and no push to `develop`.

```bash
rg -n "git commit|git push" .github/workflows/i18n.yml
```

The search should find nothing.
