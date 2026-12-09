# metaboost-signing — distribution and releases

This document describes how the **`metaboost-signing`** npm package is published, versioned, and consumed. Implementation lives under [`packages/metaboost-signing/`](/packages/metaboost-signing).

## Install

From any backend project with access to the **public npm registry** (no GitHub authentication required):

```bash
npm install metaboost-signing
```

The package is published to **`https://registry.npmjs.org`**. Use a normal semver range in `package.json` (for example `^0.2.1`).

The library is released under the **MIT** license (see `LICENSE` in [`packages/metaboost-signing/`](/packages/metaboost-signing/LICENSE)), distinct from the AGPL-licensed Metaboost monorepo as a whole.

## Publishing (maintainers)

GitHub Actions publishes `metaboost-signing` with npm trusted publishing. The workflow file is
`.github/workflows/publish-metaboost-signing.yml`. npm accepts that file through OpenID Connect and
gives the job a short-lived token.

Register that file on the `metaboost-signing` package before the next publish. Leave
**Environment name** empty, and turn on **Allow npm publish**. The workflow does not run
`npm dist-tag`.

| Field                | Value                           |
| -------------------- | ------------------------------- |
| Publisher            | GitHub Actions                  |
| Organization or user | `podverse`                      |
| Repository           | `metaboost`                     |
| Workflow filename    | `publish-metaboost-signing.yml` |
| Environment name     | empty                           |
| Allow npm publish    | on                              |

A **404** on `PUT` means this workflow is not a publisher for the package, or **Allow npm publish**
is off.

**First publish:** `npm publish --access public` is only required for **scoped** packages; unscoped
public packages use the default. This repo’s workflow passes `--access public` for consistency and
does not change unscoped behavior.

**Local publish (manual):** From the monorepo root after `npm ci` and a successful build:

```bash
npm run build -w metaboost-signing
npm publish -w metaboost-signing --access public
```

Verify after release:

```bash
npm view metaboost-signing version
```

## Runtime requirements

- **Node.js** `>= 24.0.0` (aligned with the Metaboost monorepo `engines` policy).
- **Backend-only:** signing keys must stay on trusted servers; see the package README and [STANDARD-ENDPOINT-APP-SIGNING.md](./STANDARD-ENDPOINT-APP-SIGNING.md).

## v1 API stability (semver)

For **`metaboost-signing`**, semver applies to the **documented public exports** from the package entry point:

- `hashRequestBody`
- `createAssertionClaims`
- `signAppAssertion`
- `buildSignedRequestHeaders`
- `APP_ASSERTION_MAX_TTL_SECONDS`
- Types exported for the above where applicable

**Patch** releases: bug fixes and internal changes that do not alter the intended behavior of those exports.

**Minor** releases: backward-compatible additions (new optional parameters, new exports).

**Major** releases: breaking changes to any of the above (removed exports, changed required parameters, changed claim or header semantics). Consumers should follow GitHub tags (`metaboost-signing-v*`) and `npm view metaboost-signing versions`.

## Deprecation and breaking changes

- Breaking changes ship only in **major** versions; announce breaking API changes in the package README or GitHub release notes when practical.
- Deprecated APIs (if any) may be documented in the README and removed in the next major version after a reasonable deprecation window when practical.

## Release process (maintainers)

Semantic versioning:

1. Update **`packages/metaboost-signing/package.json`** `version` (semver).
2. Commit and push to the default branch.
3. Create an annotated git tag **`metaboost-signing-vX.Y.Z`** pointing at the commit that contains the version bump (tag must match the package version).
4. Push the tag; the **Publish metaboost-signing** GitHub Actions workflow runs `npm publish` for that workspace.

The trusted publisher in the table above must already be saved on npm. The workflow does not read
`NPM_TOKEN`.

Manual runs: the workflow also supports **`workflow_dispatch`** with an optional **dry run** (`npm publish --dry-run`).

## Rollback for consumers

If a release is bad, **pin** the last known good version in `package.json` and reinstall:

```bash
npm install metaboost-signing@<previous-version>
```

Commit the updated lockfile. This is the primary consumer rollback path.

## Rollback for publishers (npm)

npm allows **`npm unpublish`** only under [strict conditions](https://docs.npmjs.com/policies/unpublish) (time window, download counts, etc.). Prefer **shipping a forward fix** (e.g. `X.Y.Z+1`) when unpublish is not available. Document incidents in GitHub release notes or the package README when a version must not be used.
