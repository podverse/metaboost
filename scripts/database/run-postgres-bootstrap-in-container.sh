#!/usr/bin/env bash
# Re-run Metaboost K8s bootstrap scripts against local Postgres.
# Host mode runs them inside the metaboost_local_postgres container; org-sandbox container mode
# runs them directly with psql over TCP against the shared in-network Postgres service.
# Use after password rotation (initdb.d only runs on empty PGDATA) or to sync role passwords/grants.
# Paths must match infra/docker/local/docker-compose.yml postgres volumes:
#   /docker-entrypoint-initdb.d/0001_create_app_db_users.sh
#   /docker-entrypoint-initdb.d/0002_setup_management_database.sh
#
# Usage: run-postgres-bootstrap-in-container.sh <container> <db.env> <1|2|all>

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

# shellcheck source=../local-env/runtime-mode.sh
source "$REPO_ROOT/scripts/local-env/runtime-mode.sh"

CONTAINER="${1:?container name required}"
ENV_FILE="${2:?db.env path required}"
STEP="${3:-all}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Not found: $ENV_FILE" >&2
  exit 1
fi

if [[ "$STEP" != "1" && "$STEP" != "2" && "$STEP" != "all" ]]; then
  echo "Step must be 1, 2, or all (default)" >&2
  exit 1
fi

PRESET_DB_APP_NAME="${DB_APP_NAME:-}"
PRESET_DB_MANAGEMENT_NAME="${DB_MANAGEMENT_NAME:-}"
TARGET_PGHOST="$(local_pg_host)"
TARGET_PGPORT="$(local_pg_port)"

set -a
# shellcheck disable=SC1090
. "$ENV_FILE"
set +a

if [[ -n "$PRESET_DB_APP_NAME" ]]; then
  DB_APP_NAME="$PRESET_DB_APP_NAME"
fi
if [[ -n "$PRESET_DB_MANAGEMENT_NAME" ]]; then
  DB_MANAGEMENT_NAME="$PRESET_DB_MANAGEMENT_NAME"
fi

INIT1="/docker-entrypoint-initdb.d/0001_create_app_db_users.sh"
INIT2="/docker-entrypoint-initdb.d/0002_setup_management_database.sh"

if is_org_sandbox_container; then
  INIT1="$REPO_ROOT/infra/k8s/base/db/source/bootstrap/0001_create_app_db_users.sh"
  INIT2="$REPO_ROOT/infra/k8s/base/db/source/bootstrap/0002_setup_management_database.sh"
  export PGHOST="$TARGET_PGHOST" PGPORT="$TARGET_PGPORT"
  export DB_APP_NAME DB_MANAGEMENT_NAME
  export DB_APP_OWNER_USER DB_APP_OWNER_PASSWORD
  export DB_APP_MIGRATOR_USER DB_APP_MIGRATOR_PASSWORD
  export DB_MANAGEMENT_OWNER_USER DB_MANAGEMENT_OWNER_PASSWORD
  export DB_MANAGEMENT_MIGRATOR_USER DB_MANAGEMENT_MIGRATOR_PASSWORD

  # Bootstrap scripts call psql without passwords (local socket/trust in the Postgres
  # container). Over TCP pick the password matching the requested --username.
  psql() {
    local user="${PGUSER:-$DB_APP_OWNER_USER}"
    local prev=""
    local arg
    for arg in "$@"; do
      if [[ "$prev" == "--username" || "$prev" == "-U" ]]; then
        user="$arg"
      fi
      case "$arg" in
      --username=*) user="${arg#--username=}" ;;
      -U*) user="${arg#-U}" ;;
      esac
      prev="$arg"
    done
    local pass="$DB_APP_OWNER_PASSWORD"
    if [[ -n "${DB_APP_MIGRATOR_USER:-}" && "$user" == "$DB_APP_MIGRATOR_USER" ]]; then
      pass="$DB_APP_MIGRATOR_PASSWORD"
    elif [[ -n "${DB_MANAGEMENT_OWNER_USER:-}" && "$user" == "$DB_MANAGEMENT_OWNER_USER" ]]; then
      pass="$DB_MANAGEMENT_OWNER_PASSWORD"
    elif [[ -n "${DB_MANAGEMENT_MIGRATOR_USER:-}" && "$user" == "$DB_MANAGEMENT_MIGRATOR_USER" ]]; then
      pass="$DB_MANAGEMENT_MIGRATOR_PASSWORD"
    fi
    PGPASSWORD="$pass" command psql "$@"
  }
  export -f psql

  run_0001() {
    bash "$INIT1"
  }

  run_0002() {
    bash "$INIT2"
  }
else
  run_0001() {
    docker exec -i \
      -e "DB_APP_OWNER_USER=${DB_APP_OWNER_USER}" \
      -e "DB_APP_OWNER_PASSWORD=${DB_APP_OWNER_PASSWORD}" \
      -e "DB_APP_MIGRATOR_USER=${DB_APP_MIGRATOR_USER}" \
      -e "DB_APP_MIGRATOR_PASSWORD=${DB_APP_MIGRATOR_PASSWORD}" \
      -e "DB_APP_NAME=${DB_APP_NAME}" \
      -e "DB_APP_READ_WRITE_USER=${DB_APP_READ_WRITE_USER}" \
      -e "DB_APP_READ_WRITE_PASSWORD=${DB_APP_READ_WRITE_PASSWORD}" \
      -e "DB_APP_READ_USER=${DB_APP_READ_USER}" \
      -e "DB_APP_READ_PASSWORD=${DB_APP_READ_PASSWORD}" \
      "$CONTAINER" \
      bash "$INIT1"
  }

  run_0002() {
    docker exec -i \
      -e "DB_APP_OWNER_USER=${DB_APP_OWNER_USER}" \
      -e "DB_APP_OWNER_PASSWORD=${DB_APP_OWNER_PASSWORD}" \
      -e "DB_APP_NAME=${DB_APP_NAME}" \
      -e "DB_MANAGEMENT_NAME=${DB_MANAGEMENT_NAME:-metaboost_management}" \
      -e "DB_MANAGEMENT_OWNER_USER=${DB_MANAGEMENT_OWNER_USER}" \
      -e "DB_MANAGEMENT_OWNER_PASSWORD=${DB_MANAGEMENT_OWNER_PASSWORD}" \
      -e "DB_MANAGEMENT_MIGRATOR_USER=${DB_MANAGEMENT_MIGRATOR_USER}" \
      -e "DB_MANAGEMENT_MIGRATOR_PASSWORD=${DB_MANAGEMENT_MIGRATOR_PASSWORD}" \
      -e "DB_MANAGEMENT_READ_WRITE_USER=${DB_MANAGEMENT_READ_WRITE_USER}" \
      -e "DB_MANAGEMENT_READ_WRITE_PASSWORD=${DB_MANAGEMENT_READ_WRITE_PASSWORD}" \
      -e "DB_MANAGEMENT_READ_USER=${DB_MANAGEMENT_READ_USER}" \
      -e "DB_MANAGEMENT_READ_PASSWORD=${DB_MANAGEMENT_READ_PASSWORD}" \
      "$CONTAINER" \
      bash "$INIT2"
  }
fi

case "$STEP" in
1) run_0001 ;;
2) run_0002 ;;
all) run_0001 && run_0002 ;;
esac
