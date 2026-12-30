#!/usr/bin/env bash
# Install root workspace deps only when the install is missing or older than
# package-lock.json. Leaves a current install untouched.
#
# Run inside the Linux org-sandbox container, where node_modules is Linux-native;
# no host node_modules restore is needed.
# npm writes node_modules/.package-lock.json on every install. A package-lock.json
# newer than that marker means the install is stale. Installs use `npm ci`, so the
# committed lockfile is never rewritten.
#
# Usage (from monorepo root inside the Linux container):
#   ./scripts/dev/deps-ensure.sh root

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$REPO_ROOT"

if [[ "${1:-}" == "root" && "$(uname -s)" != "Linux" ]]; then
  echo "Error: root workspace deps install inside the Linux org-sandbox container, not on the macOS host." >&2
  echo "Use make sandbox_deps (or ../org-shared/sandbox/bin/org-sandbox deps --repo metaboost --worktree .)." >&2
  exit 1
fi

install_is_current() {
  local dir="$1"
  local marker="$dir/node_modules/.package-lock.json"
  [[ -f "$marker" && ! "$dir/package-lock.json" -nt "$marker" ]]
}

case "${1:-}" in
  root)
    if install_is_current "."; then
      echo "Root deps: up to date."
    else
      echo "Root deps: missing or older than package-lock.json; running npm ci..."
      npm ci
    fi
    ;;
  *)
    echo "Usage: $0 root" >&2
    exit 1
    ;;
esac
