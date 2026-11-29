# 06 — Complete Feature workflow

**Branch:** `chore/refresh-github-workflows`

## Goal

Stop the failing Complete Feature workflow, matching Podverse and the disabled history
scaffold.

## Default

Delete `.github/workflows/complete-feature.yml`.

If the operator already said to keep history moves, do not delete the file. Repair is
then: document the missing `APP_ID` and `APP_PRIVATE_KEY` secrets, pin
`actions/create-github-app-token` and `actions/checkout` to commit SHAs, and stop. Do
not invent secret values. Do not re-enable the scaffold in `scripts/start-feature.sh`
unless the operator asked for that too.

## Why the default is removal

- `scripts/start-feature.sh` says the LLM history scaffold is disabled and points at
  `docs/development/llm/LLM-HISTORY-WORKFLOW-ARCHIVE.md`.
- Podverse has no equivalent workflow.
- Current runs fail at `Generate GitHub App token` (`actions/create-github-app-token@v3`)
  in about 8 seconds.
- `.llm/history/active/` may still hold folders. This plan does not move or delete them.

## Constraints

- Do not delete or rewrite history markdown.
- Do not change branch protection.
- Do not print or commit secret material.

## Files

- `.github/workflows/complete-feature.yml` (delete under the default)

## Out of scope

- `scripts/start-feature.sh` except a one-line comment if it still claims the workflow
  moves history. Read it first. If it already says the scaffold is disabled, leave it.

## Verification

Operator:

```bash
rg -n "complete-feature|complete-history" .github docs scripts
```

Update a doc only when it tells the operator the workflow still runs. Do not revive the
archive doc into an active how-to.
