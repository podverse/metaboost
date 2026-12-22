**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

# Type assertions: MetaBoost packages

Uncomment only the block in `eslint.config.mjs` titled "Type assertions: MetaBoost packages".

That block matches:

- `packages/**/*.{ts,tsx}`

A dry-run of the rule on Dec 21, 2026 found 63 hits in this area. Replace assertions with types, guards, or narrowing. Keep `as const`.

`packages/helpers-requests/src/request.ts` asserts JSON error fields and `data as T`. Narrow the error object with guards. For success data, keep the generic at the call site only after the helper returns `unknown`, or parse with a caller-supplied guard. Do not leave `data as T`.

`packages/helpers-i18n/src/backend/load.ts` asserts `JSON.parse` as `Record<string, unknown>`. Parse as `unknown` and narrow.

Delete that commented block once the rule is active and lint is clean for these files. Leave every other commented block in place.

Leave the shared guidance that still describes this rule. Delete that shared file only after Podverse and MetaBoost both have no commented block left for the same rule. That deletion is an org-shared change, not this pull request.

`as const` stays allowed.

## Verify

**Metaboost Root**

```bash
npm run lint
```
