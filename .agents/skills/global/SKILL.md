---
name: metaboost-global-patterns
description: Use when writing TypeScript exports, catch blocks, component props, or inline styles, or when a test would assert rate limits.
version: 1.2.0
---

# Global patterns

## TypeScript

- Extend `tsconfig.base.json` in apps. Use ESM (NodeNext). Avoid type assertions (`as`) when a
  better approach exists.
- Prefer named exports. Next.js `page` defaults are the exception. See **prefer-named-exports**.

## Code quality

- Tokens for `*.scss` and `*.css` live under `packages/ui/src/styles/`.
- Component directories under `packages/ui/src/components/` are lowercase. See
  **path-casing-imports**.
- Semicolons in JS/TS.
- Do not re-export a symbol from app code when a shared package already exports it. Import from
  the canonical package.
- If a catch does not use the error, write `catch { ... }` and put a comment in the block when
  the catch swallows the error. See **catch-unused-error**.
- Remove unused props and variables. Do not keep them as `_unused`. See
  **avoid-unused-props-vars**.
- Do not pass `undefined` explicitly to components. `null` means unset. Check an optional string
  with a falsy check.
- Do not use `style={{ ... }}` for layout or appearance. Use a CSS class.

## Rate-limit tests

Do not add tests that assert rate-limit behavior, such as a 429 after N requests. Rate limiting
is disabled in test. See **api-testing**.

## Verification commands

Suggest the smallest command that can verify the behavior. Prefer one file or one spec before a
suite. See **response-ending-make-verify**.
