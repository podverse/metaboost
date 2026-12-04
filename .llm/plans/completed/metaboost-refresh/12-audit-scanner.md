# 12 — Audit overrides and vulnerability scanner

**Branch:** `chore/refresh-dependencies`
**Runs after:** plan 11's lockfile is in the tree, `chore/refresh-root-scripts` is on
`develop`, and this branch is rebased onto `develop`.

## Goal

Make the scheduled vulnerability scanner pass the way Podverse's does: real overrides
for advisories that are transitive, documented allowlist entries where the policy
already allows them, and action pins. Do not hide a direct dependency advisory that
has a fixed release you can bump.

## Constraints

- Follow `docs/development/NPM-AUDIT-ALLOWLIST.md` and `scripts/lib/check-audit-gate.sh`.
  Do not add an allowlist entry the doc forbids.
- Copy a Podverse override only when this repo's tree actually installs that package
  and the audit names it. Do not paste Podverse's whole override block (it includes
  stacks this repo may not ship, such as `sharp` and `fast-xml-parser`).
- Root `package.json` edits are the `overrides` key only. Plan 08 owns `scripts` and
  `engines`. Rebase before you touch the file.
- Do not bump application majors again. A patch or minor of a package plan 11 already
  moved is fine when the audit points at it.
- Pin actions in `vulnerability-scanner.yml` to Podverse's SHAs for the same actions.
  Read the SHAs. Do not invent them. Do not change the cron, the fail-above-low rule,
  or the allowlist doc's meaning.

## Starting points

- `.github/workflows/vulnerability-scanner.yml` fails the `Fail if vulnerabilities above low`
  step. Recent scheduled runs on 2026-11-27 and 2026-11-28 failed. Podverse's matching
  workflow succeeded those days.
- This repo's root overrides today are `postcss` and `uuid` only.
- Publish workflows call the audit gate from plan 04. This plan does not edit those
  workflows. The overrides you add are what that gate and this scanner both see.

## Steps

1. Confirm the rebase includes plan 08's root `package.json` script edits.
2. From this worktree, the operator runs (or you run, if the worktree already has
   `node_modules` from `npm ci`):

```bash
npm audit --omit=dev
```

3. Compare the advisory list with Podverse's overrides and with the allowlist doc.
4. Prefer, in order: bump to a fixed version in range, then an override of a
   transitive package, then an allowlist entry the doc permits. Record each choice
   in the PR body with the advisory id and the package name. No secret material.
5. If overrides changed, the operator runs:

```bash
./scripts/development/update-lockfile-linux.sh
```

6. Pin the scanner workflow's actions.

## Files

- `package.json` (`overrides` only)
- `package-lock.json` when the operator's script rewrites it
- `.github/workflows/vulnerability-scanner.yml`
- `docs/development/NPM-AUDIT-ALLOWLIST.md` only if an entry must be added under the
  existing policy

## Out of scope

- Turning the scanner off
- Publish workflow edits (plan 04)
- Product code

## Verification

Operator:

```bash
npm audit --omit=dev
```

The command should exit 0 at the scanner's threshold (nothing above `low`), or the PR
body should list the remaining advisories and the allowlist entries that cover them.
The scanner itself runs on its cron after the branch is on `develop`.
