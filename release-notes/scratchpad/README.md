# Release scratchpad

Agents append unreleased change fragments to one file per branch in this directory. The file
name is the branch name with `/` replaced by `-`, plus `.md`
(`feature/play-start-spinner` → `feature-play-start-spinner.md`).

Write structured fragments with YAML frontmatter and `##` entries as documented in
`org-shared/docs/ALPHA-DEPLOY.md#release-notes-fragment-format` and the **release-notes**
skill. MetaBoost supports the `github` audience only.

The operator-only alpha deploy script stitches structured fragments and writes the version
release notes; `abcreleasenotes` is the manual fallback. This README stays. Feature work does
not edit it. Legacy free-form fragments and a leftover `../scratchpad.md` block stitching.

The staging sync refuses while any entry file remains.
