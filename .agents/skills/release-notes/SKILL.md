---
name: release-notes
description: Read when giving a release or publish step; append a scratchpad fragment and quote release notes.
---

# Release notes

A shipped change gets a fragment in this branch's file under `release-notes/scratchpad/`,
committed with the change. The file name is the branch name with `/` replaced by `-`, plus
`.md`. Later commits on the same branch append. Do not edit another branch's file, and do
not edit `release-notes/scratchpad/README.md` or `release-notes/scratchpad.md`.

Write fragments in the structured format documented in
`org-shared/docs/ALPHA-DEPLOY.md#release-notes-fragment-format` and
[reference.md](reference.md) so the operator's deterministic stitcher can build
`release-notes/X.Y.Z.md` during an alpha deploy. The stitcher fails on legacy free-form
fragments; **abcreleasenotes** remains the manual fallback.

## What gets a fragment

A change to a shipped surface: a feature, a fix, user-visible copy, an API request or
response, server behavior, an env var, a migration, or a GitOps key.

No fragment for plan files, agent guidance, tests alone, comments, or a refactor that leaves
behavior the same. When unsure, add the fragment. A line that says there is no shipped change
is a valid fragment when the check below fires on a refactor.

The check fails when the branch touches `apps/`, `packages/`, or `infra/k8s/` and this file
is missing or empty. Tests, e2e specs, `scripts/`, docs, and guidance do not count. Protected
branches are skipped. Run `scripts/publish/require-release-scratchpad-fragment.sh`.

## Entry

Use YAML frontmatter followed by `##` entries. Frontmatter keys are optional: `order`
(integer, default `100`; lower sorts first), `audiences` (`github` is the only MetaBoost
audience; `none` is internal-only), and `category` (`added`, `changed`, `fixed`, `security`,
`operator`, or `removed`; default `changed`). Entry metadata lines `Order:`, `Audiences:`,
and `Category:` override the file defaults.

```markdown
---
order: 100
audiences: github
category: changed
---

## Short title

- What changed for users, in enough detail to write the release note later

## Follow-up fix

Order: 90
Audiences: github
Category: fixed

### GitHub
- A GitHub-specific bullet overrides the default audience.

## Internal-only cleanup

Audiences: none
- Refactor with no shipped behavior.
```

- A file may hold multiple `##` entries; a file with no `##` heading is one implicit entry.
- Plain `- ` bullets target the default `audiences`. `### GitHub` targets exactly `github`;
  mixing sections with plain bullets still requires a non-`none` default audience.
  `Audiences: none` with no sections is consumed with no note.
- Existing bullets in `release-notes/X.Y.Z.md` are preserved first; new bullets are appended
  in `(order, category, fragment path, document order)` order with exact duplicates skipped.
  Limits are enforced: MetaBoost GitHub allows at most 6 bullets, and
  `release-notes/X.Y.Z.md` must exist and be non-empty after stitching. Failure writes and
  deletes nothing; success writes notes and deletes consumed fragments. Keep the README.
- Legacy free-form fragments and a non-empty leftover `release-notes/scratchpad.md` fail
  stitching. Convert them, or use the manual **abcreleasenotes** / operator `prepare-notes` +
  `--notes-worktree` fallback.

Leave out secrets, account ids, and anything **public-repo-no-secrets** forbids.

A plan-set prompt that shares a phase with other prompts does not write the file. It puts
the entry in its final message. The set's last prompt appends those entries.

Do not delete another branch's fragment file. The staging sync refuses while any fragment
file remains, and the stitcher clears consumed structured fragments.

## Ship steps

When the reply gives a ship step, quote `release-notes/X.Y.Z.md`. Ship steps include a Git
tag, a GitHub release, an npm publish of `metaboost-signing`, the staging to main
promotion, and alpha deploy/ship. Alpha deploy/ship is operator-only on the host via
`org-shared/scripts/alpha-deploy/run-alpha-deploy.sh`; see
`org-shared/docs/ALPHA-DEPLOY.md`. Agents never run those steps. Tone and the tag draft are
in [reference.md](reference.md).
