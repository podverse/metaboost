# 10 — TypeORM 1.1

**Branch:** `chore/refresh-dependencies`
**Runs after:** plan 09 in this same worktree.
**Supersedes:** https://github.com/podverse/metaboost/pull/46

## Goal

Move `@metaboost/orm` and `@metaboost/management-orm` to TypeORM `^1.1.2`, matching
Podverse, and convert the call sites 1.0 removed. Queries and schema stay as they are.

PR 46 stops at 1.0.0 and does not convert call sites. Do not merge it.

## Constraints

- No schema change. Linear SQL under `infra/k8s/` stays the migration path.
  DataSources keep `synchronize: false` and do not gain TypeORM migration classes.
- Do not add `SnakeNamingStrategy`. This repo sets `name:` on columns. Podverse's
  naming strategy is a different schema convention.
- Do not add `findOptionsRelationsFromPaths` unless a call site builds relation paths
  dynamically. Static call sites become object literals in place.
- Do not change relation cardinality, nullability, or selected columns except where
  the object form is the same selection as the old string list.
- Tests keep their assertions. Update types and fixtures when the compiler requires it.
- Do not refresh the lockfile here. The operator does that once after plan 11.
- Target `^1.1.2`, not `1.0.0`. Re-read Podverse `packages/orm/package.json` and use
  its current range if it has moved past `^1.1.2`.

## Authority

- TypeORM upgrading guide: https://typeorm.io/docs/releases/1.0/upgrading-from-0.3
- Podverse `.cursor/skills/orm/SKILL.md` and the 1.0 upgrade that landed from
  `chore/typeorm-v1` (history commit subject `upgrade TypeORM to v1.0.0`).
- This repo's `packages/orm/src/data-source.ts` and
  `packages/management-orm/src/data-source.ts`.

## Starting points

Neither repo uses the removed globals `getRepository`, `getConnection`, or
`createConnection` as imports from `typeorm`. Both already construct `DataSource`.
`dataSource.getRepository(Entity)` stays valid.

String `relations` arrays to convert (then grep for more):

- `packages/orm/src/services/UserService.ts`
- `packages/orm/src/services/BucketService.ts`
- `packages/orm/src/services/UserTermsAcceptanceService.ts`
- `packages/orm/src/services/BucketAdminService.ts`
- `packages/orm/src/services/RefreshTokenService.ts`
- `packages/orm/src/services/VerificationTokenService.ts`
- `packages/orm/src/services/BucketAdminInvitationService.ts`
- `packages/management-orm/src/services/ManagementUserService.ts`

String `select` arrays:

- `packages/orm/src/services/GlobalBlockedAppService.ts`
- `packages/orm/src/services/BucketBlockedSenderService.ts`
- `packages/orm/src/services/BucketBlockedAppService.ts`
- `tools/generate-data/src/management/seed.ts`

Also search the upgrade guide's other removals and fix any you find:
`findOneById`, `Repository.findByIds`, `where` values of `null` or `undefined`
(1.0 throws), and empty `update` / `delete` criteria (1.1 throws). A column set to
`null` in an update payload is not a `where` criterion. Confirm before rewriting it.

`nullable: false` on `@Column` is not the relation-join change. Only relation
decorators with `nullable: false` change join type. Do not flip those to chase a
warning. If you find one, keep the SQL shape the tests expect and record it.

About 28 `@Entity` classes live in `packages/orm/src/entities` and 7 in
`packages/management-orm/src/entities`. No unit test file imports `typeorm` directly.
Integration tests reach it through the packages. Setup is
`apps/api/src/test/helpers/setup.ts` and
`apps/management-api/src/test/helpers/setup.ts`.

## Steps

1. Read the 1.0 and 1.1 upgrade notes and Podverse's orm skill section on find options.
2. Grep this repo for `relations:` and `select:` passed as arrays, and for the removed
   methods named above.
3. Convert call sites to object form.
4. Set `typeorm` to the Podverse range in both package manifests.
5. Fix compile errors in services, seeds, and tests. Do not "clean up" unrelated
   services.

## Files

- `packages/orm/package.json`
- `packages/management-orm/package.json`
- The service and seed files the grep finds
- Test files that fail type-check because of those signatures

## Out of scope

- `package-lock.json` (operator, after plan 11)
- Entity column renames
- Replacing repositories with QueryBuilder for style
- vitest, ioredis, nanoid, dotenv (plan 11)

## Verification

Operator, after the lockfile refresh that follows plan 11. One checkout, test ports
free:

```bash
npm run build:packages
npm run test:e2e:api
```

`make test_deps` first if Postgres and Valkey are not already up.
