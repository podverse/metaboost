#!/usr/bin/env bash
# Run the nightly MetaBoost unit, API integration, web, and management-web E2E suites,
# writing normalizer fragments and raw reports under NIGHTLY_ARTIFACT_DIR (default
# .artifacts/nightly/web-api) for the report job.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$REPO_ROOT"

ARTIFACT_DIR="${NIGHTLY_ARTIFACT_DIR:-.artifacts/nightly/web-api}"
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
  node - "$FRAGMENT_TSV" "$ARTIFACT_DIR/manifest.json" << 'NODE'
const fs = require('node:fs');
const [tsvPath, outPath] = process.argv.slice(2);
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
  `${JSON.stringify({ job: 'web-api', fragments }, null, 2)}\n`,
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

cleanup() {
  local status=$?
  trap - EXIT
  write_manifest || true
  make e2e_teardown > /dev/null 2>&1 || true
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

run_command() {
  local suite_id="$1"
  shift
  local log_file="$LOG_DIR/${suite_id}.log"
  local start_s end_s duration_ms rc=0
  echo "--- nightly ${suite_id}"
  start_s="$(date +%s)"
  ("$@") 2>&1 | tee "$log_file"
  rc=${PIPESTATUS[0]}
  end_s="$(date +%s)"
  duration_ms=$(((end_s - start_s) * 1000))
  if [[ "$rc" -ne 0 ]]; then
    OVERALL_RC=1
    write_generic_fragment "$suite_id" "failed" "$duration_ms" "logs/${suite_id}.log" \
      "Command exited ${rc}; see logs/${suite_id}.log"
  else
    write_generic_fragment "$suite_id" "passed" "$duration_ms" "logs/${suite_id}.log" ""
  fi
}

run_playwright_suite() {
  local suite_id="$1"
  local workspace="$2"
  local seed_cmd="$3"
  local report_dir="$REPORT_DIR/$suite_id"
  local json_out="$report_dir/playwright.json"
  local log_file="$LOG_DIR/${suite_id}.log"
  mkdir -p "$report_dir"

  echo "--- seed ${suite_id}"
  if ! bash -c "$seed_cmd" 2>&1 | tee "$LOG_DIR/${suite_id}-seed.log"; then
    OVERALL_RC=1
    write_generic_fragment "$suite_id" "failed" "0" "logs/${suite_id}-seed.log" \
      "Seed failed; see logs/${suite_id}-seed.log"
    return
  fi

  echo "--- playwright ${suite_id}"
  local rc=0
  PLAYWRIGHT_HTML_OUTPUT_DIR="$report_dir" \
    PLAYWRIGHT_JSON_OUTPUT_NAME="$json_out" \
    PLAYWRIGHT_HTML_OPEN=never \
    E2E_STEP_SCREENSHOTS=true \
    CI="$CI" \
    npm run test:e2e -w "$workspace" -- \
    --reporter=../../scripts/e2e-html-steps-reporter.ts \
    --add-reporter=json 2>&1 | tee "$log_file"
  rc=${PIPESTATUS[0]}
  if [[ "$rc" -ne 0 ]]; then
    OVERALL_RC=1
  fi
  if [[ -f "$json_out" ]]; then
    record_fragment playwright "$suite_id" "$json_out"
  else
    write_generic_fragment "$suite_id" "failed" "0" "logs/${suite_id}.log" \
      "Playwright did not produce playwright.json (exit ${rc}); see logs/${suite_id}.log"
  fi
}

if ! make test_deps 2>&1 | tee "$LOG_DIR/test-deps.log"; then
  OVERALL_RC=1
  write_generic_fragment "test-deps" "failed" "0" "logs/test-deps.log" "make test_deps failed"
  write_manifest
  exit "$OVERALL_RC"
fi

run_command unit npm run test:unit
run_command api-integration npm run test:e2e:api
run_playwright_suite web @metaboost/web "node tools/web/seed-e2e.mjs"
run_playwright_suite management-web @metaboost/management-web "node tools/management-web/seed-e2e.mjs"

write_manifest
exit "$OVERALL_RC"
