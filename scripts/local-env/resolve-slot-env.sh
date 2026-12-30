#!/usr/bin/env bash
# Resolve this checkout's parallel-worktree slot env vars (ports, DB names, Valkey DB indices).
# Locates org-shared/worktree-env/bin/worktree-slot.mjs (submodule first, then sibling checkout);
# falls back to Slot 0 defaults when unavailable or when CI=true.
#
# Usage:
#   eval "$(bash scripts/local-env/resolve-slot-env.sh)"
#   eval "$(bash scripts/local-env/resolve-slot-env.sh --cwd /path/to/worktree)"

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

TARGET_CWD="$REPO_ROOT"
FORMAT="shell"

while [ $# -gt 0 ]; do
  case "$1" in
    --cwd)
      TARGET_CWD="${2:?--cwd requires a directory}"
      shift 2
      ;;
    --format)
      FORMAT="${2:?--format requires a value}"
      shift 2
      ;;
    *)
      echo "Usage: $0 [--cwd <dir>] [--format shell|dotenv|json]" >&2
      exit 2
      ;;
  esac
done

emit_slot0_defaults() {
  if [ "$FORMAT" = "dotenv" ]; then
    cat <<'EOF'
WORKTREE_REPO="metaboost"
WORKTREE_SLOT="0"
WORKTREE_DB_SUFFIX=""
DB_PORT="5532"
DB_APP_NAME="metaboost_app"
DB_MANAGEMENT_NAME="metaboost_management"
TEST_DB_PORT="5532"
TEST_DB_NAME="metaboost_app_test"
TEST_MANAGEMENT_DB_NAME="metaboost_management_test"
KEYVALDB_PORT="6479"
KEYVALDB_DB="0"
TEST_KEYVALDB_PORT="6479"
TEST_KEYVALDB_DB="1"
MAILER_PORT="1026"
MAILPIT_HTTP_PORT="8026"
API_PORT="4000"
WEB_SIDECAR_PORT="4001"
WEB_PORT="4002"
MANAGEMENT_API_PORT="4100"
MANAGEMENT_WEB_SIDECAR_PORT="4101"
MANAGEMENT_WEB_PORT="4102"
E2E_WEB_API_PORT="4010"
E2E_WEB_SIDECAR_PORT="4011"
E2E_WEB_PORT="4012"
E2E_WEB_REGISTRY_PORT="4020"
E2E_MANAGEMENT_API_PORT="4110"
E2E_MANAGEMENT_SIDECAR_PORT="4111"
E2E_MANAGEMENT_WEB_PORT="4112"
E2E_MANAGEMENT_REGISTRY_PORT="4120"
VITEST_API_PORT="3999"
VITEST_MANAGEMENT_API_PORT="4199"
STORYBOOK_PORT="6006"
EOF
    return 0
  fi

  cat <<'EOF'
export WORKTREE_REPO='metaboost'
export WORKTREE_SLOT='0'
export WORKTREE_DB_SUFFIX=''
export DB_PORT='5532'
export DB_APP_NAME='metaboost_app'
export DB_MANAGEMENT_NAME='metaboost_management'
export TEST_DB_PORT='5532'
export TEST_DB_NAME='metaboost_app_test'
export TEST_MANAGEMENT_DB_NAME='metaboost_management_test'
export KEYVALDB_PORT='6479'
export KEYVALDB_DB='0'
export TEST_KEYVALDB_PORT='6479'
export TEST_KEYVALDB_DB='1'
export MAILER_PORT='1026'
export MAILPIT_HTTP_PORT='8026'
export API_PORT='4000'
export WEB_SIDECAR_PORT='4001'
export WEB_PORT='4002'
export MANAGEMENT_API_PORT='4100'
export MANAGEMENT_WEB_SIDECAR_PORT='4101'
export MANAGEMENT_WEB_PORT='4102'
export E2E_WEB_API_PORT='4010'
export E2E_WEB_SIDECAR_PORT='4011'
export E2E_WEB_PORT='4012'
export E2E_WEB_REGISTRY_PORT='4020'
export E2E_MANAGEMENT_API_PORT='4110'
export E2E_MANAGEMENT_SIDECAR_PORT='4111'
export E2E_MANAGEMENT_WEB_PORT='4112'
export E2E_MANAGEMENT_REGISTRY_PORT='4120'
export VITEST_API_PORT='3999'
export VITEST_MANAGEMENT_API_PORT='4199'
export STORYBOOK_PORT='6006'
EOF
}

# Compatibility fallback when the pinned org-shared worktree-env predates
# MetaBoost's slot-isolated Storybook port (slot 0: 6006, linked slot N: +80).
emit_env_with_storybook_fallback() {
  local output="$1"
  local format="$2"
  if [ "$format" = "json" ]; then
    printf '%s\n' "$output"
    return 0
  fi

  if [ "$format" = "dotenv" ]; then
    if printf '%s\n' "$output" | grep -q '^STORYBOOK_PORT='; then
      printf '%s\n' "$output"
      return 0
    fi
    local slot
    slot="$(printf '%s\n' "$output" | sed -n 's/^WORKTREE_SLOT="\([0-9][0-9]*\)"$/\1/p' | head -n 1)"
    printf '%s\n' "$output"
    if [ -n "$slot" ]; then
      if [ "$slot" = "0" ]; then
        printf 'STORYBOOK_PORT="6006"\n'
      else
        printf 'STORYBOOK_PORT="%s"\n' "$((14000 + slot * 100 + 80))"
      fi
    fi
    return 0
  fi

  if printf '%s\n' "$output" | grep -q '^export STORYBOOK_PORT='; then
    printf '%s\n' "$output"
    return 0
  fi
  local slot
  slot="$(printf '%s\n' "$output" | sed -n "s/^export WORKTREE_SLOT='\([0-9][0-9]*\)'$/\1/p" | head -n 1)"
  printf '%s\n' "$output"
  if [ -n "$slot" ]; then
    if [ "$slot" = "0" ]; then
      printf "export STORYBOOK_PORT='6006'\n"
    else
      printf "export STORYBOOK_PORT='%s'\n" "$((14000 + slot * 100 + 80))"
    fi
  fi
}

if [ "${CI:-}" = "true" ]; then
  emit_slot0_defaults
  exit 0
fi

CLI_PATH=""
if [ -f "$REPO_ROOT/org-shared/worktree-env/bin/worktree-slot.mjs" ]; then
  CLI_PATH="$REPO_ROOT/org-shared/worktree-env/bin/worktree-slot.mjs"
elif [ -f "$REPO_ROOT/../org-shared/worktree-env/bin/worktree-slot.mjs" ]; then
  CLI_PATH="$REPO_ROOT/../org-shared/worktree-env/bin/worktree-slot.mjs"
fi

if [ -z "$CLI_PATH" ]; then
  emit_slot0_defaults
  exit 0
fi

if command -v node >/dev/null 2>&1; then
  output="$(node "$CLI_PATH" env --repo metaboost --cwd "$TARGET_CWD" --format "$FORMAT")"
  emit_env_with_storybook_fallback "$output" "$FORMAT"
elif [ -x "$REPO_ROOT/scripts/nix/with-env" ]; then
  output="$("$REPO_ROOT/scripts/nix/with-env" node "$CLI_PATH" env --repo metaboost --cwd "$TARGET_CWD" --format "$FORMAT")"
  emit_env_with_storybook_fallback "$output" "$FORMAT"
else
  emit_slot0_defaults
fi
