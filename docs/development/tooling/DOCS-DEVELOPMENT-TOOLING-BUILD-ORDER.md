# Build order

Dependency-safe build order for a first-time or clean Metaboost build.

## Why order matters

Workspaces import other `@metaboost/*` packages through each package's `dist/*.d.ts`. If a
dependent package builds before that output exists, TypeScript reports `TS2307` (cannot find
module).

## Canonical sequence

`npm run build` from the repo root runs:

1. `npm run build:packages`
2. `npm run build:apps`

CI calls those two scripts separately. CI does not call root `build`.

There is no tools stage. `tools/generate-data` has its own `build` script and is not part of
root `build` or CI. Build it after packages when the CLI is needed:

```bash
npm run build -w @metaboost/generate-data
```

`packages/ui` has no `build` script. Apps compile it from source.

## Stage details

### Packages

`build:packages` runs `scripts/ci/run-workspaces.mjs`, one workspace at a time, in this order:

1. `@metaboost/helpers`
2. `@metaboost/helpers-currency`
3. `@metaboost/helpers-backend-api`
4. `@metaboost/helpers-requests`
5. `@metaboost/helpers-valkey`
6. `metaboost-signing`
7. `@metaboost/rss-parser`
8. `@metaboost/orm`
9. `@metaboost/management-orm`
10. `@metaboost/helpers-i18n`

The list uses package names. An npm path filter such as `apps/web` also selects nested
workspaces (`apps/web/sidecar`).

### Apps

`build:apps` uses the same runner, in this order:

1. `@metaboost/api`
2. `@metaboost/management-api`
3. `@metaboost/web`
4. `@metaboost/web-sidecar`
5. `@metaboost/management-web`
6. `@metaboost/management-web-sidecar`

## Lint and type-check read package builds

Workspace type-check resolves `@metaboost/*` to each package's `dist/`. `npm run lint` and
`npm run lint:fix` check every `build:packages` package. Composite or incremental builds use
`tsc --build --dry`. The rest compare file times under `src/` and `dist/`. When one is out of
date they skip type-check, list the packages, and ask for `npm run build:packages`.

`npm run lint:build:fix` is the one-command path inside the Linux `org-sandbox` container. It
installs root deps when they are missing or older than `package-lock.json`, runs that build, then
runs `lint:fix`. The install check lives in `scripts/dev/deps-ensure.sh` and uses `npm ci`, so the
lockfile is not rewritten. CI runs `build:packages` before lint.

## Commands

```bash
npm run build
npm run build:packages
npm run lint:build:fix
npm run build:apps
```

## When this changes

Update root `package.json` (`build`, `build:packages`, `build:apps`) and this document in the
same change. Do not switch root `build` to `npm run build --workspaces`. That runs workspace
builds without this order.
