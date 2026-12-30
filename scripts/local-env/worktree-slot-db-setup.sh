#!/usr/bin/env bash
# Ensure this worktree slot's dev app/management databases exist in local Postgres.
# Runs on the host (via docker exec) or inside an org-sandbox container (via psql TCP).

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

# shellcheck source=./runtime-mode.sh
source "$SCRIPT_DIR/runtime-mode.sh"
# shellcheck source=../database/local-postgres-lib.sh
source "$REPO_ROOT/scripts/database/local-postgres-lib.sh"

eval "$(bash "$SCRIPT_DIR/resolve-slot-env.sh" | sed 's/^export /export SLOT_/')"
local_pg_load_db_env "$REPO_ROOT"

APP_DB="${SLOT_DB_APP_NAME:-$DB_APP_NAME}"
MGMT_DB="${SLOT_DB_MANAGEMENT_NAME:-$DB_MANAGEMENT_NAME}"

if ! local_pg_ready; then
  echo "Note: local Postgres ($(local_pg_describe_target)) is not reachable; start shared infra with 'make local_infra_up' and re-run 'make local_env_worktree_setup' (or 'make local_db_init')."
  echo "Worktree env setup complete."
  exit 0
fi

SLOT_LABEL="${SLOT_WORKTREE_SLOT:-0}"
echo "Ensuring slot $SLOT_LABEL dev databases ($APP_DB, $MGMT_DB) in $(local_pg_describe_target)..."

if local_pg_database_exists "$APP_DB"; then
  echo "Slot $SLOT_LABEL app DB already exists: $APP_DB"
  local_pg_ensure_uuid_ossp_extension app "$APP_DB"
else
  local_pg_create_app_database "$APP_DB"
  echo "Created and migrated slot $SLOT_LABEL app DB: $APP_DB"
fi

if local_pg_database_exists "$MGMT_DB"; then
  echo "Slot $SLOT_LABEL management DB already exists: $MGMT_DB"
  local_pg_ensure_uuid_ossp_extension management "$MGMT_DB"
else
  local_pg_create_management_database "$MGMT_DB"
  echo "Created and migrated slot $SLOT_LABEL management DB: $MGMT_DB"
fi

echo "Worktree env setup complete."
