---
name: abcreleasenotes
description: >-
  Requires the repo word (`abcreleasenotes metaboost`). Turn release-notes/scratchpad.md
  entries into release notes for the current version, then clear the entries. Use when the
  operator runs /abcreleasenotes or says abcreleasenotes, or before a staging sync when the
  scratchpad has entries.
---

# `abcreleasenotes`

## Repo

The word immediately after the command is the repo. Do not infer it from the open workspace,
the open files, or a GitHub URL. If that word is missing, or it is not `metaboost`, ask and
stop.

The scratchpad is the raw record. Release notes are what a reader of each audience gets. This
skill decides, for every scratchpad entry, which audience it belongs to, writes
`release-notes/X.Y.Z.md`, and clears the entries in the same change.

How entries get into the scratchpad: **release-notes-scratchpad**.

## Files

The formal version is the root `package.json` version with any `-suffix` removed (`0.1.16`).

| File                          | Audience       | Limits                         | Required by                                              |
| ----------------------------- | -------------- | ------------------------------ | -------------------------------------------------------- |
| `release-notes/scratchpad.md` | Agents         | Description line, then entries | Staging sync refuses while entries remain                |
| `release-notes/X.Y.Z.md`      | GitHub release | At most six bullets            | Staging validate, both sync scripts, and main promotion  |

Audiences inside the GitHub file:

- **web and management-web:** a person using those apps would notice or benefit. Plain words,
  benefit first.
- **api, management-api, and metaboost-signing:** technical. Breaking changes first, then added,
  changed, fixed, and short operator steps (env vars, migrations).

No store notes. This repo has no mobile app.

Update `release-notes/X.Y.Z.md` in place across every staging cut of that version. It already
holds what earlier cuts shipped. Add to it. Do not start a new file for a staging tag.

## Steps

1. **Read the scratchpad.** The description line is not an entry. If there are no entries and
   the operator did not ask for a draft, report that there is nothing to convert and stop.
2. **Check each entry against the code** when an entry is vague. Read the diff or the commit it
   names. Never write a note the change does not support.
3. **Sort each entry** into the GitHub file, or drop it:
   - **web or management-web:** a person using that app would notice or benefit.
   - **api, management-api, or metaboost-signing:** server behavior, API contracts, the signing
     package, and operator steps.
   - **None:** tests, refactors with no behavior change, tooling, CI, docs, abcmemory, plans,
     and internal config nobody running the software must act on.
4. **Write the notes.** Merge with the bullets already in `release-notes/X.Y.Z.md`. Put
   user-facing bullets first, then technical ones. Combine related bullets. Stay at six or
   fewer. When the file would go over that, drop the least important bullet. Remove a bullet an
   entry now contradicts.
5. **Clear the entries.** Leave only this line, and no heading, comment, or extra placeholder:

```text
Unreleased change entries. abcreleasenotes moves them into release notes and removes them.
```

6. **Report** in one short list: each entry and that it went into the GitHub file, or that it
   was dropped and why. Then give the operator the commit (fish-safe;
   **operator-only-git-operations**):

```bash
git add release-notes
git commit -m 'Write release notes for X.Y.Z from the release scratchpad.'
git push
```

The commit belongs on the branch the release is cut from (`develop` for a staging sync). The
staging sync checks the scratchpad on `develop`, not on a feature branch.

## Drafting without entries

When the scratchpad has no entries but the operator asks for notes (or work landed before the
scratchpad existed), draft from the commits since the last staging tag of this version, or
since the last formal tag when there is none:

```bash
LAST_TAG="$(git tag --list --sort=-v:refname | rg '^[0-9]+\.[0-9]+\.[0-9]+(-staging\.[0-9]+)?$' | head -1)"
git log --no-merges --format='%h %s' "$LAST_TAG"..HEAD
```

Treat each commit as a scratchpad entry and run steps 2 to 6.

## Don't

- Don't paste scratchpad text verbatim. It is more detailed than any audience needs.
- Don't put internals, ticket numbers, or plan names in web or management-web bullets.
- Don't write store notes.
- Don't run the staging sync or `git commit` yourself.
