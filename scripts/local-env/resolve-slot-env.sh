#!/usr/bin/env bash
# Resolve this checkout's parallel-worktree slot env vars (ports, DB names, Valkey DB indices).
# Locates org-shared/worktree-env/bin/worktree-slot.mjs (submodule first, then sibling checkout);
# falls back to Slot 0 defaults when unavailable or when CI=true.
#
# Usage:
#   eval "$(bash scripts/local-env/resolve-slot-env.sh)"
#   eval "$(bash scripts/local-env/resolve-slot-env.sh --cwd /path/to/worktree)"

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

TARGET_CWD="$REPO_ROOT"
FORMAT="shell"

while [ $# -gt 0 ]; do
  case "$1" in
    --cwd)
      TARGET_CWD="${2:?--cwd requires a directory}"
      shift 2
      ;;
    --format)
      FORMAT="${2:?--format requires a value}"
      shift 2
      ;;
    *)
      echo "Usage: $0 [--cwd <dir>] [--format shell|dotenv|json]" >&2
      exit 2
      ;;
  esac
done

emit_slot0_defaults() {
  if [ "$FORMAT" = "dotenv" ]; then
    cat <<'EOF'
WORKTREE_REPO="metaboost"
WORKTREE_SLOT="0"
WORKTREE_DB_SUFFIX=""
DB_PORT="5532"
DB_APP_NAME="metaboost_app"
DB_MANAGEMENT_NAME="metaboost_management"
TEST_DB_PORT="5532"
TEST_DB_NAME="metaboost_app_test"
TEST_MANAGEMENT_DB_NAME="metaboost_management_test"
KEYVALDB_PORT="6479"
KEYVALDB_DB="0"
TEST_KEYVALDB_PORT="6479"
TEST_KEYVALDB_DB="1"
MAILER_PORT="1026"
MAILPIT_HTTP_PORT="8026"
API_PORT="4000"
WEB_SIDECAR_PORT="4001"
WEB_PORT="4002"
MANAGEMENT_API_PORT="4100"
MANAGEMENT_WEB_SIDECAR_PORT="4101"
MANAGEMENT_WEB_PORT="4102"
E2E_WEB_API_PORT="4010"
E2E_WEB_SIDECAR_PORT="4011"
E2E_WEB_PORT="4012"
E2E_WEB_REGISTRY_PORT="4020"
E2E_MANAGEMENT_API_PORT="4110"
E2E_MANAGEMENT_SIDECAR_PORT="4111"
E2E_MANAGEMENT_WEB_PORT="4112"
E2E_MANAGEMENT_REGISTRY_PORT="4120"
VITEST_API_PORT="3999"
VITEST_MANAGEMENT_API_PORT="4199"
STORYBOOK_PORT="6006"
EOF
    return 0
  fi

  cat <<'EOF'
export WORKTREE_REPO='metaboost'
export WORKTREE_SLOT='0'
export WORKTREE_DB_SUFFIX=''
export DB_PORT='5532'
export DB_APP_NAME='metaboost_app'
export DB_MANAGEMENT_NAME='metaboost_management'
export TEST_DB_PORT='5532'
export TEST_DB_NAME='metaboost_app_test'
export TEST_MANAGEMENT_DB_NAME='metaboost_management_test'
export KEYVALDB_PORT='6479'
export KEYVALDB_DB='0'
export TEST_KEYVALDB_PORT='6479'
export TEST_KEYVALDB_DB='1'
export MAILER_PORT='1026'
export MAILPIT_HTTP_PORT='8026'
export API_PORT='4000'
export WEB_SIDECAR_PORT='4001'
export WEB_PORT='4002'
export MANAGEMENT_API_PORT='4100'
export MANAGEMENT_WEB_SIDECAR_PORT='4101'
export MANAGEMENT_WEB_PORT='4102'
export E2E_WEB_API_PORT='4010'
export E2E_WEB_SIDECAR_PORT='4011'
export E2E_WEB_PORT='4012'
export E2E_WEB_REGISTRY_PORT='4020'
export E2E_MANAGEMENT_API_PORT='4110'
export E2E_MANAGEMENT_SIDECAR_PORT='4111'
export E2E_MANAGEMENT_WEB_PORT='4112'
export E2E_MANAGEMENT_REGISTRY_PORT='4120'
export VITEST_API_PORT='3999'
export VITEST_MANAGEMENT_API_PORT='4199'
export STORYBOOK_PORT='6006'
EOF
}

# Compatibility fallback when the pinned org-shared worktree-env predates
# MetaBoost's slot-isolated Storybook port (slot 0: 6006, linked slot N: +80).
emit_env_with_storybook_fallback() {
  local output="$1"
  local format="$2"
  if [ "$format" = "json" ]; then
    printf '%s\n' "$output"
    return 0
  fi

  if [ "$format" = "dotenv" ]; then
    if printf '%s\n' "$output" | grep -q '^STORYBOOK_PORT='; then
      printf '%s\n' "$output"
      return 0
    fi
    local slot
    slot="$(printf '%s\n' "$output" | sed -n 's/^WORKTREE_SLOT="\([0-9][0-9]*\)"$/\1/p' | head -n 1)"
    printf '%s\n' "$output"
    if [ -n "$slot" ]; then
      if [ "$slot" = "0" ]; then
        printf 'STORYBOOK_PORT="6006"\n'
      else
        printf 'STORYBOOK_PORT="%s"\n' "$((14000 + slot * 100 + 80))"
      fi
    fi
    return 0
  fi

  if printf '%s\n' "$output" | grep -q '^export STORYBOOK_PORT='; then
    printf '%s\n' "$output"
    return 0
  fi
  local slot
  slot="$(printf '%s\n' "$output" | sed -n "s/^export WORKTREE_SLOT='\([0-9][0-9]*\)'$/\1/p" | head -n 1)"
  printf '%s\n' "$output"
  if [ -n "$slot" ]; then
    if [ "$slot" = "0" ]; then
      printf "export STORYBOOK_PORT='6006'\n"
    else
      printf "export STORYBOOK_PORT='%s'\n" "$((14000 + slot * 100 + 80))"
    fi
  fi
}

if [ "${CI:-}" = "true" ]; then
  emit_slot0_defaults
  exit 0
fi

is_container_runtime() {
  case "${METABOOST_ENV_RUNTIME:-auto}" in
    container) return 0 ;;
    host) return 1 ;;
  esac
  if [ "${ORG_SANDBOX_CONTAINER:-}" = "1" ]; then
    return 0
  fi
  [ -f /.dockerenv ]
}

is_valid_slot() {
  case "${1:-}" in
    '' | *[!0-9]*) return 1 ;;
    *) return 0 ;;
  esac
}

# Emits the slot env for an explicit slot number. Uses org-shared's computeSlotEnv
# when available and falls back to MetaBoost's profile for minimal/mock checkouts.
SLOT_ENV_RENDER_JS=$(cat <<'NODE'
import fs from "node:fs";
import { pathToFileURL } from "node:url";

const [format, slotRaw, portsPath, targetCwd] = process.argv.slice(1);
const slot = Number.parseInt(slotRaw, 10);

function computeFallback(slotNumber) {
  const isPrimary = slotNumber === 0;
  const suffix = isPrimary ? "" : `_s${slotNumber}`;
  const base = 14000 + slotNumber * 100;
  const ports = isPrimary
    ? {
        api: 4000,
        webSidecar: 4001,
        web: 4002,
        managementApi: 4100,
        managementWebSidecar: 4101,
        managementWeb: 4102,
        e2eWebApi: 4010,
        e2eWebSidecar: 4011,
        e2eWeb: 4012,
        e2eWebRegistry: 4020,
        e2eManagementApi: 4110,
        e2eManagementSidecar: 4111,
        e2eManagementWeb: 4112,
        e2eManagementRegistry: 4120,
        vitestApi: 3999,
        vitestManagementApi: 4199,
      }
    : {
        api: base,
        webSidecar: base + 1,
        web: base + 2,
        managementApi: base + 10,
        managementWebSidecar: base + 11,
        managementWeb: base + 12,
        e2eWebApi: base + 30,
        e2eWebSidecar: base + 31,
        e2eWeb: base + 32,
        e2eWebRegistry: base + 33,
        e2eManagementApi: base + 40,
        e2eManagementSidecar: base + 41,
        e2eManagementWeb: base + 42,
        e2eManagementRegistry: base + 43,
        vitestApi: base + 70,
        vitestManagementApi: base + 71,
      };
  const env = {
    WORKTREE_REPO: "metaboost",
    WORKTREE_SLOT: String(slotNumber),
    WORKTREE_DB_SUFFIX: suffix,
    DB_PORT: "5532",
    DB_APP_NAME: `metaboost_app${suffix}`,
    DB_MANAGEMENT_NAME: `metaboost_management${suffix}`,
    TEST_DB_PORT: "5532",
    TEST_DB_NAME: `metaboost_app_test${suffix}`,
    TEST_MANAGEMENT_DB_NAME: `metaboost_management_test${suffix}`,
    KEYVALDB_PORT: "6479",
    KEYVALDB_DB: String(slotNumber * 2),
    TEST_KEYVALDB_PORT: "6479",
    TEST_KEYVALDB_DB: String(slotNumber * 2 + 1),
    MAILER_PORT: "1026",
    MAILPIT_HTTP_PORT: "8026",
    API_PORT: String(ports.api),
    WEB_SIDECAR_PORT: String(ports.webSidecar),
    WEB_PORT: String(ports.web),
    MANAGEMENT_API_PORT: String(ports.managementApi),
    MANAGEMENT_WEB_SIDECAR_PORT: String(ports.managementWebSidecar),
    MANAGEMENT_WEB_PORT: String(ports.managementWeb),
    E2E_WEB_API_PORT: String(ports.e2eWebApi),
    E2E_WEB_SIDECAR_PORT: String(ports.e2eWebSidecar),
    E2E_WEB_PORT: String(ports.e2eWeb),
    E2E_MANAGEMENT_API_PORT: String(ports.e2eManagementApi),
    E2E_MANAGEMENT_SIDECAR_PORT: String(ports.e2eManagementSidecar),
    E2E_MANAGEMENT_WEB_PORT: String(ports.e2eManagementWeb),
    VITEST_API_PORT: String(ports.vitestApi),
    VITEST_MANAGEMENT_API_PORT: String(ports.vitestManagementApi),
    E2E_WEB_REGISTRY_PORT: String(ports.e2eWebRegistry),
    E2E_MANAGEMENT_REGISTRY_PORT: String(ports.e2eManagementRegistry),
  };
  return env;
}

let env;
if (portsPath && fs.existsSync(portsPath)) {
  const mod = await import(pathToFileURL(portsPath).href);
  env = mod.computeSlotEnv("metaboost", slot);
} else {
  env = computeFallback(slot);
}

if (format === "dotenv") {
  process.stdout.write(
    Object.entries(env)
      .map(([key, value]) => `${key}="${String(value).replace(/"/g, '\\"')}"`)
      .join("\n") + "\n"
  );
} else if (format === "json") {
  process.stdout.write(
    JSON.stringify(
      {
        repoName: "metaboost",
        slot,
        isPrimary: slot === 0,
        worktreePath: targetCwd || null,
        branch: "",
        maxSlots: 4,
        reused: true,
        env,
      },
      null,
      2
    ) + "\n"
  );
} else {
  process.stdout.write(
    Object.entries(env)
      .map(([key, value]) => `export ${key}='${String(value).replace(/'/g, "'\\''")}'`)
      .join("\n") + "\n"
  );
}
NODE
)

PORTS_PATH=""
if [ -f "$REPO_ROOT/org-shared/worktree-env/src/ports.mjs" ]; then
  PORTS_PATH="$REPO_ROOT/org-shared/worktree-env/src/ports.mjs"
elif [ -f "$REPO_ROOT/../org-shared/worktree-env/src/ports.mjs" ]; then
  PORTS_PATH="$REPO_ROOT/../org-shared/worktree-env/src/ports.mjs"
fi

run_slot_env_renderer() {
  local slot="$1"
  local output
  if command -v node >/dev/null 2>&1; then
    output="$(node --input-type=module -e "$SLOT_ENV_RENDER_JS" "$FORMAT" "$slot" "$PORTS_PATH" "$TARGET_CWD")"
    emit_env_with_storybook_fallback "$output" "$FORMAT"
    return 0
  fi
  if [ -x "$REPO_ROOT/scripts/nix/with-env" ]; then
    output="$("$REPO_ROOT/scripts/nix/with-env" node --input-type=module -e "$SLOT_ENV_RENDER_JS" "$FORMAT" "$slot" "$PORTS_PATH" "$TARGET_CWD")"
    emit_env_with_storybook_fallback "$output" "$FORMAT"
    return 0
  fi
  return 1
}

# Inside org-sandbox, only the worktree is mounted at /workspace and its host
# .git pointer does not resolve relative to the container path. worktree-slot's
# registry pruning reads that pointer, so it can treat the container entry as
# stale and re-allocate slot 1. Trust the container's WORKTREE_SLOT or its
# mounted registry entry instead of invoking the pruning allocator.
if is_container_runtime; then
  container_slot=""
  if is_valid_slot "${WORKTREE_SLOT:-}"; then
    container_slot="$WORKTREE_SLOT"
  else
    state_dir="${WORKTREE_STATE_DIR:-/run/secrets/worktree-env}"
    registry="$state_dir/slots/metaboost.json"
    if [ -f "$registry" ] && command -v node >/dev/null 2>&1; then
      found_slot="$(
        node -e '
const fs = require("node:fs");
const [registryPath, targetCwd] = process.argv.slice(1);
try {
  const data = JSON.parse(fs.readFileSync(registryPath, "utf8"));
  const slots = data && data.slots && typeof data.slots === "object" ? data.slots : {};
  let target = targetCwd;
  try { target = fs.realpathSync(targetCwd); } catch {}
  for (const [slotKey, entry] of Object.entries(slots)) {
    if (!entry || typeof entry.worktreePath !== "string") continue;
    let candidate = entry.worktreePath;
    try { candidate = fs.realpathSync(candidate); } catch {}
    if (entry.worktreePath === targetCwd || candidate === target) {
      process.stdout.write(slotKey);
      process.exit(0);
    }
  }
} catch {}
' "$registry" "$TARGET_CWD" 2>/dev/null || true
      )"
      if is_valid_slot "$found_slot"; then
        container_slot="$found_slot"
      fi
    fi
  fi

  if [ -n "$container_slot" ] && run_slot_env_renderer "$container_slot"; then
    exit 0
  fi
fi

CLI_PATH=""
if [ -f "$REPO_ROOT/org-shared/worktree-env/bin/worktree-slot.mjs" ]; then
  CLI_PATH="$REPO_ROOT/org-shared/worktree-env/bin/worktree-slot.mjs"
elif [ -f "$REPO_ROOT/../org-shared/worktree-env/bin/worktree-slot.mjs" ]; then
  CLI_PATH="$REPO_ROOT/../org-shared/worktree-env/bin/worktree-slot.mjs"
fi

if [ -z "$CLI_PATH" ]; then
  emit_slot0_defaults
  exit 0
fi

if command -v node >/dev/null 2>&1; then
  output="$(node "$CLI_PATH" env --repo metaboost --cwd "$TARGET_CWD" --format "$FORMAT")"
  emit_env_with_storybook_fallback "$output" "$FORMAT"
elif [ -x "$REPO_ROOT/scripts/nix/with-env" ]; then
  output="$("$REPO_ROOT/scripts/nix/with-env" node "$CLI_PATH" env --repo metaboost --cwd "$TARGET_CWD" --format "$FORMAT")"
  emit_env_with_storybook_fallback "$output" "$FORMAT"
else
  emit_slot0_defaults
fi
