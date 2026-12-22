**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

# Type assertions: MetaBoost web

Uncomment only the block in `eslint.config.mjs` titled "Type assertions: MetaBoost web".

That block matches:

- `apps/web/**/*.{ts,tsx}`

A dry-run of the rule on Dec 21, 2026 found 38 hits in this area. Replace assertions with types, guards, or narrowing. Keep `as const`.

`apps/web/src/lib/auth-user.ts` already narrows with `isObjectRecord`. Follow that pattern for cookie and JSON readers in this app.

Delete that commented block once the rule is active and lint is clean for these files. Leave every other commented block in place.

Leave the shared guidance that still describes this rule. Delete that shared file only after Podverse and MetaBoost both have no commented block left for the same rule. That deletion is an org-shared change, not this pull request.

`as const` stays allowed.

## Verify

**Metaboost Root**

```bash
npm run lint
```
