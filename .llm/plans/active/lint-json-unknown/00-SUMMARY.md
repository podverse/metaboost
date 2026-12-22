# Parse JSON as unknown

This directory is one pull request. Do not combine it with another directory under `.llm/plans/active/` whose name starts with `lint-`.

Start from `develop` after every MetaBoost type-assertion lint directory is on `develop`. Read the branch-naming skill, then use a new branch. Do not file a GitHub issue.

Podverse did this after enabling type-assertion lint: generic JSON helpers return `unknown`, and readers narrow before use. Type-assertion lint does not catch every `JSON.parse` that TypeScript still treats as `any`.

Re-scan `JSON.parse` in `apps/` and `packages/` before editing. Known sites on Dec 21, 2026:

- `packages/ui/src/lib/settingsCookie.ts`
- `packages/metaboost-signing/src/consumer-example.fixtures.test.ts`
- `apps/web/src/lib/auth-user.ts`
- `apps/management-web/src/lib/server-auth.ts`
- `packages/helpers-i18n/src/backend/load.ts`
- `packages/helpers-requests/src/request.ts`

Some of those files will already have been narrowed by the type-assertion pull requests. Change a file only when `JSON.parse` is still used as a typed value without a guard.
