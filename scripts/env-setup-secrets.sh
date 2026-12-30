#!/usr/bin/env bash
# Set host connection defaults in app .env files (DB_HOST, DB_PORT, KEYVALDB_HOST, KEYVALDB_PORT, etc.).
# Secrets (DB, Valkey, JWT) are generated and written in scripts/local-env/setup.sh. This script
# is idempotent and only sets host/port/DB name defaults for running apps on host against local Docker.

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT" || exit 1

# shellcheck source=local-env/runtime-mode.sh
source "$SCRIPT_DIR/local-env/runtime-mode.sh"

API_DOT_ENV="apps/api/.env"
MGMT_API_DOT_ENV="apps/management-api/.env"

# Resolve slot-derived host ports, DB names, and Valkey DB index.
CONTAINER_DB_HOST="${DB_HOST:-metaboost_local_postgres}"
CONTAINER_DB_PORT="${DB_PORT:-5432}"
CONTAINER_KEYVALDB_HOST="${KEYVALDB_HOST:-metaboost_local_valkey}"
CONTAINER_KEYVALDB_PORT="${KEYVALDB_PORT:-6379}"
eval "$(bash "$REPO_ROOT/scripts/local-env/resolve-slot-env.sh" | sed 's/^export /export SLOT_/')"

if is_org_sandbox_container; then
  SERVICE_DB_HOST="$CONTAINER_DB_HOST"
  SERVICE_DB_PORT="$CONTAINER_DB_PORT"
  SERVICE_KEYVALDB_HOST="$CONTAINER_KEYVALDB_HOST"
  SERVICE_KEYVALDB_PORT="$CONTAINER_KEYVALDB_PORT"
else
  SERVICE_DB_HOST="localhost"
  SERVICE_DB_PORT="$SLOT_DB_PORT"
  SERVICE_KEYVALDB_HOST="localhost"
  SERVICE_KEYVALDB_PORT="$SLOT_KEYVALDB_PORT"
fi

# apps/api/.env: backing-service hosts/ports for the current runtime (container DNS or host localhost).
if [ -f "$API_DOT_ENV" ]; then
  for var_value in \
    "DB_HOST:${SERVICE_DB_HOST}" \
    "DB_PORT:${SERVICE_DB_PORT}" \
    "DB_APP_NAME:${SLOT_DB_APP_NAME}" \
    "KEYVALDB_HOST:${SERVICE_KEYVALDB_HOST}" \
    "KEYVALDB_PORT:${SERVICE_KEYVALDB_PORT}" \
    "KEYVALDB_DB:${SLOT_KEYVALDB_DB}"; do
    var="${var_value%%:*}"
    value="${var_value#*:}"
    if grep -q "^${var}=" "$API_DOT_ENV" 2>/dev/null; then
      sed -i.bak "s|^${var}=.*|${var}=\"${value}\"|" "$API_DOT_ENV"
      rm -f "${API_DOT_ENV}.bak"
    else
      echo "${var}=\"${value}\"" >> "$API_DOT_ENV"
    fi
  done
  echo "Set connection defaults in apps/api/.env (slot ${SLOT_WORKTREE_SLOT}: ${SERVICE_DB_HOST}:${SERVICE_DB_PORT}/${SLOT_DB_APP_NAME}, Valkey ${SERVICE_KEYVALDB_HOST}:${SERVICE_KEYVALDB_PORT} db ${SLOT_KEYVALDB_DB})."
fi

# apps/management-api/.env: connection defaults (main DB and management DB same host/port).
# Usernames must match infra/config/local/db.env role names (e.g. metaboost_app_read), not generic read/read_write.
if [ -f "$MGMT_API_DOT_ENV" ]; then
  for var_value in \
    "DB_HOST:${SERVICE_DB_HOST}" \
    "DB_PORT:${SERVICE_DB_PORT}" \
    "DB_APP_NAME:${SLOT_DB_APP_NAME}" \
    "DB_APP_READ_USER:metaboost_app_read" \
    "DB_APP_READ_WRITE_USER:metaboost_app_read_write" \
    "DB_MANAGEMENT_NAME:${SLOT_DB_MANAGEMENT_NAME}" \
    "DB_MANAGEMENT_READ_WRITE_USER:metaboost_management_read_write" \
    "KEYVALDB_HOST:${SERVICE_KEYVALDB_HOST}" \
    "KEYVALDB_PORT:${SERVICE_KEYVALDB_PORT}" \
    "KEYVALDB_DB:${SLOT_KEYVALDB_DB}"; do
    var="${var_value%%:*}"
    value="${var_value#*:}"
    if grep -q "^${var}=" "$MGMT_API_DOT_ENV" 2>/dev/null; then
      sed -i.bak "s|^${var}=.*|${var}=\"${value}\"|" "$MGMT_API_DOT_ENV"
      rm -f "${MGMT_API_DOT_ENV}.bak"
    else
      echo "${var}=\"${value}\"" >> "$MGMT_API_DOT_ENV"
    fi
  done
  echo "Set connection defaults in apps/management-api/.env (slot ${SLOT_WORKTREE_SLOT}: ${SERVICE_DB_HOST}:${SERVICE_DB_PORT}/${SLOT_DB_MANAGEMENT_NAME}, Valkey ${SERVICE_KEYVALDB_HOST}:${SERVICE_KEYVALDB_PORT} db ${SLOT_KEYVALDB_DB})."
fi
