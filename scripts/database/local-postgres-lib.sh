#!/usr/bin/env bash
# Shared helpers for local Postgres setup/init in host and org-sandbox container modes.
# Callers must source scripts/local-env/runtime-mode.sh before this file.

# Load db.env credentials while keeping the runtime-local host/port
# (host: 127.0.0.1:5532; container: Docker DNS service on in-network :5432).
local_pg_load_db_env() {
  local repo_root="$1"
  local db_env="$repo_root/infra/config/local/db.env"
  if [ ! -f "$db_env" ]; then
    echo "Missing $db_env; run 'make local_env_setup' first." >&2
    return 1
  fi

  local target_host target_port
  target_host="$(local_pg_host)"
  target_port="$(local_pg_port)"

  set -a
  # shellcheck disable=SC1090
  . "$db_env"
  set +a

  LOCAL_REPO_ROOT="$repo_root"
  LOCAL_PG_CONTAINER="${LOCAL_PG_CONTAINER:-metaboost_local_postgres}"
  DB_HOST="$target_host"
  DB_PORT="$target_port"
  export DB_HOST DB_PORT

  : "${DB_APP_OWNER_USER:?Missing DB_APP_OWNER_USER in db.env}"
  : "${DB_APP_OWNER_PASSWORD:?Missing DB_APP_OWNER_PASSWORD in db.env}"
}

local_pg_container_running() {
  command -v docker >/dev/null 2>&1 &&
    docker ps -q -f "name=^/${LOCAL_PG_CONTAINER}$" 2>/dev/null | grep -q .
}

local_pg_ready() {
  if is_org_sandbox_container; then
    local retries="${LOCAL_PG_WAIT_RETRIES:-10}"
    local i
    for ((i = 0; i < retries; i++)); do
      if PGPASSWORD="${DB_APP_OWNER_PASSWORD:-}" psql \
        -h "$DB_HOST" -p "$DB_PORT" -U "$DB_APP_OWNER_USER" \
        -d postgres -tAc 'SELECT 1' >/dev/null 2>&1; then
        return 0
      fi
      sleep 1
    done
    return 1
  fi
  local_pg_container_running
}

local_pg_describe_target() {
  if is_org_sandbox_container; then
    printf '%s:%s' "$DB_HOST" "$DB_PORT"
  else
    printf '%s' "$LOCAL_PG_CONTAINER"
  fi
}

local_pg_psql_as() {
  local user="$1"
  local password="$2"
  local db="$3"
  shift 3
  if is_org_sandbox_container; then
    PGPASSWORD="$password" psql \
      -h "$DB_HOST" -p "$DB_PORT" -U "$user" \
      -d "$db" -v ON_ERROR_STOP=1 "$@"
  else
    docker exec -i "$LOCAL_PG_CONTAINER" psql \
      -U "$user" -d "$db" -v ON_ERROR_STOP=1 "$@"
  fi
}

local_pg_psql() {
  local db="$1"
  shift
  local_pg_psql_as "$DB_APP_OWNER_USER" "$DB_APP_OWNER_PASSWORD" "$db" "$@"
}

local_pg_ensure_database_owner() {
  local db="$1"
  local owner="$2"
  local current_owner
  current_owner="$(
    local_pg_psql postgres -tAc \
      "SELECT pg_get_userbyid(datdba) FROM pg_database WHERE datname = '${db}'"
  )"
  if [ "$current_owner" != "$owner" ]; then
    echo "Setting owner of database $db to $owner..."
    local_pg_psql postgres -c "ALTER DATABASE \"$db\" OWNER TO \"$owner\";"
  fi
}

local_pg_ensure_uuid_ossp_extension() {
  local database="$1"
  local db="$2"
  local owner_user owner_password

  case "$database" in
    app)
      owner_user="$DB_APP_OWNER_USER"
      owner_password="$DB_APP_OWNER_PASSWORD"
      ;;
    management)
      owner_user="$DB_MANAGEMENT_OWNER_USER"
      owner_password="$DB_MANAGEMENT_OWNER_PASSWORD"
      ;;
    *)
      echo "Unknown database kind for uuid-ossp extension: $database" >&2
      return 1
      ;;
  esac

  if [ -z "$owner_user" ] || [ -z "$owner_password" ]; then
    echo "Missing $database database owner credentials for uuid-ossp extension." >&2
    return 1
  fi

  local_pg_ensure_database_owner "$db" "$owner_user"
  echo "Ensuring uuid-ossp extension in $db as $owner_user..."
  local_pg_psql_as "$owner_user" "$owner_password" "$db" \
    -c 'CREATE EXTENSION IF NOT EXISTS "uuid-ossp";'
}

local_pg_database_exists() {
  local db="$1"
  local out
  out="$(local_pg_psql postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '${db}'")"
  [ "$out" = "1" ]
}

local_pg_run_migrations() {
  local database="$1"
  local db_name="$2"
  local script="$LOCAL_REPO_ROOT/scripts/database/run-linear-migrations.sh"
  if [ "$database" = "app" ]; then
    METABOOST_LOCAL_PG_CONTAINER="$LOCAL_PG_CONTAINER" \
      DB_HOST="$DB_HOST" DB_PORT="$DB_PORT" DB_APP_NAME="$db_name" \
      DB_APP_MIGRATOR_USER="$DB_APP_MIGRATOR_USER" \
      DB_APP_MIGRATOR_PASSWORD="$DB_APP_MIGRATOR_PASSWORD" \
      bash "$script" --database app
  else
    METABOOST_LOCAL_PG_CONTAINER="$LOCAL_PG_CONTAINER" \
      DB_HOST="$DB_HOST" DB_PORT="$DB_PORT" DB_MANAGEMENT_NAME="$db_name" \
      DB_MANAGEMENT_MIGRATOR_USER="$DB_MANAGEMENT_MIGRATOR_USER" \
      DB_MANAGEMENT_MIGRATOR_PASSWORD="$DB_MANAGEMENT_MIGRATOR_PASSWORD" \
      bash "$script" --database management
  fi
}

local_pg_verify_bootstrap_contract() {
  local app_db="$1"
  local management_db="$2"
  local script="$LOCAL_REPO_ROOT/infra/k8s/base/ops/source/database/runner/verify-bootstrap-contract.sh"

  if [ ! -f "$script" ]; then
    echo "Missing bootstrap contract verifier: $script" >&2
    return 1
  fi

  if is_org_sandbox_container; then
    DB_APP_NAME="$app_db" \
      DB_MANAGEMENT_NAME="$management_db" \
      DB_HOST="$DB_HOST" \
      DB_PORT="$DB_PORT" \
      bash "$script"
    return
  fi

  local required_vars=(
    DB_APP_NAME
    DB_MANAGEMENT_NAME
    DB_APP_OWNER_USER
    DB_APP_OWNER_PASSWORD
    DB_APP_READ_WRITE_USER
    DB_APP_READ_WRITE_PASSWORD
    DB_APP_READ_USER
    DB_APP_READ_PASSWORD
    DB_MANAGEMENT_OWNER_USER
    DB_MANAGEMENT_OWNER_PASSWORD
    DB_MANAGEMENT_READ_WRITE_USER
    DB_MANAGEMENT_READ_WRITE_PASSWORD
    DB_MANAGEMENT_READ_USER
    DB_MANAGEMENT_READ_PASSWORD
  )
  local exec_env_args=()
  local var
  for var in "${required_vars[@]}"; do
    exec_env_args+=(-e "$var")
  done

  DB_HOST="localhost" \
    DB_PORT="5432" \
    DB_APP_NAME="$app_db" \
    DB_MANAGEMENT_NAME="$management_db" \
    docker exec -i \
    -e DB_HOST \
    -e DB_PORT \
    "${exec_env_args[@]}" \
    "$LOCAL_PG_CONTAINER" \
    bash -s <"$script"
}

local_pg_seed_app_database() {
  local db="$1"
  local existing
  existing="$(
    local_pg_psql "$db" -tAc \
      "SELECT 1 FROM user_credentials WHERE email = 'localdev@example.com' LIMIT 1;" 2>/dev/null ||
      true
  )"
  if [ "$existing" = "1" ]; then
    echo "Local dev seed account already exists in $db; skipping seed."
    return 0
  fi

  local seed_file="$LOCAL_REPO_ROOT/infra/k8s/base/db/source/bootstrap/0008_seed_local_user.sql"
  if [ ! -f "$seed_file" ]; then
    echo "Missing seed file: $seed_file" >&2
    return 1
  fi
  echo "Seeding local dev account into $db..."
  if is_org_sandbox_container; then
    PGPASSWORD="$DB_APP_OWNER_PASSWORD" psql \
      -h "$DB_HOST" -p "$DB_PORT" -U "$DB_APP_OWNER_USER" \
      -d "$db" -v ON_ERROR_STOP=1 -f "$seed_file"
  else
    docker exec -i "$LOCAL_PG_CONTAINER" psql \
      -U "$DB_APP_OWNER_USER" -d "$db" -v ON_ERROR_STOP=1 <"$seed_file"
  fi
}

local_pg_create_app_database() {
  local db="$1"
  echo "Creating app database $db and applying migrations..."
  local_pg_psql postgres -c "CREATE DATABASE \"$db\" OWNER \"$DB_APP_OWNER_USER\";"
  local_pg_psql "$db" -c \
    "GRANT CONNECT ON DATABASE \"$db\" TO \"$DB_APP_MIGRATOR_USER\", \"$DB_APP_READ_USER\", \"$DB_APP_READ_WRITE_USER\"; GRANT USAGE, CREATE ON SCHEMA public TO \"$DB_APP_MIGRATOR_USER\";"
  local_pg_ensure_uuid_ossp_extension app "$db"
  local_pg_run_migrations app "$db"
  local_pg_psql "$db" -c \
    "GRANT USAGE ON SCHEMA public TO \"$DB_APP_READ_USER\", \"$DB_APP_READ_WRITE_USER\"; GRANT SELECT ON ALL TABLES IN SCHEMA public TO \"$DB_APP_READ_USER\"; GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO \"$DB_APP_READ_USER\"; GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public TO \"$DB_APP_READ_WRITE_USER\"; GRANT SELECT, USAGE, UPDATE ON ALL SEQUENCES IN SCHEMA public TO \"$DB_APP_READ_WRITE_USER\";"
  local_pg_seed_app_database "$db"
}

local_pg_create_management_database() {
  local db="$1"
  echo "Creating management database $db and applying migrations..."
  local_pg_psql postgres -c \
    "CREATE DATABASE \"$db\" OWNER \"$DB_MANAGEMENT_OWNER_USER\";"
  local_pg_psql postgres -c \
    "GRANT CONNECT ON DATABASE \"$db\" TO \"$DB_MANAGEMENT_MIGRATOR_USER\", \"$DB_MANAGEMENT_READ_USER\", \"$DB_MANAGEMENT_READ_WRITE_USER\";"
  local_pg_psql "$db" -c \
    "GRANT USAGE, CREATE ON SCHEMA public TO \"$DB_MANAGEMENT_MIGRATOR_USER\";"
  local_pg_ensure_uuid_ossp_extension management "$db"
  local_pg_run_migrations management "$db"
  local_pg_psql "$db" -c \
    "GRANT USAGE ON SCHEMA public TO \"$DB_MANAGEMENT_READ_USER\", \"$DB_MANAGEMENT_READ_WRITE_USER\"; GRANT SELECT ON ALL TABLES IN SCHEMA public TO \"$DB_MANAGEMENT_READ_USER\"; GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO \"$DB_MANAGEMENT_READ_USER\"; GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public TO \"$DB_MANAGEMENT_READ_WRITE_USER\"; GRANT SELECT, USAGE, UPDATE ON ALL SEQUENCES IN SCHEMA public TO \"$DB_MANAGEMENT_READ_WRITE_USER\";"
}
