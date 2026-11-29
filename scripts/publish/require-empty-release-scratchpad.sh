#!/usr/bin/env bash
# Require release-notes/scratchpad.md to exist and have no change entries on a git revision.
#
# Agents append change entries below the one description line. abcreleasenotes turns those
# entries into the release notes for the version, then removes the entries. Entries still in
# the file mean abcreleasenotes has not run since that work landed, so the notes about to
# ship are missing them.
#
# The description line is not an entry. It must match scratchpad.md exactly. Any other
# non-whitespace fails this check.
#
# Usage: scripts/publish/require-empty-release-scratchpad.sh [rev]
# Default rev: HEAD

set -euo pipefail

REV="${1:-HEAD}"
SCRATCHPAD="release-notes/scratchpad.md"
DESCRIPTION='Unreleased change entries. abcreleasenotes moves them into release notes and removes them.'

if ! git rev-parse --verify --quiet "$REV^{commit}" >/dev/null; then
  echo "Error: git revision not found: $REV" >&2
  exit 1
fi

RESOLVED="$(git rev-parse "$REV^{commit}")"

if ! git cat-file -e "$RESOLVED:$SCRATCHPAD" 2>/dev/null; then
  echo "Error: $SCRATCHPAD is not committed on ${REV} (${RESOLVED:0:7})." >&2
  echo "Commit it with its description line. Agents append change entries below that line." >&2
  exit 1
fi

if git show "$RESOLVED:$SCRATCHPAD" | grep -v -x -F "$DESCRIPTION" | grep -q '[^[:space:]]'; then
  echo "Error: $SCRATCHPAD on ${REV} (${RESOLVED:0:7}) still has entries." >&2
  echo "Ask an agent to run abcreleasenotes. It moves those entries into the release notes and" >&2
  echo "empties the scratchpad. Commit that change, push it, then run this step again." >&2
  exit 1
fi

echo "Release scratchpad is empty on ${REV} (${RESOLVED:0:7})"
