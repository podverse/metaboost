#!/usr/bin/env bash
# Shared host vs org-sandbox container detection for local env and DB scripts.
# Set METABOOST_ENV_RUNTIME=host|container to override auto-detection.

is_org_sandbox_container() {
  case "${METABOOST_ENV_RUNTIME:-auto}" in
    container) return 0 ;;
    host) return 1 ;;
  esac
  if [ "${ORG_SANDBOX_CONTAINER:-}" = "1" ]; then
    return 0
  fi
  [ -f /.dockerenv ]
}

runtime_is_local_host() {
  case "${1:-}" in
    '' | localhost | 127.0.0.1 | 0.0.0.0 | ::1 | '[::1]') return 0 ;;
    *) return 1 ;;
  esac
}

# In an org-sandbox container, host-published backing ports are translated to
# the in-network service ports on the shared backing Docker network.
normalize_container_service_host() {
  local value="${1:-}"
  local default_host="$2"
  if runtime_is_local_host "$value"; then
    printf '%s' "$default_host"
  else
    printf '%s' "$value"
  fi
}

normalize_container_port() {
  local service="$1"
  local port="${2:-}"
  case "${service}:${port}" in
    postgres:5532) port='5432' ;;
    valkey:6479) port='6379' ;;
    mailer:1026) port='1025' ;;
    mailpit:8026) port='8025' ;;
  esac
  printf '%s' "$port"
}

local_pg_host() {
  if is_org_sandbox_container; then
    normalize_container_service_host "${DB_HOST:-}" 'metaboost_local_postgres'
  else
    printf '%s' '127.0.0.1'
  fi
}

local_pg_port() {
  if is_org_sandbox_container; then
    normalize_container_port postgres "${DB_PORT:-5432}"
  else
    printf '%s' '5532'
  fi
}

local_valkey_host() {
  if is_org_sandbox_container; then
    normalize_container_service_host "${KEYVALDB_HOST:-}" 'metaboost_local_valkey'
  else
    printf '%s' 'localhost'
  fi
}

local_valkey_port() {
  if is_org_sandbox_container; then
    normalize_container_port valkey "${KEYVALDB_PORT:-6379}"
  else
    printf '%s' '6479'
  fi
}

local_mailer_host() {
  if is_org_sandbox_container; then
    normalize_container_service_host "${MAILER_HOST:-}" 'metaboost_e2e_mailpit'
  else
    printf '%s' 'localhost'
  fi
}

local_mailer_port() {
  if is_org_sandbox_container; then
    normalize_container_port mailer "${MAILER_PORT:-1025}"
  else
    printf '%s' '1026'
  fi
}

local_mailpit_http_host() {
  if is_org_sandbox_container; then
    normalize_container_service_host "${MAILPIT_HTTP_HOST:-}" 'metaboost_e2e_mailpit'
  else
    printf '%s' 'localhost'
  fi
}

local_mailpit_http_port() {
  if is_org_sandbox_container; then
    normalize_container_port mailpit "${MAILPIT_HTTP_PORT:-8025}"
  else
    printf '%s' '8026'
  fi
}
