#!/usr/bin/env bash
# Fast-forward origin/main to origin/staging (triggers Publish (main) — promote-only, no app rebuild).
# Intended flow: sync develop -> staging (build in GH), then this script: staging -> main (RTM).
# Do not use develop -> main; main should only advance from the pre-built staging line.
#
# The release audit's temporary-worktree npm ci and audit do not modify this checkout or
# its node_modules. Normal developer dependency changes run inside the Linux org-sandbox
# container, not through this release script.
# Usage: sync-staging-to-main.sh [--dry-run]

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

DRY_RUN=0
if [[ "${1:-}" == "--dry-run" ]]; then
  DRY_RUN=1
elif [[ -n "${1:-}" ]]; then
  echo "Usage: $0 [--dry-run]" >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
TEMP_WORKTREE=""

# shellcheck disable=SC1091
source "$REPO_ROOT/scripts/lib/temp-worktree.sh"

cd "$REPO_ROOT"

echo -e "${YELLOW}Fetching latest origin refs...${NC}"
git fetch origin

if ! git show-ref --verify --quiet refs/remotes/origin/staging; then
  echo -e "${RED}Error: Remote branch 'origin/staging' does not exist.${NC}"
  exit 1
fi

if ! git show-ref --verify --quiet refs/remotes/origin/main; then
  echo -e "${RED}Error: Remote branch 'origin/main' does not exist.${NC}"
  exit 1
fi

SHA="$(git rev-parse refs/remotes/origin/staging)"
echo -e "${YELLOW}Promoting ${SHA}.${NC}"

if git show-ref --verify --quiet refs/heads/staging; then
  if ! git merge-base --is-ancestor refs/heads/staging "$SHA"; then
    echo -e "${RED}Error: Local staging has commits that origin/staging does not. Push staging first.${NC}"
    git log --oneline "$SHA"..refs/heads/staging
    exit 1
  fi
fi

"$SCRIPT_DIR/require-release-notes.sh" "$SHA"

echo -e "${YELLOW}Running security audit on ${SHA} (moderate and above; low permitted)...${NC}"

trap temp_worktree_cleanup EXIT
trap 'exit 130' INT TERM
temp_worktree_prune_stale
temp_worktree_create "$SHA"

# See docs/development/NPM-AUDIT-ALLOWLIST.md
if ! (
  cd "$TEMP_WORKTREE"
  npm ci
  "$REPO_ROOT/scripts/lib/check-audit-gate.sh" "" "promote to main (staging to main)"
); then
  echo -e "${RED}Error: npm audit found disallowed moderate or higher vulnerabilities. Fix them before promoting to main.${NC}"
  exit 1
fi
echo ""

echo -e "${YELLOW}Checking that origin/main can fast-forward to ${SHA}...${NC}"
if ! git merge-base --is-ancestor refs/remotes/origin/main "$SHA"; then
  echo -e "${RED}Error: Fast-forward is not possible (origin/main is not an ancestor of origin/staging).${NC}"
  echo -e "${YELLOW}Commits in origin/main but not in origin/staging:${NC}"
  git log --oneline "$SHA"..refs/remotes/origin/main
  exit 1
fi

if [[ "$(git rev-parse refs/remotes/origin/main)" == "$SHA" ]]; then
  echo -e "${GREEN}Main already matches staging. Nothing to push.${NC}"
  if [[ "$DRY_RUN" -eq 1 ]]; then
    echo -e "${YELLOW}Dry run: not pushing.${NC}"
    exit 0
  fi
  temp_worktree_fast_forward_branch main "$SHA"
  exit 0
fi

if [[ "$DRY_RUN" -eq 1 ]]; then
  echo -e "${YELLOW}Dry run: would push ${SHA} to origin/main. Not pushing.${NC}"
  exit 0
fi

echo -e "${YELLOW}Pushing ${SHA} to origin/main (uses --no-verify like bump-version flow)...${NC}"
if ! git push --no-verify origin "${SHA}:refs/heads/main"; then
  echo -e "${RED}Error: push to origin/main failed.${NC}"
  echo -e "${YELLOW}Likely causes: bypass permission for main, or auth. Use a PR from staging to main if needed.${NC}"
  exit 1
fi

echo -e "${YELLOW}Final verification against origin...${NC}"
git fetch origin
FINAL_MAIN_COMMIT="$(git rev-parse refs/remotes/origin/main)"
FINAL_STAGING_COMMIT="$(git rev-parse refs/remotes/origin/staging)"
if ! [[ "$FINAL_MAIN_COMMIT" == "$SHA" && "$FINAL_MAIN_COMMIT" == "$FINAL_STAGING_COMMIT" ]]; then
  echo -e "${RED}Error: origin/main does not match origin/staging after push.${NC}"
  exit 1
fi

echo -e "${GREEN}✓ Main now mirrors staging and is pushed to origin${NC}"
temp_worktree_fast_forward_branch main "$SHA"
