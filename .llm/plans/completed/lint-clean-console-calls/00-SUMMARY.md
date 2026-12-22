# Clean console.log, console.info, and console.debug

This directory is one pull request. Do not combine it with another directory under `.llm/plans/active/` whose name starts with `lint-`.

Start from `develop` after https://github.com/podverse/metaboost/pull/143 has merged. Read the branch-naming skill, then use a new branch. Do not continue `llm/org-agent-efficiency`. Do not file a GitHub issue.

`no-console` is already `warn`, and lint uses `--max-warnings 0`, so `console.log`, `console.info`, and `console.debug` already fail in trees ESLint checks. `console.warn` and `console.error` stay allowed. Do not change that allowlist. Do not add a new rule.

The remaining calls sit behind `eslint-disable no-console`. Switch them to the repo logger, or to `console.warn` / `console.error` when the call is an intentional diagnostic. Then remove the disable comment when the file no longer needs it. Re-scan before editing.

- `packages/helpers/src/startup/validation.ts`
- `apps/management-web/sidecar/src/server.ts`
- `apps/web/sidecar/src/server.ts`
- `apps/web/scripts/validate-env.ts`
- `apps/management-web/scripts/validate-env.ts`
