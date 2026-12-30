#!/usr/bin/env bash
# Run a Playwright / E2E command with this worktree's slot env vars and, when running
# locally with worktree-slot.mjs available, under the machine-wide E2E concurrency semaphore
# (WORKTREE_MAX_CONCURRENT_E2E=2).
#
# Usage:
#   bash scripts/local-env/exec-e2e.sh [--label <label>] -- <command> [args...]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

LABEL="metaboost-e2e"

while [ $# -gt 0 ]; do
  case "$1" in
    --label)
      LABEL="${2:?--label requires a value}"
      shift 2
      ;;
    --)
      shift
      break
      ;;
    *)
      break
      ;;
  esac
done

if [ $# -eq 0 ]; then
  echo "Usage: $0 [--label <label>] -- <command> [args...]" >&2
  exit 2
fi

# shellcheck source=./runtime-mode.sh
source "$SCRIPT_DIR/runtime-mode.sh"

eval "$(bash "$SCRIPT_DIR/runtime-env.sh")"

# Export convenience URLs derived from slot ports unless caller explicitly overrode them.
export E2E_WEB_BASE_URL="${E2E_WEB_BASE_URL:-http://localhost:${E2E_WEB_PORT}}"
export E2E_MANAGEMENT_WEB_BASE_URL="${E2E_MANAGEMENT_WEB_BASE_URL:-http://localhost:${E2E_MANAGEMENT_WEB_PORT}}"
export MAILPIT_HTTP_URL="${MAILPIT_HTTP_URL:-http://${MAILPIT_HTTP_HOST}:${MAILPIT_HTTP_PORT}}"

# Container E2E uses the image-installed Playwright Chromium from org-shared #320;
# never install or depend on host Playwright browsers or a Docker socket.
if is_org_sandbox_container; then
  PLAYWRIGHT_PATH="${PLAYWRIGHT_BROWSERS_PATH:-/opt/ms-playwright}"
  if [ ! -d "$PLAYWRIGHT_PATH" ] || ! find "$PLAYWRIGHT_PATH" -maxdepth 1 -mindepth 1 -type d -name 'chromium*' -print -quit | grep -q .; then
    echo "Playwright Chromium is not installed in the org-sandbox image under ${PLAYWRIGHT_PATH}." >&2
    echo "The sandbox image must include the pinned Playwright Chromium at /opt/ms-playwright (org-shared#320+)." >&2
    echo "Do not install or use a host Playwright browser; rebuild/recreate the sandbox image or report the missing container capability as a setup gap." >&2
    exit 1
  fi
  export PLAYWRIGHT_BROWSERS_PATH="$PLAYWRIGHT_PATH"
fi

if [ "${CI:-}" = "true" ]; then
  exec "$@"
fi

CLI_PATH=""
if [ -f "$REPO_ROOT/org-shared/worktree-env/bin/worktree-slot.mjs" ]; then
  CLI_PATH="$REPO_ROOT/org-shared/worktree-env/bin/worktree-slot.mjs"
elif [ -f "$REPO_ROOT/../org-shared/worktree-env/bin/worktree-slot.mjs" ]; then
  CLI_PATH="$REPO_ROOT/../org-shared/worktree-env/bin/worktree-slot.mjs"
fi

if [ -n "$CLI_PATH" ]; then
  if command -v node >/dev/null 2>&1; then
    exec node "$CLI_PATH" exec-e2e --label "$LABEL" -- "$@"
  elif [ -x "$REPO_ROOT/scripts/nix/with-env" ]; then
    exec "$REPO_ROOT/scripts/nix/with-env" node "$CLI_PATH" exec-e2e --label "$LABEL" -- "$@"
  fi
fi

exec "$@"
