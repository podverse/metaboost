**Cursor model:** Cursor Grok 4.7 · **Reasoning:** medium

# Clean console.log, console.info, and console.debug

`no-console` is already `warn`, and lint uses `--max-warnings 0`, so `console.log`, `console.info`, and `console.debug` already fail in trees ESLint checks. `console.warn` and `console.error` stay allowed. Do not change that allowlist. Do not add a new rule.

The remaining calls sit behind `eslint-disable no-console`. Switch them to the repo logger, or to `console.warn` / `console.error` when the call is an intentional diagnostic. Then remove the disable comment when the file no longer needs it. This list is a Dec 21, 2026 source scan. Re-scan before editing, and skip a file ESLint does not check.

- `packages/helpers/src/startup/validation.ts` (12)
- `apps/management-web/sidecar/src/server.ts` (3)
- `apps/web/sidecar/src/server.ts` (3)
- `apps/web/scripts/validate-env.ts` (3)
- `apps/management-web/scripts/validate-env.ts` (3)

CLI scripts under `infra/` that already disable `no-console` with a justification stay as they are.

## Verify

**Metaboost Root**

```bash
npm run lint
```
