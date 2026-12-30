#!/usr/bin/env bash
# Initialize this worktree slot's local app and management databases.
# Host mode uses docker exec into metaboost_local_postgres; org-sandbox container mode uses psql over TCP.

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
  echo "Error: local Postgres ($(local_pg_describe_target)) is not reachable. Start shared infra with 'make local_infra_up'." >&2
  exit 1
fi

if local_pg_database_exists "$APP_DB"; then
  echo "Applying app linear migrations to $APP_DB..."
  local_pg_ensure_uuid_ossp_extension app "$APP_DB"
  local_pg_run_migrations app "$APP_DB"
else
  local_pg_create_app_database "$APP_DB"
fi

echo "Syncing app read roles and grants (bootstrap 0001)..."
DB_APP_NAME="$APP_DB" DB_MANAGEMENT_NAME="$MGMT_DB" \
  bash "$REPO_ROOT/scripts/database/run-postgres-bootstrap-in-container.sh" \
  "$LOCAL_PG_CONTAINER" "$REPO_ROOT/infra/config/local/db.env" 1

echo "Seeding local dev account..."
local_pg_seed_app_database "$APP_DB"

if local_pg_database_exists "$MGMT_DB"; then
  echo "Applying management linear migrations to $MGMT_DB..."
  local_pg_ensure_uuid_ossp_extension management "$MGMT_DB"
  local_pg_run_migrations management "$MGMT_DB"
else
  local_pg_create_management_database "$MGMT_DB"
fi

echo "Verifying DB bootstrap contract (extensions, baseline tables, grants)..."
DB_APP_NAME="$APP_DB" DB_MANAGEMENT_NAME="$MGMT_DB" \
  DB_HOST="$DB_HOST" DB_PORT="$DB_PORT" \
  bash "$REPO_ROOT/scripts/database/verify-bootstrap-contract.sh"

echo "Local DB init complete. Next: make local_management_superuser_create"
