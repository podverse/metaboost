# 13 — metaboost-signing version

**Branch:** `chore/refresh-signing`

## Goal

Explain the gap between this tree's `metaboost-signing` at `0.1.16` and the package
Podverse installs (`metaboost-signing@0.2.1`). Do not publish. Do not rewind the
package.

## Constraints

- No `npm publish`. The operator owns `publish-metaboost-signing.yml`.
- Do not edit `packages/metaboost-signing/package.json` while
  `chore/refresh-dependencies` is an open worktree. Plan 11 may edit dependency
  ranges in that file. A version-field change waits until that branch has merged.
- Do not rename the package to `@metaboost/signing`. Plan 04 fixes the doc phrase.
- No product behavior change in API signature unless you stop and ask. A version
  field change is not a behavior change. A source change to match published 0.2.1
  is a behavior question. Stop and report it.

## Starting points

- `packages/metaboost-signing/package.json` version `0.1.16`.
- This repo has no `metaboost-signing-v*` git tags. Recent history is version-bump
  commits through `chore: bump version to 0.1.16`.
- Podverse `apps/api/package.json` depends on `metaboost-signing@^0.2.1`.
- `metaboost-registry` is a different repository (app records and public keys). It is
  not the npm package. Do not mix them.

## Steps

1. Read `npm view metaboost-signing@0.2.1` (version, git head, dist tarball) and the
   local `package.json`.
2. Diff the published tarball's source against `packages/metaboost-signing/`, ignoring
   `version` and changelog noise. Do not commit the tarball.
3. Write the result in the PR body:
   - If the sources match aside from `version`, say so and stop. The version bump to
     `0.2.1` is a follow-up branch after the dependency worktree merges. Do not do it
     in parallel.
   - If this tree contains commits the published package lacks, list the files and
     stop. Do not bump.
   - If the published package contains source this tree lacks, list the files and
     stop. Do not copy them in until the operator says the published code is the
     intended tree.
4. Do not edit `release-notes-suggest.mdc`. Plan 04 owns that file.

## Files

None under the parallel-worktree rule, unless the operator has said the dependency
worktree will not run and step 3 is the version-only case. Then the only edit is
`"version": "0.2.1"` in `packages/metaboost-signing/package.json`.

## Out of scope

- Publishing
- Changing signing algorithms or headers
- Podverse's dependency range

## Verification

The PR body contains the diff result. Operator:

```bash
npm view metaboost-signing version
```

Expected published version is `0.2.1` or newer. The tree version is whatever step 3
decided, or still `0.1.16` if you stopped.
