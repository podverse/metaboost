# 11 — Dependency alignment

**Branch:** `chore/refresh-dependencies`
**Runs after:** plans 09 and 10 in this same worktree.

## Goal

Bring shared libraries up to the majors and floors Podverse already uses, where this
repo is behind. Behavior stays the same. This plan ends with one lockfile refresh.

## Constraints

- Do not change the `typeorm` or `rate-limit-redis` ranges set in plans 09 and 10.
- Do not add `@dotenvx/dotenvx`.
- Do not swap ESLint plugins, Prettier plugins, or Storybook major versions.
- Do not copy Podverse's `overrides` block here. Plan 12 does that after the lockfile
  exists and `npm audit` has been read.
- Do not bump a package this repo does not already depend on.
- If a major needs a behavior change to compile (not a type or import change), stop
  on that package, leave it at the current range, and record why. Continue the others.
- One lockfile refresh at the end, run by the operator. Do not run it between packages.

## Ranges to re-read before editing

Podverse is the floor. Use the range in Podverse's manifest on the day you edit, not
the numbers below if they have moved.

| Package | This repo today | Podverse apps today | Notes |
| --- | --- | --- | --- |
| vitest | 4.x | `^5.1.1` | Every workspace that declares vitest. Config and reporter API only. |
| ioredis | `^5.10.1` in `packages/helpers-valkey` | `^6.0.0` | Call sites must keep Valkey commands and key names. |
| nanoid | `^5.1.15` in `packages/helpers` | `^6.0.1` | ID shape and length stay. Watch default vs named import. |
| dotenv | 16 and 17 across apps and tools | `^18.0.10` on web surfaces | Bump the `dotenv` package. Do not switch APIs onto dotenvx. |
| express | `^5.1.0` | `^5.3.0` | Same major. |
| joi | `^18.2.9` | `^18.3.2` | Same major. |
| next | `^16.3.5` | `^16.4.5` | Same major. |
| react / react-dom | `^19.2.5` | `^19.3.1` | Same major. |
| express-rate-limit | `^8.7.0` | `^8.7.5` | Same major. Peer of rate-limit-redis 5. |

Leave TypeScript and ESLint majors alone. This repo is not behind on those.

## Steps

1. Re-read the Podverse manifests and changelogs for vitest 5, ioredis 6, nanoid 6,
   and dotenv 18.
2. Update ranges.
3. Fix compile and test-config breaks. Keep test names and assertions.
4. Stop and tell the operator to run, from this worktree:

```bash
./scripts/development/update-lockfile-linux.sh
```

5. Do not start plan 12. That waits for a rebase onto `develop` after plan 08 merges.

## Files

- Workspace `package.json` files that declare the packages in the table
- Vitest config files if vitest 5 requires it
- Import sites for nanoid and ioredis if the major requires it
- `package-lock.json` only as produced by the operator's script

## Out of scope

- Root `overrides` (plan 12)
- `engines` (plan 08)
- `packages/metaboost-signing` version field (plan 13). You may bump a dependency
  inside that package if it declares one of the packages in the table. Do not change
  its `"version"`.

## Verification

Operator, after the lockfile script, with test ports free:

```bash
npm ci
npm run build:packages
npm run lint
npm run test:unit
npm run test:e2e:api
```

Web E2E waits for the final cumulative run after plan 12, unless this plan changed
`apps/web` or `apps/management-web` runtime code. A vitest config change does not
require Playwright.
