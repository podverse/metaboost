# GitHub Repository Setup

One-time configuration steps for this repository. Aligns with the workflows and conventions in [GITFLOW.md](/docs/GITFLOW.md), [BRANCH-PROTECTION.md](BRANCH-PROTECTION.md), and [GITHUB-LABELS.md](GITHUB-LABELS.md).

## 1. Issue Templates

When opening a new issue, GitHub shows templates from `.github/ISSUE_TEMPLATE/` so contributors can choose Bug Report, Feature Request, Technical Improvement, Documentation, Infrastructure, or Question. Each template applies the matching label (`bug`, `enhancement`, `technical-improvement`, `docs`, `infra`, `question`). No setup required; templates are used automatically. To add or edit templates, see [GitHub’s issue template docs](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/configuring-issue-templates-for-your-repository).

## 2. Labels

Create or update labels from a sibling org-shared checkout:

```bash
gh auth login
../org-shared/labels/sync-labels.sh --repo podverse/metaboost
../org-shared/labels/sync-labels.sh --apply --repo podverse/metaboost
```

The script creates and updates labels. It lists labels that are not in the org list and does not
delete them. See [GITHUB-LABELS.md](GITHUB-LABELS.md) for who applies each label in this repo, and
[scripts/github/SCRIPTS-GITHUB.md](/scripts/github/SCRIPTS-GITHUB.md) for the sync command.

## 3. Default Branch

Set the default branch to **develop** so PRs and CI behave as documented:

- GitHub repo → Settings → General → Default branch → Switch to `develop` (create the branch first if needed)

## 4. Branch Protection / Rulesets

Use **Rulesets** as the enforcement layer (GitHub Settings -> Rules -> Rulesets).

Baseline target:

- Active ruleset `develop-protection`
- Refs: `develop` (and optionally `main`, `alpha` for release flows)
- Required status check: `validate` (from `.github/workflows/ci.yml`)
- PR review requirements and anti-force-push controls per
  [BRANCH-PROTECTION.md](BRANCH-PROTECTION.md)
- Bypass actors: teams `admins` and `reviewers` in `always` mode (for maintainer
  emergency/operations merge paths)

Ensure there is no overlapping rule under Settings -> Branches for the same ref
set; keep a single enforcement source to avoid double-gating drift.

## 5. GitHub App secrets

No workflow in this repo needs a GitHub App token. Optional notes under `.llm/history/` stay
where contributors leave them. A retired description of the older session-logging workflow is in
[LLM-HISTORY-WORKFLOW-ARCHIVE.md](/docs/development/llm/LLM-HISTORY-WORKFLOW-ARCHIVE.md).

## 6. Dependency updates (Renovate)

Renovate is configured in [`renovate.json`](/renovate.json) and opens PRs for npm, Docker,
Kubernetes, and GitHub Actions updates. Schedule, grouping, and Node LTS policy (≥ 24 only) are
described in [RENOVATE.md](RENOVATE.md). Turn on Issues for the repository, because the
Dependency Dashboard is an issue. Ensure the `dependencies` label exists (section 2) so Renovate
can apply it.

## 7. Scheduled automation

| Workflow                                                                                      | Schedule / trigger       | Notes                                                                                                                                        |
| --------------------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| [vulnerability-scanner.yml](/.github/workflows/vulnerability-scanner.yml)                     | Twice daily UTC + manual | Fails on moderate+ audit findings; may open labeled security issues. See [NPM-AUDIT-ALLOWLIST.md](/docs/development/NPM-AUDIT-ALLOWLIST.md). |
| [metaboost-infra-alpha-contracts.yml](/.github/workflows/metaboost-infra-alpha-contracts.yml) | Manual / repo-specific   | GitOps alpha pin contract validation                                                                                                         |

When editing workflows, follow [.cursor/rules/github-actions-yaml.mdc](/.cursor/rules/github-actions-yaml.mdc).

## Vendor-Specific Note

This setup guide is GitHub-specific. If your fork is hosted on another platform,
map these controls to that provider's equivalents (protected branches, required
checks/pipelines, and reviewer requirements).
