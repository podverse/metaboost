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
`org-shared/docs/ALPHA-DEPLOY.md#release-notes-fragment-format` so the operator's
deterministic stitcher can build `release-notes/X.Y.Z.md` during an alpha deploy. The
stitcher fails on legacy free-form fragments; **abcreleasenotes** remains the manual fallback.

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

Use YAML frontmatter followed by one or more `##` entries. MetaBoost supports the `github`
audience only. `order` defaults to `100` (lower sorts first), and `category` is `added`,
`changed`, `fixed`, `security`, `operator`, or `removed` (default `changed`). Entry lines
`Order:`, `Audiences:`, and `Category:` override the file defaults; `Audiences: none` is
internal-only.

```markdown
---
order: 100
audiences: github
category: changed
---

## Short title

- What changed for users, in enough detail to write the release note later
- Who notices and why it matters, plus any short operator steps
```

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
