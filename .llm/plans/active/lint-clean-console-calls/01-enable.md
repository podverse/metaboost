# Clean console.log, console.info, and console.debug

`no-console` is already `warn`, and lint uses `--max-warnings 0`, so `console.log`, `console.info`, and `console.debug` already fail in trees ESLint checks. `console.warn` and `console.error` stay allowed. Do not change that allowlist. Do not add a new rule.

Switch the calls below to the repo logger, or to `console.warn` / `console.error` when the call is an intentional diagnostic. This list is a Dec 12, 2026 source scan of `apps/**/src` and `packages/**/src`. Re-scan before editing, and skip a file ESLint does not check.

- `packages/helpers/src/startup/validation.ts` (12)
- `apps/management-web/sidecar/src/server.ts` (3)
- `apps/web/sidecar/src/server.ts` (3)

## Verify

**Metaboost Root**

```bash
npm run lint
```
