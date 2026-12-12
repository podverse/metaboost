# Branch Protection and Required Checks

This document describes how merge protection is enforced for Metaboost.

## GitHub Configuration Model

Use **GitHub Rulesets** as the primary protection mechanism. Rulesets are configured at:

- GitHub Repository -> Settings -> Rules -> Rulesets

Current target policy uses a shared ruleset approach. The **GitHub** ruleset `develop-protection` includes
**`refs/heads/develop`**, **`refs/heads/main`**, and **`refs/heads/staging`** (the preprod / publish-train
trigger; the legacy `alpha` Git ref was removed from this list in favor of `staging`).

- Ruleset name: `develop-protection`
- Required status check: `validate`
- PR guardrails (same for all three branches in the ruleset):
  - require pull request before merge
  - 1 approving review
  - dismiss stale approvals on push
  - require code owner review
  - require review thread resolution
- Additional branch controls:
  - block branch deletion
  - block non-fast-forward pushes
- Bypass handling:
  - Team `admins` can bypass ruleset checks/review requirements (`always`)
  - Team `reviewers` can bypass ruleset checks/review requirements (`always`)

## Avoid overlapping enforcement

Use Rulesets as the only merge-governance source of truth. Do not duplicate the
same policy under Settings -> Branches, because overlapping controls create
confusing merge behavior and configuration drift.

## Required Status Check: `validate`

The required check `validate` is posted by `.github/workflows/ci.yml` as a commit
status context. CI is comment-gated and runs only when an OWNER, MEMBER, or
COLLABORATOR comments `/test` on a PR.

Expected PR behavior:

1. PR opens/updates: `validate` is required and pending/expected.
2. Maintainer comments `/test`.
3. CI runs and posts `validate` success/failure.
4. Merge remains blocked until required checks and review policy are satisfied.

Note: users in configured bypass teams can merge without being blocked by the
approval requirement step, per the ruleset bypass policy above.

## Required status check steps (`validate`)

The `validate` job in [`.github/workflows/ci.yml`](/.github/workflows/ci.yml) posts the required
`validate` commit status. When triggered via **`/test`**, it runs:

1. Linear migration validation and linear baseline 0003 verification
2. DB init sync (`make check_k8s_postgres_init_sync`) and bootstrap init contract check
3. Runtime `CREATE EXTENSION` guard
4. `npm ci` (with retry), build packages, lint (includes type-check), build apps, i18n validate

Tests are skipped in this workflow. Before merge, run `make test_deps`, then
`npm run test:unit`, `npm run test:e2e:api`, and `make e2e_test_report`.

## Local Enforcement

In addition to GitHub-hosted enforcement, local hooks can block risky pushes:

- pre-push: block a push of `main`, `develop`, `staging`, or `master`, including a refspec
  from another checkout. A push that only updates tags is allowed. The refspec check uses
  `org-shared/llm/hooks/pre-push-protected.sh`.
- pre-push: validate branch naming conventions (feature/_, fix/_, chore/_, docs/_, hotfix/_, release/_, llm/\_)

A defect uses `fix/`. `bug/` is not a type. Rename `bug/<slug>` to `fix/<slug>` before the push.

See `scripts/git-hooks/` for implementation details.

## Vendor-Specific Note

This document is **GitHub-specific** (Rulesets, Branch protection, required
status checks, and `/test` comment-triggered workflow behavior).

If you fork this project to another git hosting platform (GitLab, Gitea,
Bitbucket, etc.), configure equivalent controls using that platform's native
protected-branch and required-pipeline/check features.
