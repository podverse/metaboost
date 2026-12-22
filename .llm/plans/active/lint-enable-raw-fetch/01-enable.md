**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

# Enable the raw-fetch lint rule

Uncomment the "Raw fetch()" block in `eslint.config.mjs`.

The block ignores `packages/helpers-requests/src/request.ts`. Keep that ignore.

`eslint.config.mjs` mentions `fetch(` in a comment. That is not a call site.

Classify each file before editing it. A wrapper that is the shared helper stays ignored. A caller switches to the shared helper.

`apps/api/src/lib/rss-safe-fetch.ts` is the RSS outbound helper. It checks the destination, follows redirects by hand, and is not a MetaBoost API client. Ignore that file, the same way Podverse ignores `fetchWithTimeout.ts`.

Web and management-web callers of this repo's APIs switch to `@metaboost/helpers-requests`. Prefer an existing helper in that package when one already covers the path.

Server outbound calls to a third party (`exchangeRates.ts`, `registryApps.ts`) are not MetaBoost API clients. Add one timeout helper in this repo and route those calls through it, then ignore the helper file. Do not leave those call sites on raw `fetch`.

Call sites from an ESLint dry-run on Dec 21, 2026:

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
- `apps/api/src/lib/rss-safe-fetch.ts`
- `apps/web/src/app/(main)/bucket/[id]/BucketMessagesPanel.tsx`
- `apps/web/src/app/(main)/bucket/[id]/messages/BucketMessagesPageClient.tsx`
- `packages/helpers-requests/src/request.ts` (keep ignored)

`apps/api/src/controllers/bucketsController.ts` no longer calls `fetch`. Re-scan before editing.

Delete the commented block once the rule is on and lint is clean. Leave every other commented block in place.

Leave any fetch guidance in place until Podverse and MetaBoost both have this rule on.

## Verify

**Metaboost Root**

```bash
npm run lint
```
