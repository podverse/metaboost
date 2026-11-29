# 09 — rate-limit-redis 5

**Branch:** `chore/refresh-dependencies`
**Runs after:** nothing inside this worktree. First of 09 → 10 → 11.
**Supersedes:** https://github.com/podverse/metaboost/pull/45

## Goal

Take `rate-limit-redis` from `^4.3.1` to `^5.0.0` in both APIs. Leave rate-limit
behavior the same.

## Constraints

- Do not merge PR 45. It only bumps the manifest and the lockfile.
- Do not refresh `package-lock.json` in this plan. Plan 11's operator step refreshes
  once for 09–11.
- Do not bump `express-rate-limit`, `ioredis`, or `typeorm` here.
- Podverse does not use this package (in-memory `express-rate-limit` only). Do not
  remove the Valkey store to match Podverse. The store is this product's behavior.
- No change to limits, prefixes, or when the store is enabled
  (`API_AUTH_RATE_LIMIT_USE_KEYVALDB`, `MANAGEMENT_API_AUTH_RATE_LIMIT_USE_KEYVALDB`).

## Starting points

- Declared in `apps/api/package.json` and `apps/management-api/package.json`.
- Constructed in `apps/api/src/middleware/rateLimit.ts` and
  `apps/management-api/src/middleware/rateLimit.ts` as
  `new RedisStore({ prefix, sendCommand })` on an ioredis client from
  `createValkeyRedisClient()` in `packages/helpers-valkey`.
- `express-rate-limit` is `^8.7.0` in `packages/helpers-backend-api`. The 5.0.0 peer
  floor is `express-rate-limit` `>= 8.5.0`. That floor is already met.
- The 5.0.0 note worth confirming in the changelog: a failed initial script upload
  no longer becomes an uncaught rejection. Confirm `sendCommand` and `prefix` still
  exist before you keep the call sites unchanged.

## Steps

1. Read the 5.0.0 changelog and the two middleware files.
2. Set both dependency ranges to `^5.0.0`.
3. Change the call sites only if the changelog or the installed types require it.
   Behavior of the limiters stays the same.
4. If API integration tests construct `RedisStore`, update them for the types only.

## Files

- `apps/api/package.json`
- `apps/management-api/package.json`
- `apps/api/src/middleware/rateLimit.ts`
- `apps/management-api/src/middleware/rateLimit.ts`
- Tests that import `rate-limit-redis`, if any

## Out of scope

- `package-lock.json` until the operator runs the lockfile script after plan 11
- ioredis 6 (plan 11)

## Verification

After plan 11's lockfile refresh, operator:

```bash
npm run test:e2e:api
```

`make test_deps` must already be up, and no other checkout may be using ports 5632
and 6579.
