#!/usr/bin/env bash
# Run one nightly MetaBoost suite phase, writing normalizer fragments and raw reports
# under NIGHTLY_ARTIFACT_DIR (default .artifacts/nightly/<NIGHTLY_JOB>, or
# .artifacts/nightly/web-api for the backward-compatible all default) for the report job.
# NIGHTLY_JOB selects unit, api-integration, web, management-web, or all (default).

set -uo pipefail

NIGHTLY_JOB="${NIGHTLY_JOB:-all}"
case "$NIGHTLY_JOB" in
  unit | api-integration | web | management-web | all) ;;
  *)
    echo "Unknown NIGHTLY_JOB: ${NIGHTLY_JOB} (expected unit, api-integration, web, management-web, or all)." >&2
    exit 2
    ;;
esac

if [[ "$NIGHTLY_JOB" == "all" ]]; then
  DEFAULT_ARTIFACT_DIR=".artifacts/nightly/web-api"
  MANIFEST_JOB="web-api"
  NEEDS_TEARDOWN=1
else
  DEFAULT_ARTIFACT_DIR=".artifacts/nightly/${NIGHTLY_JOB}"
  MANIFEST_JOB="$NIGHTLY_JOB"
  NEEDS_TEARDOWN=0
  case "$NIGHTLY_JOB" in
    api-integration | web | management-web) NEEDS_TEARDOWN=1 ;;
  esac
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
# shellcheck source=scripts/ci/ci-log.sh
source "$SCRIPT_DIR/ci-log.sh"
cd "$REPO_ROOT" || exit 1

ARTIFACT_DIR="${NIGHTLY_ARTIFACT_DIR:-$DEFAULT_ARTIFACT_DIR}"
case "$ARTIFACT_DIR" in
  /*) ;;
  *) ARTIFACT_DIR="$REPO_ROOT/$ARTIFACT_DIR" ;;
esac
FRAGMENT_DIR="$ARTIFACT_DIR/fragments"
REPORT_DIR="$ARTIFACT_DIR/e2e-reports"
LOG_DIR="$ARTIFACT_DIR/logs"
FRAGMENT_TSV="$ARTIFACT_DIR/fragments.tsv"

rm -rf "$ARTIFACT_DIR"
mkdir -p "$FRAGMENT_DIR" "$REPORT_DIR" "$LOG_DIR"
: > "$FRAGMENT_TSV"

export CI="${CI:-true}"
export NO_COLOR=1
export PLAYWRIGHT_HTML_OPEN=never
export E2E_STEP_SCREENSHOTS=true

OVERALL_RC=0
MANIFEST_WRITTEN=0

SIGNUP_ENABLED_WEB_SPECS=(
  e2e/login-unauthenticated-signup-enabled.spec.ts
  e2e/signup-unauthenticated-signup-enabled.spec.ts
  e2e/forgot-password-unauthenticated-signup-enabled.spec.ts
  e2e/reset-password-unauthenticated-signup-enabled.spec.ts
  e2e/set-password-unauthenticated-signup-enabled.spec.ts
)

join_with_delimiter() {
  local delimiter="$1"
  shift
  local item=""
  local first=1
  local out=""
  for item in "$@"; do
    if [[ "$first" -eq 1 ]]; then
      out="$item"
      first=0
    else
      out="${out}${delimiter}${item}"
    fi
  done
  printf '%s' "$out"
}

ADMIN_ONLY_EMAIL_WEB_SPECS=()
while IFS= read -r spec; do
  [[ -n "$spec" && "$spec" != \#* ]] || continue
  ADMIN_ONLY_EMAIL_WEB_SPECS+=("$spec")
done < makefiles/local/e2e-spec-order-web-admin-only-email.txt

WEB_SPECS=()
while IFS= read -r spec; do
  [[ -n "$spec" && "$spec" != \#* ]] || continue
  WEB_SPECS+=("$spec")
done < makefiles/local/e2e-spec-order-web.txt
while IFS= read -r spec; do
  case "$spec" in
    *-admin-only-email.spec.ts | *-signup-enabled.spec.ts) continue ;;
  esac
  listed=0
  for ordered in "${WEB_SPECS[@]}"; do
    if [[ "$ordered" == "$spec" ]]; then
      listed=1
      break
    fi
  done
  [[ "$listed" -eq 1 ]] || WEB_SPECS+=("$spec")
done < <(cd apps/web && find e2e -maxdepth 1 -name '*.spec.ts' | sort)

relative_to_artifact() {
  local path="$1"
  case "$path" in
    "$ARTIFACT_DIR"/*) printf '%s\n' "${path#"$ARTIFACT_DIR"/}" ;;
    "$REPO_ROOT"/*) printf '%s\n' "${path#"$REPO_ROOT"/}" ;;
    *) printf '%s\n' "$path" ;;
  esac
}

record_fragment() {
  local adapter="$1"
  local suite_id="$2"
  local path="$3"
  local relative=""
  relative="$(relative_to_artifact "$path")"
  printf '%s\t%s\t%s\n' "$adapter" "$suite_id" "$relative" >> "$FRAGMENT_TSV"
}

write_manifest() {
  if [[ "$MANIFEST_WRITTEN" -eq 1 ]]; then
    return 0
  fi
  MANIFEST_WRITTEN=1
  node - "$FRAGMENT_TSV" "$ARTIFACT_DIR/manifest.json" "$MANIFEST_JOB" << 'NODE'
const fs = require('node:fs');
const [tsvPath, outPath, job] = process.argv.slice(2);
const fragments = [];
if (fs.existsSync(tsvPath)) {
  for (const line of fs.readFileSync(tsvPath, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    const [adapter, suiteId, path] = line.split('\t');
    if (!adapter || !path) continue;
    fragments.push({ adapter, suiteId: suiteId || null, path });
  }
}
fs.writeFileSync(
  outPath,
  `${JSON.stringify({ job, fragments }, null, 2)}\n`,
  'utf8',
);
NODE
}

write_generic_fragment() {
  local suite_id="$1"
  local status="$2"
  local duration_ms="$3"
  local log_rel="$4"
  local message="$5"
  local out_path="$FRAGMENT_DIR/${suite_id}.json"
  node - "$suite_id" "$status" "$duration_ms" "$log_rel" "$message" "$out_path" << 'NODE'
const fs = require('node:fs');
const [suiteId, status, durationRaw, logRel, message, outPath] = process.argv.slice(2);
const passed = status === 'passed';
const fragment = {
  suiteId,
  status: passed ? 'passed' : 'failed',
  platform: 'linux',
  runner: 'github-actions',
  durationMs: Number(durationRaw) || 0,
  reports: logRel ? [logRel] : [],
  counts: { total: 1, passed: passed ? 1 : 0, failed: passed ? 0 : 1, skipped: 0, quarantined: 0 },
  failures: passed ? [] : [{ testName: `Nightly ${suiteId}`, errorType: 'error', message }],
};
fs.writeFileSync(outPath, `${JSON.stringify(fragment, null, 2)}\n`, 'utf8');
NODE
  record_fragment generic "$suite_id" "$out_path"
}

# shellcheck disable=SC2329
cleanup() {
  local status=$?
  trap - EXIT
  write_manifest || true
  if [[ "$NEEDS_TEARDOWN" -eq 1 ]]; then
    make e2e_teardown > /dev/null 2>&1 || true
  fi
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

run_command() {
  local suite_id="$1"
  shift
  local log_file="$LOG_DIR/${suite_id}.log"
  local log_rel="logs/${suite_id}.log"
  local start_s end_s duration_ms rc=0
  ci_stage "nightly ${suite_id}"
  ci_group_start "nightly ${suite_id}"
  start_s="$(date +%s)"
  ("$@") 2>&1 | tee "$log_file"
  rc=${PIPESTATUS[0]}
  ci_group_end
  end_s="$(date +%s)"
  duration_ms=$(((end_s - start_s) * 1000))
  if [[ "$rc" -ne 0 ]]; then
    OVERALL_RC=1
    write_generic_fragment "$suite_id" "failed" "$duration_ms" "$log_rel" \
      "Command exited ${rc}; see ${log_rel}"
    ci_failure_annotation "$suite_id" "Command exited ${rc}; see ${log_rel}"
    echo "--- failure tail: ${log_rel} (last 50 lines) ---" >&2
    tail -n 50 "$log_file" >&2 || true
  else
    write_generic_fragment "$suite_id" "passed" "$duration_ms" "$log_rel" ""
    ci_pass_summary "$suite_id" "$duration_ms" "$log_rel"
  fi
}

run_playwright_suite() {
  local suite_id="$1"
  local workspace="$2"
  local seed_cmd="$3"
  local config_file="$4"
  local report_spec="$5"
  local spec_order="$6"
  local email_verification="$7"
  local skip_build="$8"
  shift 8
  local -a specs=("$@")
  local report_dir="$REPORT_DIR/$suite_id"
  local json_out="$report_dir/playwright.json"
  local log_file="$LOG_DIR/${suite_id}.log"
  local log_rel="logs/${suite_id}.log"
  mkdir -p "$report_dir"

  local seed_log="$LOG_DIR/${suite_id}-seed.log"
  local seed_log_rel="logs/${suite_id}-seed.log"
  local seed_start_s seed_end_s seed_duration_ms seed_rc=0
  ci_stage "seed ${suite_id}"
  ci_group_start "seed ${suite_id}"
  seed_start_s="$(date +%s)"
  bash -c "$seed_cmd" 2>&1 | tee "$seed_log"
  seed_rc=$?
  ci_group_end
  seed_end_s="$(date +%s)"
  seed_duration_ms=$(((seed_end_s - seed_start_s) * 1000))
  if [[ "$seed_rc" -ne 0 ]]; then
    OVERALL_RC=1
    write_generic_fragment "$suite_id" "failed" "0" "$seed_log_rel" \
      "Seed failed; see ${seed_log_rel}"
    ci_failure_annotation "$suite_id" "Seed failed (exit ${seed_rc}); see ${seed_log_rel}"
    echo "--- failure tail: ${seed_log_rel} (last 50 lines) ---" >&2
    tail -n 50 "$seed_log" >&2 || true
    return
  fi
  ci_pass_summary "seed-${suite_id}" "$seed_duration_ms" "$seed_log_rel"

  ci_stage "playwright ${suite_id}"
  ci_group_start "playwright ${suite_id}"
  local -a playwright_args=(--reporter=../../scripts/e2e-html-steps-reporter.ts --add-reporter=json)
  if [[ -n "$config_file" ]]; then
    playwright_args=(--config="$config_file" "${playwright_args[@]}")
  fi
  local -a env_vars=(
    "PLAYWRIGHT_HTML_OUTPUT_DIR=$report_dir"
    "PLAYWRIGHT_JSON_OUTPUT_NAME=$json_out"
    "PLAYWRIGHT_HTML_OPEN=never"
    "E2E_STEP_SCREENSHOTS=true"
    "CI=$CI"
  )
  if [[ -n "$report_spec" ]]; then
    env_vars+=("E2E_REPORT_SPEC=$report_spec")
  fi
  if [[ -n "$spec_order" ]]; then
    env_vars+=("E2E_SPEC_ORDER=$spec_order")
  fi
  if [[ -n "$email_verification" ]]; then
    env_vars+=("E2E_EMAIL_VERIFICATION_ENABLED=$email_verification")
  fi
  if [[ "$skip_build" == "1" ]]; then
    env_vars+=("E2E_SKIP_BUILD=1")
  fi

  local start_s end_s duration_ms rc=0
  start_s="$(date +%s)"
  if [[ "${#specs[@]}" -gt 0 ]]; then
    env "${env_vars[@]}" npm run test:e2e -w "$workspace" -- \
      "${playwright_args[@]}" "${specs[@]}" 2>&1 | tee "$log_file"
  else
    env "${env_vars[@]}" npm run test:e2e -w "$workspace" -- \
      "${playwright_args[@]}" 2>&1 | tee "$log_file"
  fi
  rc=${PIPESTATUS[0]}
  ci_group_end
  end_s="$(date +%s)"
  duration_ms=$(((end_s - start_s) * 1000))
  if [[ "$rc" -ne 0 ]]; then
    OVERALL_RC=1
  fi
  if [[ "$rc" -eq 0 && -f "$json_out" ]]; then
    ci_pass_summary "$suite_id" "$duration_ms" "$log_rel"
  fi
  if [[ -f "$json_out" ]]; then
    record_fragment playwright "$suite_id" "$json_out"
  else
    write_generic_fragment "$suite_id" "failed" "0" "$log_rel" \
      "Playwright did not produce playwright.json (exit ${rc}); see ${log_rel}"
  fi
  if [[ "$rc" -ne 0 || ! -f "$json_out" ]]; then
    ci_failure_annotation "$suite_id" "Playwright failed (exit ${rc}); see ${log_rel}"
    echo "--- failure tail: ${log_rel} (last 50 lines) ---" >&2
    tail -n 50 "$log_file" >&2 || true
  fi
}

prepare_test_deps() {
  local log_file="$LOG_DIR/test-deps.log"
  local log_rel="logs/test-deps.log"
  local start_s end_s duration_ms rc=0
  ci_stage "test deps"
  ci_group_start "test deps"
  start_s="$(date +%s)"
  make test_deps 2>&1 | tee "$log_file"
  rc=$?
  ci_group_end
  end_s="$(date +%s)"
  duration_ms=$(((end_s - start_s) * 1000))
  if [[ "$rc" -ne 0 ]]; then
    OVERALL_RC=1
    ci_failure_annotation "test-deps" "make test_deps failed (exit ${rc}); see ${log_rel}"
    echo "--- failure tail: ${log_rel} (last 50 lines) ---" >&2
    tail -n 50 "$log_file" >&2 || true
    write_generic_fragment "test-deps" "failed" "0" "$log_rel" "make test_deps failed"
    write_manifest
    exit "$OVERALL_RC"
  fi
  ci_pass_summary "test-deps" "$duration_ms" "$log_rel"
}

run_unit_phase() {
  run_command unit npm run test:unit
}

run_api_integration_suites() {
  run_command api-integration npm run test:e2e:api
}

run_web_suites() {
  run_playwright_suite web @metaboost/web "node tools/web/seed-e2e.mjs" \
    "" "" "$(join_with_delimiter ';' "${WEB_SPECS[@]}")" "" "" "${WEB_SPECS[@]}"
  run_playwright_suite web-signup-enabled @metaboost/web "node tools/web/seed-e2e.mjs" \
    "playwright.signup-enabled.config.ts" \
    "$(join_with_delimiter ',' "${SIGNUP_ENABLED_WEB_SPECS[@]}")" \
    "$(join_with_delimiter ';' "${SIGNUP_ENABLED_WEB_SPECS[@]}")" "" "1" \
    "${SIGNUP_ENABLED_WEB_SPECS[@]}"
  run_playwright_suite web-admin-only-email @metaboost/web "node tools/web/seed-e2e.mjs" \
    "playwright.admin-only-email.config.ts" \
    "$(join_with_delimiter ',' "${ADMIN_ONLY_EMAIL_WEB_SPECS[@]}")" \
    "$(join_with_delimiter ';' "${ADMIN_ONLY_EMAIL_WEB_SPECS[@]}")" "1" "1" \
    "${ADMIN_ONLY_EMAIL_WEB_SPECS[@]}"
}

run_management_web_suites() {
  # Management-web E2E asserts against both main-app and management fixtures (matches make e2e_seed).
  run_playwright_suite management-web @metaboost/management-web \
    "node tools/web/seed-e2e.mjs && node tools/management-web/seed-e2e.mjs" \
    "" "" "" "" ""
}

run_api_integration_phase() {
  prepare_test_deps
  run_api_integration_suites
}

run_web_phase() {
  prepare_test_deps
  run_web_suites
}

run_management_web_phase() {
  prepare_test_deps
  run_management_web_suites
}

case "$NIGHTLY_JOB" in
  all)
    prepare_test_deps
    run_unit_phase
    run_api_integration_suites
    run_web_suites
    run_management_web_suites
    ;;
  unit) run_unit_phase ;;
  api-integration) run_api_integration_phase ;;
  web) run_web_phase ;;
  management-web) run_management_web_phase ;;
esac

write_manifest
exit "$OVERALL_RC"
