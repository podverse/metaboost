# Enable the raw-fetch lint rule

This directory is one pull request. Do not combine it with another directory under `.llm/plans/active/` whose name starts with `lint-`.

Start from `develop` after https://github.com/podverse/metaboost/pull/143 has merged. Read the branch-naming skill, then use a new branch. Do not continue `llm/org-agent-efficiency`. Do not file a GitHub issue.

Uncomment the "Raw fetch()" block in `eslint.config.mjs`.

The block ignores `packages/helpers-requests/src/request.ts`. Keep that ignore.

`eslint.config.mjs` mentions `fetch(` in a comment. That is not a call site.

Classify each file before editing it. A wrapper that is the shared helper stays ignored. A caller switches to the shared helper. `apps/api/src/lib/rss-safe-fetch.ts` needs that classification.

Call sites found on Dec 12, 2026:

- `apps/management-api/src/lib/registryApps.ts` (4)
- `apps/web/src/app/(main)/bucket/[id]/BucketAdminsClient.tsx` (4)
- `apps/web/src/app/(main)/invite/[token]/InvitePageClient.tsx` (3)
- `apps/api/src/lib/exchangeRates.ts` (2)
- `apps/management-api/src/lib/exchangeRates.ts` (2)
- `apps/management-web/src/proxy.ts` (2)
- `apps/web/src/app/(main)/bucket/[id]/BucketRolesClient.tsx` (2)
- `apps/web/src/app/(main)/bucket/[id]/EditBucketAdminFormClient.tsx` (2)
- `apps/web/src/app/(main)/buckets/BucketForm.tsx` (2)
- `apps/web/src/proxy.ts` (2)
- `apps/api/src/controllers/bucketsController.ts`
- `apps/api/src/lib/rss-safe-fetch.ts`
- `apps/web/src/app/(main)/bucket/[id]/BucketMessagesPanel.tsx`
- `apps/web/src/app/(main)/bucket/[id]/messages/BucketMessagesPageClient.tsx`

Delete the commented block once the rule is on and lint is clean. Leave every other commented block in place.

Leave any fetch guidance in place until Podverse and MetaBoost both have this rule on.
