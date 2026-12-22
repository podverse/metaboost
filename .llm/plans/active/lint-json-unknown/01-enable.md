**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

# Parse JSON as unknown

Assign `JSON.parse` to `unknown`. Narrow with a guard before reading fields. Keep `as const`.

Do not add a new lint rule. Type-assertion lint stays as the type-assertion pull requests left it.

Re-scan `JSON.parse` in `apps/` and `packages/` before editing. Known sites on Dec 21, 2026:

- `packages/ui/src/lib/settingsCookie.ts`
- `packages/metaboost-signing/src/consumer-example.fixtures.test.ts`
- `apps/web/src/lib/auth-user.ts`
- `apps/management-web/src/lib/server-auth.ts`
- `packages/helpers-i18n/src/backend/load.ts`
- `packages/helpers-requests/src/request.ts`

Skip a file that already parses as `unknown` and narrows. `apps/web/src/lib/auth-user.ts` already has `isObjectRecord`; reuse that shape rather than adding a second local guard in the same file.

Add or update a unit test when a parser's failure path changes.

## Verify

**Metaboost Root**

```bash
npm run lint
```
