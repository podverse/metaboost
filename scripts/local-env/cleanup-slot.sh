#!/usr/bin/env bash
# Clean up slot-scoped databases and Valkey DBs for a linked MetaBoost worktree (slot > 0).
# Safe to run before removing a worktree; NEVER drops Slot 0 databases or flushes Slot 0 Valkey DBs.
#
# Usage:
#   bash scripts/local-env/cleanup-slot.sh [--release] [worktree-path]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

# shellcheck source=./runtime-mode.sh
source "$SCRIPT_DIR/runtime-mode.sh"

if is_org_sandbox_container; then
  echo "Container mode: skipping slot DB/Valkey cleanup (remove-worktree.sh runs cleanup on the host)."
  exit 0
fi

RELEASE_SLOT=0
TARGET_DIR="$REPO_ROOT"

while [ $# -gt 0 ]; do
  case "$1" in
    --release)
      RELEASE_SLOT=1
      shift
      ;;
    -h | --help)
      echo "Usage: $0 [--release] [worktree-path]"
      exit 0
      ;;
    *)
      TARGET_DIR="$1"
      shift
      ;;
  esac
done

if [ ! -d "$TARGET_DIR" ]; then
  echo "cleanup-slot.sh: directory not found: $TARGET_DIR" >&2
  exit 1
fi

TARGET_DIR="$(cd "$TARGET_DIR" && pwd)"
eval "$(bash "$SCRIPT_DIR/resolve-slot-env.sh" --cwd "$TARGET_DIR")"

if [ "${WORKTREE_SLOT:-0}" = "0" ] || [ -z "${WORKTREE_SLOT:-}" ]; then
  echo "cleanup-slot.sh: target ($TARGET_DIR) is Slot 0 (primary checkout); refusing to drop Slot 0 databases."
  exit 0
fi

PG_CONTAINER="${LOCAL_PG_CONTAINER:-metaboost_local_postgres}"
VALKEY_CONTAINER="${LOCAL_VALKEY_CONTAINER:-metaboost_local_valkey}"

# Locate primary checkout for shared db.env / valkey.env credentials if missing in target.
PRIMARY_ROOT="$REPO_ROOT"
if GIT_COMMON_DIR="$(git -C "$TARGET_DIR" rev-parse --git-common-dir 2>/dev/null)"; then
  PRIMARY_ROOT="$(cd "$TARGET_DIR/$GIT_COMMON_DIR/.." 2>/dev/null && pwd || cd "$GIT_COMMON_DIR/.." 2>/dev/null && pwd || echo "$REPO_ROOT")"
fi

read_env_key() {
  local file="$1" key="$2" line val
  [ -f "$file" ] || return 0
  line="$(grep -E "^${key}=" "$file" 2>/dev/null | head -n 1 || true)"
  [ -n "$line" ] || return 0
  val="${line#*=}"
  val="${val%\"}"
  val="${val#\"}"
  val="${val%\'}"
  val="${val#\'}"
  printf '%s' "$val"
}

if command -v docker >/dev/null 2>&1 && docker ps -q -f "name=^/${PG_CONTAINER}$" | grep -q .; then
  PG_SUPERUSER=""
  for db_env in "$TARGET_DIR/infra/config/local/db.env" "$PRIMARY_ROOT/infra/config/local/db.env"; do
    PG_SUPERUSER="$(read_env_key "$db_env" DB_APP_OWNER_USER)"
    [ -n "$PG_SUPERUSER" ] && break
  done
  PG_SUPERUSER="${PG_SUPERUSER:-metaboost_app_owner}"

  for db_name in "$DB_APP_NAME" "$DB_MANAGEMENT_NAME" "$TEST_DB_NAME" "$TEST_MANAGEMENT_DB_NAME"; do
    case "$db_name" in
      *_s[1-9]*)
        echo "Dropping slot ${WORKTREE_SLOT} database ${db_name} in ${PG_CONTAINER}..."
        docker exec "$PG_CONTAINER" psql -U "$PG_SUPERUSER" -d postgres -c \
          "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '${db_name}' AND pid <> pg_backend_pid();" >/dev/null 2>&1 || true
        docker exec "$PG_CONTAINER" psql -U "$PG_SUPERUSER" -d postgres -c \
          "DROP DATABASE IF EXISTS \"${db_name}\";" >/dev/null
        ;;
      *)
        echo "cleanup-slot.sh: skipping non-slot database name '${db_name}'." >&2
        ;;
    esac
  done
else
  echo "cleanup-slot.sh: ${PG_CONTAINER} is not running; skipping Postgres database drops."
fi

if command -v docker >/dev/null 2>&1 && docker ps -q -f "name=^/${VALKEY_CONTAINER}$" | grep -q .; then
  VALKEY_PASS=""
  for valkey_env in "$TARGET_DIR/infra/config/local/valkey.env" "$PRIMARY_ROOT/infra/config/local/valkey.env"; do
    VALKEY_PASS="$(read_env_key "$valkey_env" KEYVALDB_PASSWORD)"
    [ -n "$VALKEY_PASS" ] && break
  done
  VALKEY_PASS="${VALKEY_PASS:-test}"

  for valkey_db in "$KEYVALDB_DB" "$TEST_KEYVALDB_DB"; do
    if [ "$valkey_db" -gt 1 ] 2>/dev/null; then
      echo "Flushing slot ${WORKTREE_SLOT} Valkey DB ${valkey_db} in ${VALKEY_CONTAINER}..."
      docker exec "$VALKEY_CONTAINER" valkey-cli -a "$VALKEY_PASS" -n "$valkey_db" FLUSHDB >/dev/null 2>&1 || true
    fi
  done
else
  echo "cleanup-slot.sh: ${VALKEY_CONTAINER} is not running; skipping Valkey FLUSHDB."
fi

if [ "$RELEASE_SLOT" -eq 1 ]; then
  CLI_PATH=""
  if [ -f "$REPO_ROOT/org-shared/worktree-env/bin/worktree-slot.mjs" ]; then
    CLI_PATH="$REPO_ROOT/org-shared/worktree-env/bin/worktree-slot.mjs"
  elif [ -f "$REPO_ROOT/../org-shared/worktree-env/bin/worktree-slot.mjs" ]; then
    CLI_PATH="$REPO_ROOT/../org-shared/worktree-env/bin/worktree-slot.mjs"
  fi
  if [ -n "$CLI_PATH" ] && command -v node >/dev/null 2>&1; then
    node "$CLI_PATH" release --repo metaboost --path "$TARGET_DIR"
  fi
fi

echo "Slot ${WORKTREE_SLOT} cleanup complete for ${TARGET_DIR}."
