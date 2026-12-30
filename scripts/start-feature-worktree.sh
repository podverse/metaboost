#!/usr/bin/env bash

# MetaBoost start-feature worktree script.
# Creates a branch in a sibling directory named metaboost_<branch_slug> (slashes and hyphens
# become underscores), inits the org-shared submodule, links home env overrides, and provisions
# container-owned Linux node_modules in the worktree's org-sandbox container. No host workspace
# dependency install is run. The primary checkout stays on its current branch.
#
# Run from the primary checkout. The new branch must not already be checked out.
# Directory names match git-worktree-sibling. Runs local_env_worktree_setup for slot-isolated env & DBs.

set -euo pipefail

CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

REPO_ROOT="$(git rev-parse --show-toplevel)"
cd "$REPO_ROOT"

echo ""
echo -e "${GREEN}Starting new feature in a work tree...${NC}"
echo ""

echo -e "${CYAN}Select branch type (a defect is fix):${NC}"
select TYPE in feature fix chore docs hotfix release llm; do
  [[ -n "$TYPE" ]] && break
done

echo ""
if [[ "$TYPE" == "llm" ]]; then
  read -r -p "Short name (kebab-case, e.g., abcmemory-vocabulary): " NAME
else
  read -r -p "Short name (kebab-case, e.g., add-bucket-roles): " NAME
fi

if [[ ! "$NAME" =~ ^[a-z][a-z0-9-]*$ ]]; then
  echo -e "${YELLOW}Name should be kebab-case (lowercase letters, numbers, hyphens)${NC}"
  read -r -p "Continue anyway? [y/N]: " -n 1 REPLY
  echo ""
  [[ ! $REPLY =~ ^[Yy]$ ]] && exit 1
fi

ORIGIN=$(git remote get-url origin 2>/dev/null || echo "unknown")
REPO_URL=$(echo "$ORIGIN" | sed -E 's|git@github.com:|https://github.com/|' | sed -E 's|\.git$||')

echo ""
ISSUE_URLS=""
while true; do
  if [[ -z "$ISSUE_URLS" ]]; then
    read -r -p "GitHub issue number (optional, press Enter to skip): " ISSUE_NUM
  else
    read -r -p "Another issue number? (press Enter to continue): " ISSUE_NUM
  fi

  if [[ -z "$ISSUE_NUM" ]]; then
    break
  fi

  if [[ ! "$ISSUE_NUM" =~ ^[0-9]+$ ]]; then
    echo -e "${YELLOW}Please enter a number (e.g., 123)${NC}"
    continue
  fi

  ISSUE_URL="$REPO_URL/issues/$ISSUE_NUM"
  if [[ -z "$ISSUE_URLS" ]]; then
    ISSUE_URLS="$ISSUE_URL"
  else
    ISSUE_URLS="$ISSUE_URLS, $ISSUE_URL"
  fi
done

BRANCH="$TYPE/$NAME"
BRANCH_SLUG="${BRANCH//\//_}"
BRANCH_SLUG="${BRANCH_SLUG//-/_}"
DEFAULT_PATH="../metaboost_${BRANCH_SLUG}"
echo ""
read -r -p "Work tree path [${DEFAULT_PATH}]: " WORKTREE_PATH
WORKTREE_PATH="${WORKTREE_PATH:-$DEFAULT_PATH}"

if [[ -d "$WORKTREE_PATH" ]]; then
  echo -e "${YELLOW}Path already exists: $WORKTREE_PATH${NC}"
  exit 1
fi

read -r -p "Create branch from [origin/develop]: " BASE_BRANCH
BASE_BRANCH="${BASE_BRANCH:-origin/develop}"
if [[ "$BASE_BRANCH" == origin/* ]]; then
  (cd "$REPO_ROOT" && git fetch origin "${BASE_BRANCH#origin/}")
fi

echo ""
echo -e "${CYAN}Creating work tree at $WORKTREE_PATH (branch: $BRANCH)...${NC}"
(cd "$REPO_ROOT" && git worktree add -b "$BRANCH" "$WORKTREE_PATH" "$BASE_BRANCH")

if [[ "$WORKTREE_PATH" != /* ]]; then
  WORKTREE_ABS="$(cd "$REPO_ROOT" && cd "$WORKTREE_PATH" && pwd)"
else
  WORKTREE_ABS="$WORKTREE_PATH"
fi
WORKTREE_PATH="$WORKTREE_ABS"

echo ""
echo -e "${CYAN}Checking out org-shared in the work tree...${NC}"
git -C "$WORKTREE_PATH" submodule update --init --recursive

echo ""
echo -e "${CYAN}Linking env overrides, generating slot-isolated env, and ensuring slot DBs...${NC}"
make -C "$WORKTREE_PATH" local_env_worktree_setup

if command -v direnv >/dev/null 2>&1; then
  echo ""
  echo -e "${CYAN}Allowing direnv in work tree...${NC}"
  (cd "$WORKTREE_PATH" && direnv allow)
fi

ORG_SANDBOX_BIN="${ORG_SANDBOX_BIN:-$WORKTREE_PATH/org-shared/sandbox/bin/org-sandbox}"
if [[ ! -x "$ORG_SANDBOX_BIN" ]]; then
  echo -e "${YELLOW}Missing org-sandbox launcher at $ORG_SANDBOX_BIN${NC}" >&2
  exit 1
fi

echo ""
echo -e "${CYAN}Provisioning container-owned Linux node_modules in org-sandbox...${NC}"
"$ORG_SANDBOX_BIN" deps --repo metaboost --worktree "$WORKTREE_PATH"

echo ""
echo -e "${GREEN}Work tree ready.${NC}"
echo -e "  Branch:    $BRANCH"
echo -e "  Path:      $WORKTREE_PATH"
if [[ -n "$ISSUE_URLS" ]]; then
  echo -e "  Issues:    $ISSUE_URLS"
fi
echo ""

read -r -p "Open work tree in new Cursor window? [y/N]: " -n 1 OPEN_NEW_WINDOW
echo ""
if [[ $OPEN_NEW_WINDOW =~ ^[Yy]$ ]]; then
  if command -v cursor >/dev/null 2>&1; then
    cursor --new-window "$WORKTREE_PATH" 2>/dev/null &
    echo -e "${GREEN}Opening work tree in new Cursor window.${NC}"
  elif command -v code >/dev/null 2>&1; then
    code --new-window "$WORKTREE_PATH" 2>/dev/null &
    echo -e "${GREEN}Opening work tree in new window.${NC}"
  else
    echo -e "${CYAN}Cursor CLI not in PATH. Open manually: cursor --new-window $WORKTREE_PATH${NC}"
  fi
fi
echo ""
echo -e "${CYAN}Next steps:${NC}"
echo "  cd $WORKTREE_PATH"
echo "  make sandbox_dev_up SANDBOX_DEV_ARGS=\"--detach\"   # container dev stack (dev:all:watch)"
echo "  make sandbox_dev_ports                              # host-browser http://localhost:<slot-port> URLs"
echo "  make sandbox_dev_logs | sandbox_dev_status | sandbox_dev_down"
echo "  Storybook: make sandbox_storybook"
echo "  Workspace dependencies stay container-owned; no host root node_modules."
echo ""
