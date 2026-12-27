#!/usr/bin/env bash
# Shared concise logging helpers for MetaBoost CI scripts.
# Source this file from a CI script; do not execute it directly.

ci_stage() {
  local name="$1"
  printf '[%s UTC] Starting %s\n' "$(date -u +%H:%M:%S)" "$name"
}

ci_group_start() {
  local title="$1"
  if [[ "${GITHUB_ACTIONS:-}" == "true" ]]; then
    printf '::group::%s\n' "$title"
  else
    printf -- '--- %s\n' "$title"
  fi
}

ci_group_end() {
  if [[ "${GITHUB_ACTIONS:-}" == "true" ]]; then
    printf '::endgroup::\n'
  fi
}

ci_format_seconds() {
  local duration_ms="$1"
  case "$duration_ms" in
    '' | *[!0-9]*) duration_ms=0 ;;
  esac
  local seconds=$((duration_ms / 1000))
  local millis=$((duration_ms % 1000))
  if [[ "$millis" -eq 0 ]]; then
    printf '%s' "$seconds"
    return 0
  fi
  local fraction=""
  fraction="$(printf '%03d' "$millis")"
  fraction="${fraction%"${fraction##*[!0]}"}"
  printf '%s.%s' "$seconds" "$fraction"
}

ci_pass_summary() {
  local suite="$1"
  local duration_ms="$2"
  local log_rel="$3"
  printf 'PASS | %s | %ss | %s\n' "$suite" "$(ci_format_seconds "$duration_ms")" "$log_rel"
}

ci_escape_annotation() {
  local text="$1"
  text="${text//%/%25}"
  text="${text//$'\r'/%0D}"
  text="${text//$'\n'/%0A}"
  printf '%s' "$text"
}

ci_failure_annotation() {
  local suite="$1"
  local message="$2"
  if [[ "${GITHUB_ACTIONS:-}" == "true" ]]; then
    local escaped_suite=""
    local escaped_message=""
    escaped_suite="$(ci_escape_annotation "$suite")"
    escaped_message="$(ci_escape_annotation "$message")"
    printf '::error title=%s::%s\n' "$escaped_suite" "$escaped_message" >&2
  else
    printf 'FAIL | %s | %s\n' "$suite" "$message" >&2
  fi
}
