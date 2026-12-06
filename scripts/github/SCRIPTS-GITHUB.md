# GitHub scripts

## Labels

Label names, colors, and descriptions live in org-shared. Sync this repo from a checkout of that
repo:

```bash
gh auth login
../org-shared/labels/sync-labels.sh --repo podverse/metaboost
../org-shared/labels/sync-labels.sh --apply --repo podverse/metaboost
```

The script creates a missing label and updates a label whose color or description changed. When
the repo has labels the org list does not define, the script prints them under "Not in the org
list" and leaves them in place.

Who applies each label in this repo:
[GITHUB-LABELS.md](/docs/repo-management/GITHUB-LABELS.md).

## Vulnerability scanner

[`.github/workflows/vulnerability-scanner.yml`](/.github/workflows/vulnerability-scanner.yml)
creates issues with `security`, `dependencies`, and `priority:*` labels when npm audit reports new
advisories. Sync labels from org-shared before the first scheduled run.

## Workflow YAML

When editing files under `.github/workflows/`, follow
[.cursor/rules/github-actions-yaml.mdc](/.cursor/rules/github-actions-yaml.mdc).

## PR labeler

If `.github/workflows/pr-labeler.yml` is present, opened and updated pull requests are labeled
from changed paths (`apps/` → `apps`, `packages/` → `packages`, `docs/` → `docs`, `infra/` →
`infra`, `.github/` → `ci`, `scripts/` → `scripts`, `tools/` → `tools`, and a path containing
`/i18n/` → `i18n`). Sync labels from org-shared first.
