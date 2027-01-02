#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$REPO_ROOT"

# shellcheck source=./runtime-mode.sh
source "$SCRIPT_DIR/runtime-mode.sh"

OVERRIDES_DIR="dev/env-overrides/local"

DB_ENV="infra/config/local/db.env"
KEYVALDB_SOURCE_ONLY_ENV="infra/config/local/valkey-source-only.env"
KEYVALDB_ENV="infra/config/local/valkey.env"
API_INFRA_ENV="infra/config/local/api.env"
WEB_INFRA_ENV="infra/config/local/web.env"
WEB_SIDECAR_INFRA_ENV="infra/config/local/web-sidecar.env"
MANAGEMENT_API_INFRA_ENV="infra/config/local/management-api.env"
MANAGEMENT_WEB_INFRA_ENV="infra/config/local/management-web.env"
MANAGEMENT_WEB_SIDECAR_INFRA_ENV="infra/config/local/management-web-sidecar.env"
API_APP_ENV="apps/api/.env"
WEB_APP_ENV="apps/web/.env.local"
MANAGEMENT_API_APP_ENV="apps/management-api/.env"
MANAGEMENT_WEB_APP_ENV="apps/management-web/.env.local"
WEB_SIDECAR_APP_ENV="apps/web/sidecar/.env"
MANAGEMENT_WEB_SIDECAR_APP_ENV="apps/management-web/sidecar/.env"

sync_missing_keys_from_template() {
  local target_file="$1"
  local template_file="$2"
  local line key

  [ -f "$target_file" ] || return 0
  [ -f "$template_file" ] || return 0

  while IFS= read -r line || [ -n "$line" ]; do
    case "$line" in
      '' | '#'*)
        continue
        ;;
    esac
    key="${line%%=*}"
    if ! grep -q -E "^${key}=" "$target_file" 2>/dev/null; then
      echo "$line" >>"$target_file"
    fi
  done <"$template_file"
}

ensure_env_file_from_template() {
  local output_file="$1"
  local template_file="$2"

  if [ -f "$output_file" ]; then
    sync_missing_keys_from_template "$output_file" "$template_file"
  else
    cp "$template_file" "$output_file"
  fi
}

write_valkey_split_from_template() {
  local template_file="$1"
  local source_only_out="$2"
  local valkey_out="$3"
  local source_tmp valkey_tmp

  source_tmp="$(mktemp)"
  valkey_tmp="$(mktemp)"

  grep -E '^KEYVALDB_[A-Z0-9_]*_SOURCE_ONLY=' "$template_file" >"$source_tmp" || true
  grep -E '^KEYVALDB_[A-Z0-9_]*=' "$template_file" | grep -Ev '_SOURCE_ONLY=' >"$valkey_tmp" || true

  if [ -f "$source_only_out" ]; then
    sync_missing_keys_from_template "$source_only_out" "$source_tmp"
  else
    cp "$source_tmp" "$source_only_out"
  fi

  if [ -f "$valkey_out" ]; then
    sync_missing_keys_from_template "$valkey_out" "$valkey_tmp"
  else
    cp "$valkey_tmp" "$valkey_out"
  fi

  rm -f "$source_tmp" "$valkey_tmp"
}

# Ensure all required env files exist (seed from canonical templates/examples when missing)
mkdir -p infra/config/local
ensure_env_file_from_template "$DB_ENV" "infra/config/env-templates/db.env.example"
write_valkey_split_from_template "infra/config/env-templates/keyvaldb.env.example" "$KEYVALDB_SOURCE_ONLY_ENV" "$KEYVALDB_ENV"
ensure_env_file_from_template "$API_INFRA_ENV" "infra/config/env-templates/api.env.example"
ensure_env_file_from_template "$WEB_SIDECAR_INFRA_ENV" "infra/config/env-templates/web-sidecar.env.example"
ensure_env_file_from_template "$WEB_INFRA_ENV" "infra/config/env-templates/web.env.example"
ensure_env_file_from_template "$MANAGEMENT_API_INFRA_ENV" "infra/config/env-templates/management-api.env.example"
ensure_env_file_from_template "$MANAGEMENT_WEB_SIDECAR_INFRA_ENV" "infra/config/env-templates/management-web-sidecar.env.example"
ensure_env_file_from_template "$MANAGEMENT_WEB_INFRA_ENV" "infra/config/env-templates/management-web.env.example"
ensure_env_file_from_template "$API_APP_ENV" "apps/api/.env.example"
ensure_env_file_from_template "$WEB_APP_ENV" "apps/web/.env.example"
ensure_env_file_from_template "$MANAGEMENT_API_APP_ENV" "apps/management-api/.env.example"
ensure_env_file_from_template "$MANAGEMENT_WEB_APP_ENV" "apps/management-web/.env.example"
mkdir -p apps/web/sidecar apps/management-web/sidecar
ensure_env_file_from_template "$WEB_SIDECAR_APP_ENV" "apps/web/sidecar/.env.example"
ensure_env_file_from_template "$MANAGEMENT_WEB_SIDECAR_APP_ENV" "apps/management-web/sidecar/.env.example"

# Helpers for applying override values
escape_sed_replacement() {
  printf '%s' "$1" | sed -e 's/[\/&]/\\&/g'
}

trim_quotes() {
  local value="$1"
  value="${value%\"}"
  value="${value#\"}"
  value="${value%\'}"
  value="${value#\'}"
  printf '%s' "$value"
}

get_var() {
  local file="$1" var="$2" line
  [ -f "$file" ] || return 0
  line="$(grep -E "^${var}=" "$file" 2>/dev/null | head -n 1 || true)"
  [ -n "$line" ] || return 0
  trim_quotes "${line#*=}"
}

upsert_var() {
  local file="$1" var="$2" value="${3-}" replacement
  [ -f "$file" ] || return 0
  if [ -z "$value" ]; then
    replacement="${var}="
  else
    replacement="${var}=\"$(escape_sed_replacement "$value")\""
  fi
  if grep -q -E "^${var}=" "$file" 2>/dev/null; then
    sed -i.bak "s|^${var}=.*|${replacement}|" "$file"
    rm -f "${file}.bak"
  else
    echo "$replacement" >>"$file"
  fi
}

# Try get_var on each file:var; if any non-empty return it; else run generator.
first_non_empty_or_generate() {
  local generator="$1"
  shift
  local pair file var current
  for pair in "$@"; do
    file="${pair%%:*}"
    var="${pair#*:}"
    current="$(get_var "$file" "$var")"
    if [ -n "$current" ]; then
      printf '%s' "$current"
      return 0
    fi
  done
  "$generator"
}

generate_hex_32() {
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -hex 32 | tr -d '\n'
    return 0
  fi
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
}

load_overrides() {
  if [ -d "$OVERRIDES_DIR" ]; then
    for file in "$OVERRIDES_DIR"/*.env; do
      [ -f "$file" ] || continue
      set -a
      # shellcheck disable=SC1090
      . "$file"
      set +a
    done
  fi
}

apply_override() {
  local var="$1"
  shift
  local value="${!var:-}"
  local file
  [ -n "$value" ] || return 0
  for file in "$@"; do
    upsert_var "$file" "$var" "$value"
  done
}

# Resolve this checkout's worktree slot into SLOT_* vars so they do not collide with overrides (e.g. MAILER_PORT).
eval "$(bash "$SCRIPT_DIR/resolve-slot-env.sh" | sed 's/^export /export SLOT_/')"

# Locate primary checkout so linked worktrees reuse shared backing-container DB/Valkey passwords.
# Inside org-sandbox the host primary checkout is not mounted; an explicit METABOOST_PRIMARY_ROOT
# can point at a readable copy, otherwise injected environment credentials or an already-populated
# worktree env are required (never silently generate mismatched passwords for shared services).
PRIMARY_ROOT=""
if [ -n "${METABOOST_PRIMARY_ROOT:-}" ]; then
  if [ -d "$METABOOST_PRIMARY_ROOT" ]; then
    PRIMARY_ROOT="$(cd "$METABOOST_PRIMARY_ROOT" && pwd)"
  else
    echo "setup.sh: METABOOST_PRIMARY_ROOT is not a directory: $METABOOST_PRIMARY_ROOT" >&2
    exit 1
  fi
else
  _primary_candidate="$REPO_ROOT"
  if _git_common_dir="$(git -C "$REPO_ROOT" rev-parse --git-common-dir 2>/dev/null)"; then
    if [ -d "$_git_common_dir" ]; then
      _primary_candidate="$(cd "$_git_common_dir/.." && pwd)"
    elif [ -d "$REPO_ROOT/$_git_common_dir" ]; then
      _primary_candidate="$(cd "$REPO_ROOT/$_git_common_dir/.." && pwd)"
    fi
  fi
  if [ -f "$_primary_candidate/$DB_ENV" ] || [ -f "$_primary_candidate/$KEYVALDB_ENV" ]; then
    PRIMARY_ROOT="$_primary_candidate"
  fi
  unset _primary_candidate
fi
unset _git_common_dir
PRIMARY_DB_ENV=""
PRIMARY_KEYVALDB_ENV=""
if [ -n "$PRIMARY_ROOT" ]; then
  PRIMARY_DB_ENV="$PRIMARY_ROOT/$DB_ENV"
  PRIMARY_KEYVALDB_ENV="$PRIMARY_ROOT/$KEYVALDB_ENV"
fi

# Load override files (from home dir via symlink or in-repo)
load_overrides

shared_secret_value() {
  local var="$1"
  local primary_file="$2"
  local target_file="$3"
  local current
  if is_org_sandbox_container; then
    current="${!var:-}"
    if [ -n "$current" ]; then
      printf '%s' "$current"
      return 0
    fi
  fi
  if [ -n "$primary_file" ]; then
    current="$(get_var "$primary_file" "$var")"
    if [ -n "$current" ]; then
      printf '%s' "$current"
      return 0
    fi
  fi
  current="$(get_var "$target_file" "$var")"
  if [ -n "$current" ]; then
    printf '%s' "$current"
    return 0
  fi
  return 1
}

resolve_shared_secret() {
  local var="$1"
  local primary_file="$2"
  local target_file="$3"
  local value
  value="$(shared_secret_value "$var" "$primary_file" "$target_file" || true)"
  if [ -n "$value" ]; then
    printf '%s' "$value"
    return 0
  fi
  generate_hex_32
}

SHARED_DB_SECRET_VARS=(
  DB_APP_OWNER_PASSWORD
  DB_APP_MIGRATOR_PASSWORD
  DB_APP_READ_WRITE_PASSWORD
  DB_APP_READ_PASSWORD
  DB_MANAGEMENT_OWNER_PASSWORD
  DB_MANAGEMENT_MIGRATOR_PASSWORD
  DB_MANAGEMENT_READ_WRITE_PASSWORD
  DB_MANAGEMENT_READ_PASSWORD
)
SHARED_KEYVALDB_SECRET_VARS=(KEYVALDB_PASSWORD)

if is_org_sandbox_container; then
  missing_shared_secrets=()
  for _secret_var in "${SHARED_DB_SECRET_VARS[@]}"; do
    if ! shared_secret_value "$_secret_var" "$PRIMARY_DB_ENV" "$DB_ENV" >/dev/null; then
      missing_shared_secrets+=("$_secret_var")
    fi
  done
  for _secret_var in "${SHARED_KEYVALDB_SECRET_VARS[@]}"; do
    if ! shared_secret_value "$_secret_var" "$PRIMARY_KEYVALDB_ENV" "$KEYVALDB_ENV" >/dev/null; then
      missing_shared_secrets+=("$_secret_var")
    fi
  done
  if [ "${#missing_shared_secrets[@]}" -gt 0 ]; then
    {
      echo "setup.sh: container mode cannot resolve the shared Postgres/Valkey credentials."
      echo "Fresh random passwords would not match the shared metaboost_local_postgres / metaboost_local_valkey containers."
      echo "Missing keys: ${missing_shared_secrets[*]}"
      echo ""
      echo "Provide the shared credentials in one of these ways, then rerun make local_env_setup / local_env_worktree_setup:"
      echo "  1. Keep the existing worktree infra/config/local/db.env and infra/config/local/valkey.env values."
      echo "  2. Set METABOOST_PRIMARY_ROOT to a readable primary checkout root containing those env files."
      echo "  3. Inject the keys as environment variables (for example org-sandbox --with-dev-secrets from"
      echo "     OpenBao secret/dev/sandbox/metaboost): the DB_*_PASSWORD keys and KEYVALDB_PASSWORD."
    } >&2
    exit 1
  fi
  unset missing_shared_secrets _secret_var
fi

# Generate all secrets in setup.sh (hex_32 for all locally generated secrets; reuse existing from primary checkout
# first when in a linked worktree so shared metaboost_local_postgres / metaboost_local_valkey passwords stay in sync).
# Which keys are autogenerated is documented in canonical env templates and must stay aligned with env template local_generator behavior.
# API and management-api use different JWT secrets.
DB_APP_OWNER_PASSWORD="$(resolve_shared_secret DB_APP_OWNER_PASSWORD "$PRIMARY_DB_ENV" "$DB_ENV")"
DB_APP_MIGRATOR_PASSWORD="$(resolve_shared_secret DB_APP_MIGRATOR_PASSWORD "$PRIMARY_DB_ENV" "$DB_ENV")"
DB_APP_READ_WRITE_PASSWORD="$(resolve_shared_secret DB_APP_READ_WRITE_PASSWORD "$PRIMARY_DB_ENV" "$DB_ENV")"
DB_APP_READ_PASSWORD="$(resolve_shared_secret DB_APP_READ_PASSWORD "$PRIMARY_DB_ENV" "$DB_ENV")"
DB_MANAGEMENT_OWNER_PASSWORD="$(resolve_shared_secret DB_MANAGEMENT_OWNER_PASSWORD "$PRIMARY_DB_ENV" "$DB_ENV")"
DB_MANAGEMENT_MIGRATOR_PASSWORD="$(resolve_shared_secret DB_MANAGEMENT_MIGRATOR_PASSWORD "$PRIMARY_DB_ENV" "$DB_ENV")"
DB_MANAGEMENT_READ_WRITE_PASSWORD="$(resolve_shared_secret DB_MANAGEMENT_READ_WRITE_PASSWORD "$PRIMARY_DB_ENV" "$DB_ENV")"
DB_MANAGEMENT_READ_PASSWORD="$(resolve_shared_secret DB_MANAGEMENT_READ_PASSWORD "$PRIMARY_DB_ENV" "$DB_ENV")"
KEYVALDB_PASSWORD="$(resolve_shared_secret KEYVALDB_PASSWORD "$PRIMARY_KEYVALDB_ENV" "$KEYVALDB_ENV")"
API_AUTH_JWT_SECRET="$(first_non_empty_or_generate generate_hex_32 "$API_INFRA_ENV:AUTH_JWT_SECRET" "$API_APP_ENV:AUTH_JWT_SECRET")"
MANAGEMENT_API_AUTH_JWT_SECRET="$(first_non_empty_or_generate generate_hex_32 "$MANAGEMENT_API_INFRA_ENV:AUTH_JWT_SECRET" "$MANAGEMENT_API_APP_ENV:AUTH_JWT_SECRET")"

upsert_var "$DB_ENV" "DB_APP_OWNER_PASSWORD" "$DB_APP_OWNER_PASSWORD"
upsert_var "$DB_ENV" "DB_APP_MIGRATOR_PASSWORD" "$DB_APP_MIGRATOR_PASSWORD"
upsert_var "$DB_ENV" "DB_APP_READ_WRITE_PASSWORD" "$DB_APP_READ_WRITE_PASSWORD"
upsert_var "$DB_ENV" "DB_APP_READ_PASSWORD" "$DB_APP_READ_PASSWORD"
upsert_var "$DB_ENV" "DB_MANAGEMENT_OWNER_PASSWORD" "$DB_MANAGEMENT_OWNER_PASSWORD"
upsert_var "$DB_ENV" "DB_MANAGEMENT_MIGRATOR_PASSWORD" "$DB_MANAGEMENT_MIGRATOR_PASSWORD"
upsert_var "$DB_ENV" "DB_MANAGEMENT_READ_WRITE_PASSWORD" "$DB_MANAGEMENT_READ_WRITE_PASSWORD"
upsert_var "$DB_ENV" "DB_MANAGEMENT_READ_PASSWORD" "$DB_MANAGEMENT_READ_PASSWORD"
upsert_var "$KEYVALDB_ENV" "KEYVALDB_PASSWORD" "$KEYVALDB_PASSWORD"

for f in "$API_APP_ENV" "$API_INFRA_ENV"; do
  upsert_var "$f" "AUTH_JWT_SECRET" "$API_AUTH_JWT_SECRET"
  upsert_var "$f" "DB_APP_READ_PASSWORD" "$DB_APP_READ_PASSWORD"
  upsert_var "$f" "DB_APP_READ_WRITE_PASSWORD" "$DB_APP_READ_WRITE_PASSWORD"
  upsert_var "$f" "KEYVALDB_PASSWORD" "$KEYVALDB_PASSWORD"
done
for f in "$MANAGEMENT_API_APP_ENV" "$MANAGEMENT_API_INFRA_ENV"; do
  upsert_var "$f" "AUTH_JWT_SECRET" "$MANAGEMENT_API_AUTH_JWT_SECRET"
  upsert_var "$f" "DB_APP_READ_PASSWORD" "$DB_APP_READ_PASSWORD"
  upsert_var "$f" "DB_APP_READ_WRITE_PASSWORD" "$DB_APP_READ_WRITE_PASSWORD"
  upsert_var "$f" "DB_MANAGEMENT_READ_PASSWORD" "$DB_MANAGEMENT_READ_PASSWORD"
  upsert_var "$f" "DB_MANAGEMENT_READ_WRITE_PASSWORD" "$DB_MANAGEMENT_READ_WRITE_PASSWORD"
  upsert_var "$f" "KEYVALDB_PASSWORD" "$KEYVALDB_PASSWORD"
done

# Sync app-facing DB names and usernames from db.env (template-seeded canonical values only; no legacy key aliases).
db_app_name_val="$(get_var "$DB_ENV" DB_APP_NAME)"
db_app_read_user_val="$(get_var "$DB_ENV" DB_APP_READ_USER)"
db_app_rw_user_val="$(get_var "$DB_ENV" DB_APP_READ_WRITE_USER)"
mgmt_db_name_val="$(get_var "$DB_ENV" DB_MANAGEMENT_NAME)"
mgmt_rw_user_val="$(get_var "$DB_ENV" DB_MANAGEMENT_READ_WRITE_USER)"
for _req in "DB_APP_NAME:$db_app_name_val" "DB_APP_READ_USER:$db_app_read_user_val" "DB_APP_READ_WRITE_USER:$db_app_rw_user_val" "DB_MANAGEMENT_NAME:$mgmt_db_name_val" "DB_MANAGEMENT_READ_WRITE_USER:$mgmt_rw_user_val"; do
  _k="${_req%%:*}"
  _v="${_req#*:}"
  if [ -z "$_v" ]; then
    echo "setup.sh: missing ${_k} in ${DB_ENV} (seed from template or fix local env values)." >&2
    exit 1
  fi
done
unset _req _k _v
for f in "$API_INFRA_ENV"; do
  upsert_var "$f" "DB_APP_NAME" "$db_app_name_val"
  upsert_var "$f" "DB_APP_READ_USER" "$db_app_read_user_val"
  upsert_var "$f" "DB_APP_READ_WRITE_USER" "$db_app_rw_user_val"
  upsert_var "$f" "KEYVALDB_DB" "0"
done
for f in "$MANAGEMENT_API_INFRA_ENV"; do
  upsert_var "$f" "DB_APP_NAME" "$db_app_name_val"
  upsert_var "$f" "DB_APP_READ_USER" "$db_app_read_user_val"
  upsert_var "$f" "DB_APP_READ_WRITE_USER" "$db_app_rw_user_val"
  upsert_var "$f" "DB_MANAGEMENT_NAME" "$mgmt_db_name_val"
  upsert_var "$f" "DB_MANAGEMENT_READ_WRITE_USER" "$mgmt_rw_user_val"
  upsert_var "$f" "KEYVALDB_DB" "0"
done

# Host app envs get slot-derived DB names, Valkey DB index, ports, CORS origins, and server URLs.
upsert_var "$API_APP_ENV" "DB_APP_NAME" "$SLOT_DB_APP_NAME"
upsert_var "$API_APP_ENV" "DB_APP_READ_USER" "$db_app_read_user_val"
upsert_var "$API_APP_ENV" "DB_APP_READ_WRITE_USER" "$db_app_rw_user_val"
upsert_var "$API_APP_ENV" "KEYVALDB_DB" "$SLOT_KEYVALDB_DB"
upsert_var "$API_APP_ENV" "API_PORT" "$SLOT_API_PORT"
upsert_var "$API_APP_ENV" "API_PUBLIC_BASE_URL" "http://localhost:${SLOT_API_PORT}"
upsert_var "$API_APP_ENV" "API_SERVER_BASE_URL" "http://localhost:${SLOT_API_PORT}"
upsert_var "$API_APP_ENV" "WEB_PORT" "$SLOT_WEB_PORT"
upsert_var "$API_APP_ENV" "WEB_BASE_URL" "http://localhost:${SLOT_WEB_PORT}"
upsert_var "$API_APP_ENV" "API_MESSAGES_TERMS_OF_SERVICE_URL" "http://localhost:${SLOT_WEB_PORT}/terms"
upsert_var "$API_APP_ENV" "API_CORS_ORIGINS" "http://localhost:${SLOT_WEB_PORT}"

upsert_var "$MANAGEMENT_API_APP_ENV" "DB_APP_NAME" "$SLOT_DB_APP_NAME"
upsert_var "$MANAGEMENT_API_APP_ENV" "DB_APP_READ_USER" "$db_app_read_user_val"
upsert_var "$MANAGEMENT_API_APP_ENV" "DB_APP_READ_WRITE_USER" "$db_app_rw_user_val"
upsert_var "$MANAGEMENT_API_APP_ENV" "DB_MANAGEMENT_NAME" "$SLOT_DB_MANAGEMENT_NAME"
upsert_var "$MANAGEMENT_API_APP_ENV" "DB_MANAGEMENT_READ_WRITE_USER" "$mgmt_rw_user_val"
upsert_var "$MANAGEMENT_API_APP_ENV" "KEYVALDB_DB" "$SLOT_KEYVALDB_DB"
upsert_var "$MANAGEMENT_API_APP_ENV" "API_PORT" "$SLOT_API_PORT"
upsert_var "$MANAGEMENT_API_APP_ENV" "API_PUBLIC_BASE_URL" "http://localhost:${SLOT_API_PORT}"
upsert_var "$MANAGEMENT_API_APP_ENV" "API_SERVER_BASE_URL" "http://localhost:${SLOT_API_PORT}"
upsert_var "$MANAGEMENT_API_APP_ENV" "WEB_PORT" "$SLOT_WEB_PORT"
upsert_var "$MANAGEMENT_API_APP_ENV" "WEB_BASE_URL" "http://localhost:${SLOT_WEB_PORT}"
upsert_var "$MANAGEMENT_API_APP_ENV" "MANAGEMENT_API_PORT" "$SLOT_MANAGEMENT_API_PORT"
upsert_var "$MANAGEMENT_API_APP_ENV" "MANAGEMENT_API_PUBLIC_BASE_URL" "http://localhost:${SLOT_MANAGEMENT_API_PORT}"
upsert_var "$MANAGEMENT_API_APP_ENV" "MANAGEMENT_API_SERVER_BASE_URL" "http://localhost:${SLOT_MANAGEMENT_API_PORT}"
upsert_var "$MANAGEMENT_API_APP_ENV" "MANAGEMENT_WEB_PORT" "$SLOT_MANAGEMENT_WEB_PORT"
upsert_var "$MANAGEMENT_API_APP_ENV" "MANAGEMENT_WEB_BASE_URL" "http://localhost:${SLOT_MANAGEMENT_WEB_PORT}"
upsert_var "$MANAGEMENT_API_APP_ENV" "MANAGEMENT_API_CORS_ORIGINS" "http://localhost:${SLOT_MANAGEMENT_WEB_PORT}"

upsert_var "$WEB_APP_ENV" "WEB_PORT" "$SLOT_WEB_PORT"
upsert_var "$WEB_APP_ENV" "WEB_BASE_URL" "http://localhost:${SLOT_WEB_PORT}"
upsert_var "$WEB_APP_ENV" "RUNTIME_CONFIG_URL" "http://localhost:${SLOT_WEB_SIDECAR_PORT}"

upsert_var "$WEB_SIDECAR_APP_ENV" "API_PORT" "$SLOT_API_PORT"
upsert_var "$WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_API_PUBLIC_BASE_URL" "http://localhost:${SLOT_API_PORT}"
upsert_var "$WEB_SIDECAR_APP_ENV" "API_SERVER_BASE_URL" "http://localhost:${SLOT_API_PORT}"
upsert_var "$WEB_SIDECAR_APP_ENV" "WEB_PORT" "$SLOT_WEB_PORT"
upsert_var "$WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_WEB_BASE_URL" "http://localhost:${SLOT_WEB_PORT}"
upsert_var "$WEB_SIDECAR_APP_ENV" "WEB_SIDECAR_PORT" "$SLOT_WEB_SIDECAR_PORT"

upsert_var "$MANAGEMENT_WEB_APP_ENV" "MANAGEMENT_WEB_PORT" "$SLOT_MANAGEMENT_WEB_PORT"
upsert_var "$MANAGEMENT_WEB_APP_ENV" "MANAGEMENT_WEB_BASE_URL" "http://localhost:${SLOT_MANAGEMENT_WEB_PORT}"
upsert_var "$MANAGEMENT_WEB_APP_ENV" "RUNTIME_CONFIG_URL" "http://localhost:${SLOT_MANAGEMENT_WEB_SIDECAR_PORT}"

upsert_var "$MANAGEMENT_WEB_SIDECAR_APP_ENV" "API_PORT" "$SLOT_API_PORT"
upsert_var "$MANAGEMENT_WEB_SIDECAR_APP_ENV" "API_PUBLIC_BASE_URL" "http://localhost:${SLOT_API_PORT}"
upsert_var "$MANAGEMENT_WEB_SIDECAR_APP_ENV" "API_SERVER_BASE_URL" "http://localhost:${SLOT_API_PORT}"
upsert_var "$MANAGEMENT_WEB_SIDECAR_APP_ENV" "WEB_PORT" "$SLOT_WEB_PORT"
upsert_var "$MANAGEMENT_WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_WEB_BASE_URL" "http://localhost:${SLOT_WEB_PORT}"
upsert_var "$MANAGEMENT_WEB_SIDECAR_APP_ENV" "MANAGEMENT_API_PORT" "$SLOT_MANAGEMENT_API_PORT"
upsert_var "$MANAGEMENT_WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_MANAGEMENT_API_PUBLIC_BASE_URL" "http://localhost:${SLOT_MANAGEMENT_API_PORT}"
upsert_var "$MANAGEMENT_WEB_SIDECAR_APP_ENV" "MANAGEMENT_API_SERVER_BASE_URL" "http://localhost:${SLOT_MANAGEMENT_API_PORT}"
upsert_var "$MANAGEMENT_WEB_SIDECAR_APP_ENV" "MANAGEMENT_WEB_SIDECAR_PORT" "$SLOT_MANAGEMENT_WEB_SIDECAR_PORT"

# Host connection defaults only (no secret generation)
bash scripts/env-setup-secrets.sh

# From info.env: workload info anchors WEB_BRAND_NAME / MANAGEMENT_WEB_BRAND_NAME.
apply_override "WEB_BRAND_NAME" "$API_APP_ENV" "$API_INFRA_ENV"
apply_override "LEGAL_NAME" "$API_APP_ENV" "$API_INFRA_ENV"
apply_override "MANAGEMENT_WEB_BRAND_NAME" "$MANAGEMENT_WEB_SIDECAR_INFRA_ENV" "$MANAGEMENT_WEB_SIDECAR_APP_ENV"
_info_np_web="${NEXT_PUBLIC_WEB_BRAND_NAME:-${WEB_BRAND_NAME:-}}"
if [ -n "$_info_np_web" ]; then
  upsert_var "$WEB_APP_ENV" "NEXT_PUBLIC_WEB_BRAND_NAME" "$_info_np_web"
  upsert_var "$WEB_INFRA_ENV" "NEXT_PUBLIC_WEB_BRAND_NAME" "$_info_np_web"
  upsert_var "$WEB_SIDECAR_INFRA_ENV" "NEXT_PUBLIC_WEB_BRAND_NAME" "$_info_np_web"
  upsert_var "$WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_WEB_BRAND_NAME" "$_info_np_web"
fi
_info_np_legal="${NEXT_PUBLIC_LEGAL_NAME:-${LEGAL_NAME:-}}"
if [ -n "$_info_np_legal" ]; then
  upsert_var "$WEB_APP_ENV" "NEXT_PUBLIC_LEGAL_NAME" "$_info_np_legal"
  upsert_var "$WEB_INFRA_ENV" "NEXT_PUBLIC_LEGAL_NAME" "$_info_np_legal"
  upsert_var "$WEB_SIDECAR_INFRA_ENV" "NEXT_PUBLIC_LEGAL_NAME" "$_info_np_legal"
  upsert_var "$WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_LEGAL_NAME" "$_info_np_legal"
fi
_info_np_mgmt="${NEXT_PUBLIC_MANAGEMENT_WEB_BRAND_NAME:-${MANAGEMENT_WEB_BRAND_NAME:-}}"
if [ -n "$_info_np_mgmt" ]; then
  upsert_var "$MANAGEMENT_WEB_APP_ENV" "NEXT_PUBLIC_MANAGEMENT_WEB_BRAND_NAME" "$_info_np_mgmt"
  upsert_var "$MANAGEMENT_WEB_INFRA_ENV" "NEXT_PUBLIC_MANAGEMENT_WEB_BRAND_NAME" "$_info_np_mgmt"
  upsert_var "$MANAGEMENT_WEB_SIDECAR_INFRA_ENV" "NEXT_PUBLIC_MANAGEMENT_WEB_BRAND_NAME" "$_info_np_mgmt"
  upsert_var "$MANAGEMENT_WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_MANAGEMENT_WEB_BRAND_NAME" "$_info_np_mgmt"
fi
# From user-agent.env: outbound HTTP User-Agent per app (template defaults if unset).
apply_override "API_USER_AGENT" "$API_APP_ENV" "$API_INFRA_ENV"
apply_override "MANAGEMENT_API_USER_AGENT" "$MANAGEMENT_API_APP_ENV" "$MANAGEMENT_API_INFRA_ENV"

# From dev-env.env (../org-shared/dev-env `make link` / `make unlink`): host API only, so RSS fetches reach
# feeds org-dev-env serves on localhost. An empty value clears it; Docker infra env never gets it.
if [ -n "${API_RSS_ALLOW_LOOPBACK+x}" ]; then
  upsert_var "$API_APP_ENV" "API_RSS_ALLOW_LOOPBACK" "$API_RSS_ALLOW_LOOPBACK"
fi

# From mailer.env: workload mailer values consumed by API (no defaults; devs bring their own; tests use mailpit)
apply_override "MAILER_HOST" "$API_APP_ENV" "$API_INFRA_ENV"
apply_override "MAILER_PORT" "$API_APP_ENV" "$API_INFRA_ENV"
apply_override "MAILER_FROM" "$API_APP_ENV" "$API_INFRA_ENV"
apply_override "MAILER_USERNAME" "$API_APP_ENV" "$API_INFRA_ENV"
apply_override "MAILER_PASSWORD" "$API_APP_ENV" "$API_INFRA_ENV"

# From auth.env: API and management-api (sensible default in example)
apply_override "ACCOUNT_SIGNUP_MODE" "$API_APP_ENV" "$API_INFRA_ENV" "$MANAGEMENT_API_APP_ENV" "$MANAGEMENT_API_INFRA_ENV"
# Web runtime: NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE (same source as ACCOUNT_SIGNUP_MODE; prefer explicit NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE in overrides)
_auth_np_mode="${NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE:-${ACCOUNT_SIGNUP_MODE:-}}"
if [ -n "$_auth_np_mode" ]; then
  upsert_var "$WEB_APP_ENV" "NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE" "$_auth_np_mode"
  upsert_var "$WEB_INFRA_ENV" "NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE" "$_auth_np_mode"
  upsert_var "$WEB_SIDECAR_INFRA_ENV" "NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE" "$_auth_np_mode"
  upsert_var "$WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE" "$_auth_np_mode"
fi

# From locale.env: canonical DEFAULT_LOCALE / SUPPORTED_LOCALES. API and management-api inherit locale; apply_override writes canonical keys. Web (+ sidecars) get NEXT_PUBLIC_* from explicit overrides or the same canonical values (not legacy key aliases).
apply_override "DEFAULT_LOCALE" "$API_APP_ENV" "$API_INFRA_ENV" "$MANAGEMENT_API_APP_ENV" "$MANAGEMENT_API_INFRA_ENV"
apply_override "SUPPORTED_LOCALES" "$API_APP_ENV" "$API_INFRA_ENV" "$MANAGEMENT_API_APP_ENV" "$MANAGEMENT_API_INFRA_ENV"
_locale_np_default="${NEXT_PUBLIC_DEFAULT_LOCALE:-${DEFAULT_LOCALE:-}}"
_locale_np_supported="${NEXT_PUBLIC_SUPPORTED_LOCALES:-${SUPPORTED_LOCALES:-}}"
if [ -n "$_locale_np_default" ]; then
  upsert_var "$WEB_APP_ENV" "NEXT_PUBLIC_DEFAULT_LOCALE" "$_locale_np_default"
  upsert_var "$WEB_INFRA_ENV" "NEXT_PUBLIC_DEFAULT_LOCALE" "$_locale_np_default"
  upsert_var "$WEB_SIDECAR_INFRA_ENV" "NEXT_PUBLIC_DEFAULT_LOCALE" "$_locale_np_default"
  upsert_var "$WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_DEFAULT_LOCALE" "$_locale_np_default"
  upsert_var "$MANAGEMENT_WEB_APP_ENV" "NEXT_PUBLIC_DEFAULT_LOCALE" "$_locale_np_default"
  upsert_var "$MANAGEMENT_WEB_INFRA_ENV" "NEXT_PUBLIC_DEFAULT_LOCALE" "$_locale_np_default"
  upsert_var "$MANAGEMENT_WEB_SIDECAR_INFRA_ENV" "NEXT_PUBLIC_DEFAULT_LOCALE" "$_locale_np_default"
  upsert_var "$MANAGEMENT_WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_DEFAULT_LOCALE" "$_locale_np_default"
fi
if [ -n "$_locale_np_supported" ]; then
  upsert_var "$WEB_APP_ENV" "NEXT_PUBLIC_SUPPORTED_LOCALES" "$_locale_np_supported"
  upsert_var "$WEB_INFRA_ENV" "NEXT_PUBLIC_SUPPORTED_LOCALES" "$_locale_np_supported"
  upsert_var "$WEB_SIDECAR_INFRA_ENV" "NEXT_PUBLIC_SUPPORTED_LOCALES" "$_locale_np_supported"
  upsert_var "$WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_SUPPORTED_LOCALES" "$_locale_np_supported"
  upsert_var "$MANAGEMENT_WEB_APP_ENV" "NEXT_PUBLIC_SUPPORTED_LOCALES" "$_locale_np_supported"
  upsert_var "$MANAGEMENT_WEB_INFRA_ENV" "NEXT_PUBLIC_SUPPORTED_LOCALES" "$_locale_np_supported"
  upsert_var "$MANAGEMENT_WEB_SIDECAR_INFRA_ENV" "NEXT_PUBLIC_SUPPORTED_LOCALES" "$_locale_np_supported"
  upsert_var "$MANAGEMENT_WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_SUPPORTED_LOCALES" "$_locale_np_supported"
fi

# From notifications.env: Web Push / VAPID (optional). Existing non-empty values are preserved by apply_override semantics.
apply_override "WEBPUSH_ENABLED" "$API_APP_ENV" "$API_INFRA_ENV"
apply_override "WEBPUSH_VAPID_PUBLIC_KEY" "$API_APP_ENV" "$API_INFRA_ENV"
apply_override "WEBPUSH_VAPID_PRIVATE_KEY" "$API_APP_ENV" "$API_INFRA_ENV"
apply_override "WEBPUSH_VAPID_SUBJECT" "$API_APP_ENV" "$API_INFRA_ENV"
apply_override "API_WEB_PUSH_VAPID_PUBLIC_KEY" "$API_APP_ENV" "$API_INFRA_ENV"
apply_override "API_WEB_PUSH_VAPID_PRIVATE_KEY" "$API_APP_ENV" "$API_INFRA_ENV"
apply_override "API_WEB_PUSH_VAPID_CONTACT" "$API_APP_ENV" "$API_INFRA_ENV"
_wp_np_pub="${NEXT_PUBLIC_WEBPUSH_VAPID_PUBLIC_KEY:-${WEBPUSH_VAPID_PUBLIC_KEY:-${API_WEB_PUSH_VAPID_PUBLIC_KEY:-${NEXT_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY:-}}}}"
_wp_np_enabled="${NEXT_PUBLIC_WEBPUSH_ENABLED:-${WEBPUSH_ENABLED:-}}"
if [ -n "$_wp_np_pub" ]; then
  upsert_var "$WEB_APP_ENV" "NEXT_PUBLIC_WEBPUSH_VAPID_PUBLIC_KEY" "$_wp_np_pub"
  upsert_var "$WEB_INFRA_ENV" "NEXT_PUBLIC_WEBPUSH_VAPID_PUBLIC_KEY" "$_wp_np_pub"
  upsert_var "$WEB_SIDECAR_INFRA_ENV" "NEXT_PUBLIC_WEBPUSH_VAPID_PUBLIC_KEY" "$_wp_np_pub"
  upsert_var "$WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_WEBPUSH_VAPID_PUBLIC_KEY" "$_wp_np_pub"
  upsert_var "$WEB_APP_ENV" "NEXT_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY" "$_wp_np_pub"
  upsert_var "$WEB_INFRA_ENV" "NEXT_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY" "$_wp_np_pub"
  upsert_var "$WEB_SIDECAR_INFRA_ENV" "NEXT_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY" "$_wp_np_pub"
  upsert_var "$WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY" "$_wp_np_pub"
fi
if [ -n "$_wp_np_enabled" ]; then
  upsert_var "$WEB_APP_ENV" "NEXT_PUBLIC_WEBPUSH_ENABLED" "$_wp_np_enabled"
  upsert_var "$WEB_INFRA_ENV" "NEXT_PUBLIC_WEBPUSH_ENABLED" "$_wp_np_enabled"
  upsert_var "$WEB_SIDECAR_INFRA_ENV" "NEXT_PUBLIC_WEBPUSH_ENABLED" "$_wp_np_enabled"
  upsert_var "$WEB_SIDECAR_APP_ENV" "NEXT_PUBLIC_WEBPUSH_ENABLED" "$_wp_np_enabled"
fi

# Mirror required runtime-config keys from each sidecar env into the matching app env.
# The browser/server normally read sidecar /runtime-config, but local Next.js SSR workers can
# fall back to process.env before sidecar hydration; keeping app env aligned prevents a 500 on
# required keys such as NEXT_PUBLIC_SESSION_REFRESH_INTERVAL_MS.
sync_runtime_config_env() {
  local source_file="$1"
  local target_file="$2"
  shift 2
  local key value
  [ -f "$source_file" ] || return 0
  [ -f "$target_file" ] || return 0
  for key in "$@"; do
    if grep -q -E "^${key}=" "$source_file" 2>/dev/null; then
      value="$(get_var "$source_file" "$key")"
      upsert_var "$target_file" "$key" "$value"
    fi
  done
}

WEB_RUNTIME_CONFIG_SYNC_KEYS=(
  NEXT_PUBLIC_WEB_BRAND_NAME
  NEXT_PUBLIC_WEB_BRAND_DOMAIN
  NEXT_PUBLIC_LEGAL_NAME
  NEXT_PUBLIC_API_PUBLIC_BASE_URL
  NEXT_PUBLIC_API_VERSION_PATH
  NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE
  NEXT_PUBLIC_SESSION_REFRESH_INTERVAL_MS
  NEXT_PUBLIC_WEB_BASE_URL
  NEXT_PUBLIC_DEFAULT_LOCALE
  NEXT_PUBLIC_SUPPORTED_LOCALES
  NEXT_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY
  NEXT_PUBLIC_WEBPUSH_VAPID_PUBLIC_KEY
  NEXT_PUBLIC_WEBPUSH_ENABLED
  API_SERVER_BASE_URL
)
MANAGEMENT_WEB_RUNTIME_CONFIG_SYNC_KEYS=(
  NEXT_PUBLIC_MANAGEMENT_API_PUBLIC_BASE_URL
  NEXT_PUBLIC_MANAGEMENT_API_VERSION_PATH
  NEXT_PUBLIC_MANAGEMENT_SESSION_REFRESH_INTERVAL_MS
  NEXT_PUBLIC_MANAGEMENT_WEB_BRAND_DOMAIN
  NEXT_PUBLIC_MANAGEMENT_WEB_BRAND_NAME
  NEXT_PUBLIC_WEB_BASE_URL
  NEXT_PUBLIC_DEFAULT_LOCALE
  NEXT_PUBLIC_SUPPORTED_LOCALES
  MANAGEMENT_API_SERVER_BASE_URL
)

sync_runtime_config_env "$WEB_SIDECAR_APP_ENV" "$WEB_APP_ENV" "${WEB_RUNTIME_CONFIG_SYNC_KEYS[@]}"
sync_runtime_config_env "$WEB_SIDECAR_INFRA_ENV" "$WEB_INFRA_ENV" "${WEB_RUNTIME_CONFIG_SYNC_KEYS[@]}"
sync_runtime_config_env \
  "$MANAGEMENT_WEB_SIDECAR_APP_ENV" \
  "$MANAGEMENT_WEB_APP_ENV" \
  "${MANAGEMENT_WEB_RUNTIME_CONFIG_SYNC_KEYS[@]}"
sync_runtime_config_env \
  "$MANAGEMENT_WEB_SIDECAR_INFRA_ENV" \
  "$MANAGEMENT_WEB_INFRA_ENV" \
  "${MANAGEMENT_WEB_RUNTIME_CONFIG_SYNC_KEYS[@]}"

echo "Applied local env values from generated defaults and overrides."

# Sidecar env: two independent outputs seeded from canonical templates/examples.
# - infra/config/local/*-sidecar.env: Compose env_file values (Docker DNS for APIs).
# - apps/*/sidecar/.env: host npm dev values (matches apps/web/.env.local profile).
echo "Host runtime-config sidecars use apps/*/sidecar/.env; infra *-sidecar.env is Compose-only."
