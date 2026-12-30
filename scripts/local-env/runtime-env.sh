#!/usr/bin/env bash
# Emit this worktree's slot env with runtime-aware backing-service hosts and ports.
# Host mode keeps localhost + host-published ports; org-sandbox container mode uses
# shared backing-service DNS names and in-network ports. App/browser ports stay on the
# worktree slot ports.
#
# Usage:
#   eval "$(bash scripts/local-env/runtime-env.sh)"

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# shellcheck source=./runtime-mode.sh
source "$SCRIPT_DIR/runtime-mode.sh"

slot_output="$(bash "$SCRIPT_DIR/resolve-slot-env.sh")"
# Prefix slot vars so they do not clobber ambient runtime overrides yet.
eval "$(printf '%s\n' "$slot_output" | sed 's/^export /export SLOT_/')"

shell_quote() {
  printf "%s" "$1" | sed "s/'/'\\\\''/g"
}

emit_export() {
  printf "export %s='%s'\n" "$1" "$(shell_quote "$2")"
}

slot_value() {
  local name="$1"
  local value
  eval "value=\${SLOT_${name}-}"
  printf '%s' "$value"
}

emit_slot_vars() {
  local line name value
  while IFS= read -r line; do
    case "$line" in
      'export '*) ;;
      *) continue ;;
    esac
    name="${line#export }"
    name="${name%%=*}"
    [ -n "$name" ] || continue
    value="$(slot_value "$name")"
    emit_export "$name" "$value"
  done <<<"$slot_output"
}

emit_slot_vars

if is_org_sandbox_container; then
  # Ambient backing-service hosts win when explicitly set; local host tokens map to Docker DNS.
  emit_export DB_HOST "$(normalize_container_service_host "${DB_HOST:-}" 'metaboost_local_postgres')"
  emit_export TEST_DB_HOST "$(normalize_container_service_host "${TEST_DB_HOST:-${DB_HOST:-}}" 'metaboost_local_postgres')"
  emit_export DB_PORT "$(normalize_container_port postgres "$(slot_value DB_PORT)")"
  emit_export TEST_DB_PORT "$(normalize_container_port postgres "$(slot_value TEST_DB_PORT)")"

  emit_export KEYVALDB_HOST "$(normalize_container_service_host "${KEYVALDB_HOST:-}" 'metaboost_local_valkey')"
  emit_export TEST_KEYVALDB_HOST "$(normalize_container_service_host "${TEST_KEYVALDB_HOST:-${KEYVALDB_HOST:-}}" 'metaboost_local_valkey')"
  emit_export KEYVALDB_PORT "$(normalize_container_port valkey "$(slot_value KEYVALDB_PORT)")"
  emit_export TEST_KEYVALDB_PORT "$(normalize_container_port valkey "$(slot_value TEST_KEYVALDB_PORT)")"

  emit_export MAILER_HOST "$(normalize_container_service_host "${MAILER_HOST:-}" 'metaboost_e2e_mailpit')"
  emit_export MAILER_PORT "$(normalize_container_port mailer "$(slot_value MAILER_PORT)")"
  emit_export MAILPIT_HTTP_HOST "$(normalize_container_service_host "${MAILPIT_HTTP_HOST:-${MAILER_HOST:-}}" 'metaboost_e2e_mailpit')"
  emit_export MAILPIT_HTTP_PORT "$(normalize_container_port mailpit "$(slot_value MAILPIT_HTTP_PORT)")"
else
  emit_export DB_HOST "${DB_HOST:-localhost}"
  emit_export TEST_DB_HOST "${TEST_DB_HOST:-${DB_HOST:-localhost}}"
  emit_export KEYVALDB_HOST "${KEYVALDB_HOST:-localhost}"
  emit_export TEST_KEYVALDB_HOST "${TEST_KEYVALDB_HOST:-${KEYVALDB_HOST:-localhost}}"
  emit_export MAILER_HOST "${MAILER_HOST:-localhost}"
  emit_export MAILPIT_HTTP_HOST "${MAILPIT_HTTP_HOST:-localhost}"
fi
