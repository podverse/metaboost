#!/usr/bin/env bash
# Reinstall monorepo workspace deps, then build packages.
#
# Run inside the Linux org-sandbox container. Installing on Linux keeps
# package-lock.json Linux-canonical for CI; do not run host npm installs or
# restore host node_modules.
# `npm run deps:init` uses `npm install`, which can rewrite package-lock.json
# (expected when changing dependencies in the Linux container).
# `npm run deps:init:ci` passes `--ci` and uses `npm ci`, which does not.
#
# Usage (from monorepo root inside the Linux container):
#   ./scripts/dev/deps-init.sh
#   ./scripts/dev/deps-init.sh --ci
#   ./scripts/dev/deps-init.sh --skip-clean
#
# Flags:
#   --ci            Use npm ci (lockfile-strict) instead of npm install
#   --skip-clean    Do not delete node_modules trees first
#   -h, --help      Show this help
#
# Does not delete package-lock.json.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

USE_CI=0
SKIP_CLEAN=0

usage() {
  sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --ci) USE_CI=1 ;;
    --skip-clean) SKIP_CLEAN=1 ;;
    -h | --help)
      usage
      exit 0
      ;;
    *)
      echo "Error: unknown flag: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
  shift
done

cd "$REPO_ROOT"

if [[ "$(uname -s)" != "Linux" ]]; then
  echo "Error: MetaBoost workspace dependency installs and builds run inside the Linux org-sandbox container, not on a macOS host." >&2
  echo "Use the worktree's Linux org-sandbox flow: make sandbox_deps (or ../org-shared/sandbox/bin/org-sandbox deps --repo metaboost --worktree .)." >&2
  exit 1
fi

if ! command -v npm &>/dev/null; then
  echo "Error: npm not found on PATH." >&2
  echo "Run this inside the Linux org-sandbox container (make sandbox_dev_up / make sandbox_exec)." >&2
  exit 1
fi

root_npm() {
  if [[ "$USE_CI" -eq 1 ]]; then
    npm ci "$@"
  else
    npm install "$@"
  fi
}

NPM_MODE="npm install"
if [[ "$USE_CI" -eq 1 ]]; then
  NPM_MODE="npm ci"
fi

echo "=== MetaBoost deps-init ==="
echo "Root: $REPO_ROOT"
echo "Mode: $NPM_MODE"
echo ""

if [[ "$SKIP_CLEAN" -eq 0 ]]; then
  echo "Cleaning node_modules..."
  npm run clean:node_modules
else
  echo "Skipping node_modules clean (--skip-clean)."
fi

echo ""
echo "Installing root workspace dependencies..."
root_npm

echo ""
echo "Building shared packages so type-check can read dist/..."
npm run build:packages

echo ""
echo "=== deps-init complete ==="
