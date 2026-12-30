# Org sandbox targets (shared launcher lives in the org-shared submodule).
#
# Usage from the repo/worktree root:
#   make sandbox_up
#   make sandbox_exec CMD="npm run lint"
#   make sandbox_exec CMD="npm run type-check"
#   make sandbox_refresh_env
#   make sandbox_down
#
# Containerized human dev flow (org-sandbox dev/deps; requires org-shared PR #315+):
#   make sandbox_deps                       # container-owned Linux node_modules
#   make sandbox_env_setup                  # container-side make local_env_worktree_setup
#   make sandbox_db_init                    # container-side make local_db_init (slot DBs)
#   make sandbox_dev_up                     # deps + env + slot DB + npm run dev:all:watch
#   make sandbox_dev_up SANDBOX_PROFILE=main SANDBOX_DEV_ARGS="--detach"
#   make sandbox_storybook                  # Storybook on slot port (6006 / +80)
#   make sandbox_dev_ports                  # host-browser loopback URLs
#   make sandbox_dev_logs|sandbox_dev_status|sandbox_dev_down
#
# Container-side test targets (run inside the sandbox; no Docker socket or host Playwright):
#   make sandbox_deps
#   make sandbox_exec CMD="make test_deps"
#   make sandbox_exec CMD="make e2e_test_api"
#   make sandbox_exec CMD="make e2e_test_web_report_spec SPEC=e2e/<spec>.spec.ts"
#   make sandbox_exec CMD="make e2e_test_management_web_report_spec SPEC=e2e/<spec>.spec.ts"
#
# Optional: SANDBOX_ARGS="--with-dev-secrets" make sandbox_up
#           SANDBOX_ARGS="--allow-domain feeds.example.org" make sandbox_up
#           SANDBOX_DEV_ARGS="--detach" make sandbox_dev_up
#           SANDBOX_DEPS_ARGS="--refresh" make sandbox_deps

SANDBOX_REPO ?= metaboost
SANDBOX_CONFIG ?= $(CURDIR)/sandbox.config.json
SANDBOX_WORKTREE ?= $(CURDIR)
SANDBOX_ARGS ?=
SANDBOX_PROFILE ?= all
SANDBOX_DEV_ARGS ?=
SANDBOX_DEPS_ARGS ?=
SANDBOX_LOG_LINES ?= 200
ORG_SHARED_DIR ?= $(CURDIR)/org-shared
ORG_SANDBOX ?= $(ORG_SHARED_DIR)/sandbox/bin/org-sandbox

.PHONY: sandbox_config sandbox_up sandbox_exec sandbox_refresh_env sandbox_down sandbox_status
.PHONY: sandbox_require_dev_flow sandbox_deps sandbox_env_setup sandbox_db_init
.PHONY: sandbox_dev_up sandbox_storybook sandbox_dev_logs sandbox_dev_status sandbox_dev_ports sandbox_dev_down

sandbox_config:
	@test -f "$(SANDBOX_CONFIG)" || { echo "Missing $(SANDBOX_CONFIG)"; exit 1; }
	@node -e 'const fs=require("fs"); const c=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); const want=process.argv[2]; if(c.repo!==want) throw new Error("sandbox.config.json repo " + c.repo + " != " + want); for(const key of ["backingNetwork","materializedEnvDir","devSecretPaths"]){const v=c[key]; if(!v||(Array.isArray(v)&&v.length===0)) throw new Error("missing " + key)} if(!Array.isArray(c.backingHostnames)||c.backingHostnames.length===0) throw new Error("missing backingHostnames"); console.log("sandbox config: repo=" + c.repo + " network=" + c.backingNetwork + " env=" + c.materializedEnvDir + " services=" + c.backingHostnames.join(","))' "$(SANDBOX_CONFIG)" "$(SANDBOX_REPO)"

sandbox_up: sandbox_config
	@test -x "$(ORG_SANDBOX)" || { echo "Missing $(ORG_SANDBOX); run git submodule update --init --recursive"; exit 1; }
	"$(ORG_SANDBOX)" up --repo "$(SANDBOX_REPO)" --worktree "$(SANDBOX_WORKTREE)" $(SANDBOX_ARGS)

sandbox_exec: sandbox_config
	@test -n "$(CMD)" || { echo 'Usage: make sandbox_exec CMD="npm run lint"'; exit 2; }
	@test -x "$(ORG_SANDBOX)" || { echo "Missing $(ORG_SANDBOX); run git submodule update --init --recursive"; exit 1; }
	"$(ORG_SANDBOX)" exec --worktree "$(SANDBOX_WORKTREE)" -- sh -lc '$(CMD)'

sandbox_refresh_env: sandbox_config
	@test -x "$(ORG_SANDBOX)" || { echo "Missing $(ORG_SANDBOX); run git submodule update --init --recursive"; exit 1; }
	"$(ORG_SANDBOX)" refresh-env --repo "$(SANDBOX_REPO)" --worktree "$(SANDBOX_WORKTREE)"

sandbox_down: sandbox_config
	@test -x "$(ORG_SANDBOX)" || { echo "Missing $(ORG_SANDBOX); run git submodule update --init --recursive"; exit 1; }
	"$(ORG_SANDBOX)" down --worktree "$(SANDBOX_WORKTREE)"

sandbox_status: sandbox_config
	@test -x "$(ORG_SANDBOX)" || { echo "Missing $(ORG_SANDBOX); run git submodule update --init --recursive"; exit 1; }
	"$(ORG_SANDBOX)" status $(SANDBOX_ARGS)

sandbox_require_dev_flow:
	@test -x "$(ORG_SANDBOX)" || { echo "Missing $(ORG_SANDBOX); run git submodule update --init --recursive"; exit 1; }
	@if ! "$(ORG_SANDBOX)" --help 2>&1 | grep -q 'dev up'; then \
		echo "org-sandbox dev/deps flow is unavailable at $(ORG_SANDBOX)."; \
		echo "Update the org-shared submodule to include feat/org-sandbox-dev-flow (podverse/org-shared#315) or newer."; \
		exit 1; \
	fi

sandbox_deps: sandbox_config sandbox_require_dev_flow
	"$(ORG_SANDBOX)" deps --repo "$(SANDBOX_REPO)" --worktree "$(SANDBOX_WORKTREE)" $(SANDBOX_DEPS_ARGS)

sandbox_env_setup: sandbox_deps
	"$(ORG_SANDBOX)" exec --worktree "$(SANDBOX_WORKTREE)" -- make local_env_worktree_setup

sandbox_db_init: sandbox_env_setup
	"$(ORG_SANDBOX)" exec --worktree "$(SANDBOX_WORKTREE)" -- make local_db_init

sandbox_dev_up: sandbox_db_init
	"$(ORG_SANDBOX)" dev up --repo "$(SANDBOX_REPO)" --worktree "$(SANDBOX_WORKTREE)" --profile "$(SANDBOX_PROFILE)" $(SANDBOX_DEV_ARGS)

sandbox_storybook: sandbox_env_setup
	"$(ORG_SANDBOX)" dev up --repo "$(SANDBOX_REPO)" --worktree "$(SANDBOX_WORKTREE)" --profile storybook $(SANDBOX_DEV_ARGS)

sandbox_dev_logs: sandbox_config sandbox_require_dev_flow
	"$(ORG_SANDBOX)" dev logs --worktree "$(SANDBOX_WORKTREE)" --lines "$(SANDBOX_LOG_LINES)"

sandbox_dev_status: sandbox_config sandbox_require_dev_flow
	"$(ORG_SANDBOX)" dev status --worktree "$(SANDBOX_WORKTREE)"

sandbox_dev_ports: sandbox_config sandbox_require_dev_flow
	"$(ORG_SANDBOX)" dev ports --worktree "$(SANDBOX_WORKTREE)" $(SANDBOX_DEV_ARGS)

sandbox_dev_down: sandbox_config sandbox_require_dev_flow
	"$(ORG_SANDBOX)" dev down --worktree "$(SANDBOX_WORKTREE)"
