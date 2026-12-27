#!/usr/bin/env bash
# Run only the narrow web / management-web Playwright selectors resolved by
# org-shared/scripts/testing/e2e-select.mjs for an on-demand MetaBoost E2E run.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
# shellcheck source=scripts/ci/ci-log.sh
source "$SCRIPT_DIR/ci-log.sh"
cd "$REPO_ROOT" || exit 1

SELECTION_DIR="${ON_DEMAND_E2E_SELECTION_DIR:-.artifacts/on-demand-e2e}"
SELECTION_FILE="${ON_DEMAND_E2E_SELECTION_FILE:-$SELECTION_DIR/selection.json}"
RUN_DIR="${ON_DEMAND_E2E_RUN_ARTIFACT_DIR:-.artifacts/on-demand-e2e/run}"
LOG_DIR="$RUN_DIR/logs"
FRAGMENTS_TSV="$RUN_DIR/fragments.tsv"
NORMALIZE_SCRIPT="$REPO_ROOT/org-shared/scripts/testing/test-report/normalize.mjs"
SUMMARY_SCRIPT="$REPO_ROOT/org-shared/scripts/testing/test-report/summary.mjs"

case "$SELECTION_FILE" in
  /*) ;;
  *) SELECTION_FILE="$REPO_ROOT/$SELECTION_FILE" ;;
esac
case "$RUN_DIR" in
  /*) ;;
  *) RUN_DIR="$REPO_ROOT/$RUN_DIR" ;;
esac

export CI="${CI:-true}"
export NO_COLOR=1
export PLAYWRIGHT_HTML_OPEN=never
export E2E_STEP_SCREENSHOTS=true

STARTED_AT="${ON_DEMAND_E2E_STARTED_AT:-$(date -u +%Y-%m-%dT%H:%M:%SZ)}"
REPO_NAME="${ON_DEMAND_E2E_REPO:-${GITHUB_REPOSITORY:-podverse/metaboost}}"
WORKFLOW_NAME="${ON_DEMAND_E2E_WORKFLOW:-${GITHUB_WORKFLOW:-On-demand E2E}}"
RUN_ID="${ON_DEMAND_E2E_RUN_ID:-${GITHUB_RUN_ID:-local}}"
RUN_URL="${ON_DEMAND_E2E_RUN_URL:-${GITHUB_SERVER_URL:-https://github.com}/$REPO_NAME/actions/runs/$RUN_ID}"
SHA="${ON_DEMAND_E2E_SHA:-${GITHUB_SHA:-unknown}}"
REF_NAME="${ON_DEMAND_E2E_REF:-${GITHUB_REF:-unknown}}"
BRANCH="${ON_DEMAND_E2E_BRANCH:-${REF_NAME#refs/heads/}}"

OVERALL_RC=0
SETUP_FAILED=0
SETUP_ERROR=""
CLEANUP_DONE=0

if [[ ! -f "$SELECTION_FILE" ]]; then
  echo "Missing selector result: ${SELECTION_FILE}" >&2
  exit 2
fi
if ! command -v jq > /dev/null 2>&1; then
  echo "jq is required for run-on-demand-e2e.sh." >&2
  exit 2
fi
if [[ ! -f "$NORMALIZE_SCRIPT" ]]; then
  echo "Missing normalized report script: ${NORMALIZE_SCRIPT}; check out submodules." >&2
  exit 2
fi

rm -rf "$RUN_DIR"
mkdir -p "$RUN_DIR" "$LOG_DIR"
: > "$FRAGMENTS_TSV"

# shellcheck disable=SC2329
cleanup() {
  local status=$?
  trap - EXIT
  if [[ "$CLEANUP_DONE" -eq 0 ]]; then
    CLEANUP_DONE=1
    make e2e_teardown > /dev/null 2>&1 || true
  fi
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

write_generic_failure() {
  local suite_id="$1"
  local test_name="$2"
  local message="$3"
  local out_path="$4"
  node - "$suite_id" "$test_name" "$message" "$out_path" << 'NODE'
const fs = require('node:fs');
const path = require('node:path');
const [suiteId, testName, message, outPath] = process.argv.slice(2);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
const fragment = {
  suiteId,
  status: 'failed',
  platform: 'linux',
  runner: 'github-actions',
  counts: { total: 1, passed: 0, failed: 1, skipped: 0, quarantined: 0 },
  failures: [{ testName, errorType: 'error', message }],
};
fs.writeFileSync(outPath, `${JSON.stringify(fragment, null, 2)}\n`, 'utf8');
NODE
}

record_fragment() {
  local adapter="$1"
  local suite_id="$2"
  local file_path="$3"
  local relative="${file_path#"$RUN_DIR"/}"
  printf '%s\t%s\t%s\n' "$adapter" "$suite_id" "$relative" >> "$FRAGMENTS_TSV"
}

run_web_phase() {
  local suite="$1"
  local workspace="$2"
  local seed_script="$3"
  local -a specs=()
  local spec=""
  while IFS= read -r spec; do
    [[ -n "$spec" ]] && specs+=("$spec")
  done < <(jq -r --arg suite "$suite" '.suites[]? | select(.suite == $suite) | .selectors[]' "$SELECTION_FILE")
  if [[ "${#specs[@]}" -eq 0 ]]; then
    return 0
  fi
  if [[ "$SETUP_FAILED" -eq 1 ]]; then
    local fallback="$RUN_DIR/$suite/setup-fallback.json"
    write_generic_failure "$suite" "On-demand E2E setup" "$SETUP_ERROR" "$fallback"
    record_fragment generic "$suite" "$fallback"
    OVERALL_RC=1
    return 0
  fi
  local seed_log="$LOG_DIR/seed-${suite}.log"
  local seed_log_rel="logs/seed-${suite}.log"
  local seed_start_s seed_end_s seed_duration_ms seed_rc=0
  ci_stage "seed ${suite}"
  ci_group_start "seed ${suite}"
  seed_start_s="$(date +%s)"
  node "$seed_script" 2>&1 | tee "$seed_log"
  seed_rc=$?
  ci_group_end
  seed_end_s="$(date +%s)"
  seed_duration_ms=$(((seed_end_s - seed_start_s) * 1000))
  if [[ "$seed_rc" -ne 0 ]]; then
    local seed_fallback="$RUN_DIR/$suite/setup-fallback.json"
    write_generic_failure "$suite" "On-demand E2E ${suite} seed" \
      "${suite} E2E seed failed; see ${seed_log_rel}" "$seed_fallback"
    record_fragment generic "$suite" "$seed_fallback"
    OVERALL_RC=1
    ci_failure_annotation "$suite" "${suite} E2E seed failed (exit ${seed_rc}); see ${seed_log_rel}"
    echo "--- failure tail: ${seed_log_rel} (last 50 lines) ---" >&2
    tail -n 50 "$seed_log" >&2 || true
    return 0
  fi
  ci_pass_summary "seed-${suite}" "$seed_duration_ms" "$seed_log_rel"

  local out_dir="$RUN_DIR/$suite/report"
  local json_out="$out_dir/playwright.json"
  local log_file="$LOG_DIR/playwright-${suite}.log"
  local log_rel="logs/playwright-${suite}.log"
  mkdir -p "$out_dir"
  ci_stage "playwright ${suite}"
  ci_group_start "playwright ${suite}"
  local start_s end_s duration_ms
  start_s="$(date +%s)"
  PLAYWRIGHT_HTML_OUTPUT_DIR="$out_dir" \
    PLAYWRIGHT_JSON_OUTPUT_NAME="$json_out" \
    PLAYWRIGHT_HTML_OPEN=never \
    E2E_STEP_SCREENSHOTS=true \
    CI="$CI" \
    npm run test:e2e -w "$workspace" -- \
    --reporter=../../scripts/e2e-html-steps-reporter.ts \
    --add-reporter=json \
    "${specs[@]}" 2>&1 | tee "$log_file"
  local rc=${PIPESTATUS[0]}
  ci_group_end
  end_s="$(date +%s)"
  duration_ms=$(((end_s - start_s) * 1000))
  if [[ "$rc" -ne 0 ]]; then
    OVERALL_RC=1
  fi
  if [[ -f "$json_out" ]]; then
    record_fragment playwright "$suite" "$json_out"
    if [[ "$rc" -eq 0 ]]; then
      ci_pass_summary "$suite" "$duration_ms" "$log_rel"
    fi
  else
    local fallback="$out_dir/runner-fallback.json"
    write_generic_failure "$suite" "Playwright suite ${suite}" \
      "Playwright did not write playwright.json; see ${log_rel}" "$fallback"
    record_fragment generic "$suite" "$fallback"
  fi
  if [[ "$rc" -ne 0 || ! -f "$json_out" ]]; then
    ci_failure_annotation "$suite" "Playwright failed (exit ${rc}); see ${log_rel}"
    echo "--- failure tail: ${log_rel} (last 50 lines) ---" >&2
    tail -n 50 "$log_file" >&2 || true
  fi
}

deps_log="$LOG_DIR/e2e-deps.log"
deps_log_rel="logs/e2e-deps.log"
ci_stage "e2e deps"
ci_group_start "e2e deps"
deps_start_s="$(date +%s)"
make e2e_deps 2>&1 | tee "$deps_log"
deps_rc=$?
ci_group_end
deps_end_s="$(date +%s)"
deps_duration_ms=$(((deps_end_s - deps_start_s) * 1000))
if [[ "$deps_rc" -ne 0 ]]; then
  SETUP_FAILED=1
  SETUP_ERROR="make e2e_deps failed; see ${deps_log_rel}"
  OVERALL_RC=1
  ci_failure_annotation "e2e-deps" "make e2e_deps failed (exit ${deps_rc}); see ${deps_log_rel}"
  echo "--- failure tail: ${deps_log_rel} (last 50 lines) ---" >&2
  tail -n 50 "$deps_log" >&2 || true
else
  ci_pass_summary "e2e-deps" "$deps_duration_ms" "$deps_log_rel"
fi

run_web_phase web @metaboost/web tools/web/seed-e2e.mjs
run_web_phase management-web @metaboost/management-web tools/management-web/seed-e2e.mjs

finished_at="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
fragment_args=()
while IFS=$'\t' read -r adapter suite_id relative; do
  [[ -n "$adapter" && -n "$relative" ]] || continue
  fragment_args+=(--fragment "${adapter}:${suite_id}:${RUN_DIR}/${relative}")
done < "$FRAGMENTS_TSV"
if [[ "${#fragment_args[@]}" -eq 0 ]]; then
  fallback="$RUN_DIR/empty-fallback.json"
  write_generic_failure "on-demand-e2e" "On-demand E2E run" "No report fragments were produced." "$fallback"
  fragment_args+=(--fragment "generic:on-demand-e2e:$fallback")
fi

ci_stage "normalize"
ci_group_start "normalize"
normalize_start_s="$(date +%s)"
node "$NORMALIZE_SCRIPT" \
  --tier full \
  --repo "$REPO_NAME" \
  --ref "$REF_NAME" \
  --sha "$SHA" \
  --workflow "$WORKFLOW_NAME" \
  --run-id "$RUN_ID" \
  --run-url "$RUN_URL" \
  --branch "$BRANCH" \
  --started-at "$STARTED_AT" \
  --finished-at "$finished_at" \
  --platform linux \
  --runner github-actions \
  --out "$RUN_DIR/test-run-summary.json" \
  "${fragment_args[@]}" 2>&1 | tee "$LOG_DIR/normalize.log"
normalize_rc=$?
ci_group_end
normalize_end_s="$(date +%s)"
normalize_duration_ms=$(((normalize_end_s - normalize_start_s) * 1000))
if [[ "$normalize_rc" -ne 0 ]]; then
  OVERALL_RC=1
  ci_failure_annotation "normalize" "Report normalization failed (exit ${normalize_rc}); see logs/normalize.log"
  echo "--- failure tail: logs/normalize.log (last 50 lines) ---" >&2
  tail -n 50 "$LOG_DIR/normalize.log" >&2 || true
else
  ci_pass_summary "normalize" "$normalize_duration_ms" "logs/normalize.log"
fi

if [[ -f "$RUN_DIR/test-run-summary.json" ]]; then
  node "$SUMMARY_SCRIPT" --summary "$RUN_DIR/test-run-summary.json" \
    --out "$RUN_DIR/test-run-summary.md" > "$LOG_DIR/summary.log" 2>&1 || true
fi

exit "$OVERALL_RC"
