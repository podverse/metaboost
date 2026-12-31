# Release note destinations

One formal version (`X.Y.Z` from root `package.json`, suffix removed). Update
`release-notes/X.Y.Z.md` in place until that version ships. The next version starts a new
file. Do not copy the previous version forward.

**GitHub** — `release-notes/X.Y.Z.md`. At most six bullets. User-facing changes for web and
management-web come first, in plain words. Notes for api, management-api, and
`metaboost-signing` are technical: breaking changes, then added, changed, fixed, and short
operator steps. Each staging cut publishes this file as the `X.Y.Z-staging.N` prerelease
body. The production release uses the same file from the `staging` commit.
`sync-develop-to-staging.sh`, Publish (staging) validate, Publish (main), and
`sync-staging-to-main.sh` refuse when it is missing, empty, or uncommitted.

There are no store notes. This repo has no mobile app.

## Structured scratchpad fragments

Write structured fragments so the deterministic stitcher in
`org-shared/scripts/alpha-deploy/release_notes.py` can build `release-notes/X.Y.Z.md`. The
authoritative schema is
[ALPHA-DEPLOY.md](/org-shared/docs/ALPHA-DEPLOY.md#release-notes-fragment-format).

```markdown
---
order: 20
audiences: github
category: added
---

## Short title

- What changed for users, in enough detail to write the release note later

## Follow-up fix

Order: 30
Audiences: github
Category: fixed

### GitHub
- A GitHub-specific bullet overrides the default audience.

## Internal-only cleanup

Audiences: none
- Refactor with no shipped behavior.
```

- Frontmatter is required and its keys are optional: `order` is an integer defaulting to
  `100` (lower sorts first), `audiences` is comma-separated `github`, `web`, `mobile`, or
  `none` (MetaBoost supports `github` only), and `category` is `added`, `changed`, `fixed`,
  `security`, `operator`, or `removed` (default `changed`).
- A file may hold multiple `##` entries; a file with no `##` entry heading is one implicit
  entry. Entry metadata lines `Order:`, `Audiences:`, and `Category:` override the file
  defaults. Categories sort in the order listed above within the same `order` number.
- Plain `- ` bullets target the entry's default `audiences` (one entry can target multiple
  audiences with the same text). `### GitHub` (the only supported section for MetaBoost)
  targets exactly `github`; an entry that uses only sections ignores the default audiences.
  Bullets outside sections mixed with sections still require a non-`none` default audience.
  `Audiences: none` with no sections is internal-only: consumed and reported without writing
  a note.
- Existing bullets in `release-notes/X.Y.Z.md` are preserved first. New bullets are appended
  in deterministic `(order, category, fragment path, document order)` order; exact duplicate
  bullets are skipped. Limits are enforced, not truncated: MetaBoost GitHub allows at most
  6 bullets, and `release-notes/X.Y.Z.md` must exist and be non-empty after stitching.
  Over-limit or missing results fail clearly before any file is written or fragment deleted.
- On success the stitcher writes `release-notes/X.Y.Z.md`, then deletes consumed fragment
  files while leaving `release-notes/scratchpad/README.md` in place. On any failure nothing is
  written or deleted.
- Legacy/free-form fragments (no structured frontmatter) and a non-empty leftover
  `release-notes/scratchpad.md` fail with an actionable message. Convert them to structured
  fragments, or use the manual **abcreleasenotes** / operator `prepare-notes` +
  `--notes-worktree` fallback; the stitcher never invents note text from free-form entries.

The operator-only host script `org-shared/scripts/alpha-deploy/run-alpha-deploy.sh` runs the
stitcher automatically during `ship` for clear products that have structured fragments and no
legacy/invalid fragments. If a product has legacy/invalid fragments, or needs notes but has no
structured fragments, `ship` stops with the manual fallback command. Supplying
`--notes-worktree` uses the manual path and bypasses automatic stitching. Agents never run the
alpha deploy or ship script, staging sync, or alpha pin; hand off to the operator.

When the file exists, quote it. Otherwise run **abcreleasenotes**. With no entries it drafts
from the commits since the last staging tag of this version, or since the last formal tag
when there is none:

```bash
LAST_TAG="$(git tag --list --sort=-v:refname | rg '^[0-9]+\.[0-9]+\.[0-9]+(-staging\.[0-9]+)?$' | head -1)"
git log --no-merges --format='%s' "$LAST_TAG"..HEAD
```

Formal tags have no suffix (`0.1.15`). Prerelease tags (`0.1.16-staging.2`) mark intermediate
builds. Read the diff when a subject line is too vague. Never describe a change the commits
do not show. Leave out refactors, tests, tooling, CI, docs, and dependency bumps without a
visible effect.

For an npm publish of `metaboost-signing`, quote the signing bullets from that file when this
monorepo version is what is shipping. When the package publishes on its own tag, draft those
bullets from scratchpad entries whose surface is `metaboost-signing`.

Web and management-web notes are plain words, benefit first. API, management-api, and
metaboost-signing notes are technical. Put an unsaved draft in a fenced `text` block and say
it is a suggestion to edit before they commit it.
