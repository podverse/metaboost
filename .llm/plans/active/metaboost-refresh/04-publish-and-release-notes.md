# 04 — Publish gates and release notes

**Branch:** `chore/refresh-publish`

## Goal

Align publish workflows with Podverse's gates and pin style, and adopt the scratchpad
release-note flow unless the operator already rejected it.

## Constraints

- Do not change which images are built, the tag scheme, or the promotion path
  (`develop` → `staging` → `main`).
- Do not add `publish-base-images`, workers, or prometheus.
- Do not publish npm or push tags.
- `publish-metaboost-signing.yml` gets action pins only. Plan 13 owns the package version.
- The package name is `metaboost-signing`, not `@metaboost/signing`. Fix that phrase in
  `release-notes-suggest.mdc`.

## Default

Adopt the scratchpad. If the operator said to keep tag-derived notes, do only the audit
gate, the action pins, and the package-name phrase. Skip the scratchpad files and say
that in the PR body.

## Authority

- Podverse `.github/workflows/publish-staging.yml` and `publish-main.yml` for gates and
  action SHAs, not for the image matrix.
- Podverse `scripts/publish/require-release-notes.sh`,
  `scripts/publish/require-empty-release-scratchpad.sh`, and
  `.cursor/rules/release-notes-scratchpad.mdc`.
- Podverse `.cursor/skills/abcreleasenotes/SKILL.md`.
- This repo's `scripts/lib/check-audit-gate.sh` and
  `docs/development/NPM-AUDIT-ALLOWLIST.md`.
- This repo's `scripts/publish/bump-version.sh`, `sync-develop-to-staging.sh`, and
  `sync-staging-to-main.sh` already call `check-audit-gate.sh`. The workflows do not.

## Steps

1. Read both repos' publish workflows. Note MetaBoost's single `promote-and-release` job
   versus Podverse's `promote`, `verify-published-tags`, and `create-release`.
2. Call `scripts/lib/check-audit-gate.sh` from the staging validate job the way Podverse
   does, with this repo's allowlist file. Remove the bare `npm audit --omit=dev` in that
   job if the gate replaces it. Do not weaken the allowlist.
3. Add a release-notes requirement to staging validate and to main promotion, adapted
   from Podverse's scripts. No mobile script.
4. Pin docker and checkout actions to Podverse's SHAs where the action name matches.
   Read the SHAs from Podverse. Do not invent them. Apply the same pins in
   `publish-metaboost-signing.yml` without changing its tag pattern or registry.
5. Split main's promote and release into separate jobs only when you can do it without
   changing what gets pushed to GHCR. If the split would change promotion semantics,
   keep one job and record why.
6. Scratchpad default:
   - Add `release-notes/scratchpad.md` with a one-line description of the file, no
     product entries.
   - Add `.cursor/rules/release-notes-scratchpad.mdc` adapted from Podverse. Drop mobile,
     store, and v4 paragraphs. Staging sync refuses while the file has entries. Point at
     an `abcreleasenotes` skill instead of a Podverse path.
   - Add `.cursor/skills/abcreleasenotes/SKILL.md` adapted from Podverse. Audiences are
     web, management-web, api, management-api, and `metaboost-signing`. No store notes.
   - Update `release-notes-suggest.mdc` so it matches the scratchpad rule and the
     correct package name. One system, not two conflicting instructions.
   - Wire `require-empty-release-scratchpad.sh` into the staging sync script so a
     non-empty scratchpad stops promotion. Match Podverse's failure message style.

## Files

- `.github/workflows/publish-staging.yml`
- `.github/workflows/publish-main.yml`
- `.github/workflows/publish-metaboost-signing.yml` (pins only)
- `scripts/publish/*` new or edited gate scripts
- `scripts/publish/sync-develop-to-staging.sh` if the scratchpad gate belongs there
- `.cursor/rules/release-notes-suggest.mdc`
- `.cursor/rules/release-notes-scratchpad.mdc`
- `.cursor/skills/abcreleasenotes/SKILL.md`
- `release-notes/scratchpad.md`

## Out of scope

- Root `package.json` overrides (plan 12)
- Version bumps
- Image Dockerfiles

## Verification

Operator: read the workflow diff against a Podverse publish run's job graph and confirm
image names in the matrix are unchanged.

```bash
git diff -- .github/workflows/publish-staging.yml .github/workflows/publish-main.yml
```
