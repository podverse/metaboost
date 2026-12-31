# Release scratchpad

Agents append unreleased change fragments to one file per branch in this directory. The file
name is the branch name with `/` replaced by `-`, plus `.md`
(`feature/play-start-spinner` → `feature-play-start-spinner.md`). Later commits on the same
branch append. Do not edit another branch's file, and do not edit this README.

Write fragments in the structured format used by the deterministic stitcher. The
authoritative schema is in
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
  `100` (lower sorts first), `audiences` is comma-separated `github`/`web`/`mobile`/`none`
  (MetaBoost supports `github` only), and `category` is `added`, `changed`, `fixed`,
  `security`, `operator`, or `removed` (default `changed`).
- A fragment may hold multiple `##` entries, or one implicit entry when no `##` heading is
  present. Entry metadata lines `Order:`, `Audiences:`, and `Category:` override the file
  defaults.
- Plain `- ` bullets target the entry's default `audiences`. `### GitHub` sections target
  exactly `github` and override the default audience for that entry; mixing sections with
  plain bullets still requires a non-`none` default audience. `Audiences: none` with no
  sections is internal-only: consumed and reported without writing a note.
- Existing bullets in `release-notes/X.Y.Z.md` are preserved first; new bullets are appended
  in deterministic `(order, category, fragment path, document order)` order and exact
  duplicates are skipped. The MetaBoost GitHub note allows at most 6 bullets, and
  `release-notes/X.Y.Z.md` must exist and be non-empty after stitching. Over-limit or missing
  results fail clearly before anything is written or deleted.
- On success the stitcher writes `release-notes/X.Y.Z.md`, then deletes consumed fragments
  while keeping this README. On any failure nothing is written or deleted.
- Legacy free-form fragments (no structured frontmatter) and a non-empty leftover
  `release-notes/scratchpad.md` fail with an actionable message. Convert them to structured
  fragments, or use the manual **abcreleasenotes** / operator `prepare-notes` +
  `--notes-worktree` fallback. The stitcher never invents note text from free-form entries.

The operator-only alpha deploy script `org-shared/scripts/alpha-deploy/run-alpha-deploy.sh`
runs the stitcher automatically during `ship` for clear products with structured fragments
and no legacy/invalid fragments; see
[org-shared ALPHA-DEPLOY.md](/org-shared/docs/ALPHA-DEPLOY.md). `prepare-notes` plus
`--notes-worktree` selects the manual fallback. Agents never run the deploy/ship script; hand
off to the operator. **abcreleasenotes** remains the manual fallback.

The staging sync refuses while any entry file remains.
