**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

# Type assertions: MetaBoost management API

Uncomment only the block in `eslint.config.mjs` titled "Type assertions: MetaBoost management API".

That block matches:

- `apps/management-api/**/*.{ts,tsx}`

A dry-run of the rule on Dec 21, 2026 found 95 hits in this area. Replace assertions with types, guards, or narrowing. Keep `as const`.

Many hits are `req.body as SomeBody`. Read the body as `unknown`, then narrow. A small helper beside the controllers is fine when several handlers share the same field reads. Do not keep a body assertion behind a comment.

Tests that use `as unknown as` still count. Prefer a typed fixture or a narrower mock.

Delete that commented block once the rule is active and lint is clean for these files. Leave every other commented block in place.

Leave the shared guidance that still describes this rule. Delete that shared file only after Podverse and MetaBoost both have no commented block left for the same rule. That deletion is an org-shared change, not this pull request.

`as const` stays allowed.

## Verify

**Metaboost Root**

```bash
npm run lint
```
