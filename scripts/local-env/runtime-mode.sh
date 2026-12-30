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

local_pg_host() {
  if is_org_sandbox_container; then
    printf '%s' "${DB_HOST:-metaboost_local_postgres}"
  else
    printf '%s' '127.0.0.1'
  fi
}

local_pg_port() {
  if is_org_sandbox_container; then
    printf '%s' "${DB_PORT:-5432}"
  else
    printf '%s' '5532'
  fi
}

local_valkey_host() {
  if is_org_sandbox_container; then
    printf '%s' "${KEYVALDB_HOST:-metaboost_local_valkey}"
  else
    printf '%s' 'localhost'
  fi
}

local_valkey_port() {
  if is_org_sandbox_container; then
    printf '%s' "${KEYVALDB_PORT:-6379}"
  else
    printf '%s' '6479'
  fi
}
