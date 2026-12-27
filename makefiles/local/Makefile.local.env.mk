# --- Local env setup (prepare, link, setup, clean). ---

.PHONY: local_env_prepare local_env_link local_env_setup local_env_worktree_setup local_env_clean local_setup
.PHONY: env_setup local_env_remove local_db_init local_db_init_management local_reset_env_infra local_nuke_rebuild_run
.PHONY: local_clean_env_setup_infra_up

# Local Postgres container (from docker-compose). Superuser for docker exec psql: DB_APP_OWNER_USER in
# infra/config/local/db.env (same file Compose uses for POSTGRES_USER — Podverse parity; do not duplicate here).
LOCAL_PG_CONTAINER ?= metaboost_local_postgres

local_env_prepare:
	bash scripts/local-env/prepare-local-env-overrides.sh

local_env_link:
	bash scripts/local-env/link-local-env-overrides.sh

# Non-destructive local env setup: seed missing env files from canonical templates/examples,
# generate secrets, apply overrides from dev/env-overrides/local/*.env.
local_env_setup:
	bash scripts/local-env/setup.sh
	@echo "Local env setup complete."

# Worktree-aware setup: link home overrides, run slot-aware local_env_setup, and ensure
# this worktree's slot dev DBs exist in metaboost_local_postgres if it is running.
local_env_worktree_setup: local_env_link local_env_setup
	@eval "$$(bash scripts/local-env/resolve-slot-env.sh)"; \
	if docker ps -q -f name=^/$(LOCAL_PG_CONTAINER)$$ 2>/dev/null | grep -q .; then \
		set -a; . infra/config/local/db.env; set +a; \
		eval "$$(bash scripts/local-env/resolve-slot-env.sh)"; \
		echo "Ensuring slot $$WORKTREE_SLOT dev databases ($$DB_APP_NAME, $$DB_MANAGEMENT_NAME) exist in $(LOCAL_PG_CONTAINER)..."; \
		if ! docker exec $(LOCAL_PG_CONTAINER) psql -U "$$DB_APP_OWNER_USER" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$$DB_APP_NAME'" | grep -q 1; then \
			docker exec $(LOCAL_PG_CONTAINER) psql -U "$$DB_APP_OWNER_USER" -d postgres -c "CREATE DATABASE \"$$DB_APP_NAME\" OWNER \"$$DB_APP_OWNER_USER\";"; \
			docker exec $(LOCAL_PG_CONTAINER) psql -U "$$DB_APP_OWNER_USER" -d "$$DB_APP_NAME" -c "GRANT CONNECT ON DATABASE \"$$DB_APP_NAME\" TO \"$$DB_APP_MIGRATOR_USER\", \"$$DB_APP_READ_USER\", \"$$DB_APP_READ_WRITE_USER\"; GRANT USAGE, CREATE ON SCHEMA public TO \"$$DB_APP_MIGRATOR_USER\";"; \
			METABOOST_LOCAL_PG_CONTAINER="$(LOCAL_PG_CONTAINER)" DB_HOST="127.0.0.1" DB_PORT="$$DB_PORT" DB_APP_NAME="$$DB_APP_NAME" DB_APP_MIGRATOR_USER="$$DB_APP_MIGRATOR_USER" DB_APP_MIGRATOR_PASSWORD="$$DB_APP_MIGRATOR_PASSWORD" \
				bash scripts/database/run-linear-migrations.sh --database app; \
			docker exec $(LOCAL_PG_CONTAINER) psql -U "$$DB_APP_OWNER_USER" -d "$$DB_APP_NAME" -c "GRANT USAGE ON SCHEMA public TO \"$$DB_APP_READ_USER\", \"$$DB_APP_READ_WRITE_USER\"; GRANT SELECT ON ALL TABLES IN SCHEMA public TO \"$$DB_APP_READ_USER\"; GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO \"$$DB_APP_READ_USER\"; GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public TO \"$$DB_APP_READ_WRITE_USER\"; GRANT SELECT, USAGE, UPDATE ON ALL SEQUENCES IN SCHEMA public TO \"$$DB_APP_READ_WRITE_USER\";"; \
			docker exec -i $(LOCAL_PG_CONTAINER) psql -U "$$DB_APP_OWNER_USER" -d "$$DB_APP_NAME" -f /opt/database/seed-scripts/local-dev-account.sql; \
			echo "Created and migrated slot $$WORKTREE_SLOT app DB: $$DB_APP_NAME"; \
		else \
			echo "Slot $$WORKTREE_SLOT app DB already exists: $$DB_APP_NAME"; \
		fi; \
		if ! docker exec $(LOCAL_PG_CONTAINER) psql -U "$$DB_APP_OWNER_USER" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$$DB_MANAGEMENT_NAME'" | grep -q 1; then \
			docker exec $(LOCAL_PG_CONTAINER) psql -U "$$DB_APP_OWNER_USER" -d postgres -c "CREATE DATABASE \"$$DB_MANAGEMENT_NAME\";"; \
			docker exec $(LOCAL_PG_CONTAINER) psql -U "$$DB_APP_OWNER_USER" -d "$$DB_MANAGEMENT_NAME" -c "ALTER DATABASE \"$$DB_MANAGEMENT_NAME\" OWNER TO \"$$DB_MANAGEMENT_MIGRATOR_USER\"; GRANT CONNECT ON DATABASE \"$$DB_MANAGEMENT_NAME\" TO \"$$DB_MANAGEMENT_MIGRATOR_USER\", \"$$DB_MANAGEMENT_READ_USER\", \"$$DB_MANAGEMENT_READ_WRITE_USER\"; GRANT USAGE, CREATE ON SCHEMA public TO \"$$DB_MANAGEMENT_MIGRATOR_USER\";"; \
			METABOOST_LOCAL_PG_CONTAINER="$(LOCAL_PG_CONTAINER)" DB_HOST="127.0.0.1" DB_PORT="$$DB_PORT" DB_MANAGEMENT_NAME="$$DB_MANAGEMENT_NAME" DB_MANAGEMENT_MIGRATOR_USER="$$DB_MANAGEMENT_MIGRATOR_USER" DB_MANAGEMENT_MIGRATOR_PASSWORD="$$DB_MANAGEMENT_MIGRATOR_PASSWORD" \
				bash scripts/database/run-linear-migrations.sh --database management; \
			docker exec $(LOCAL_PG_CONTAINER) psql -U "$$DB_APP_OWNER_USER" -d "$$DB_MANAGEMENT_NAME" -c "GRANT USAGE ON SCHEMA public TO \"$$DB_MANAGEMENT_READ_USER\", \"$$DB_MANAGEMENT_READ_WRITE_USER\"; GRANT SELECT ON ALL TABLES IN SCHEMA public TO \"$$DB_MANAGEMENT_READ_USER\"; GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO \"$$DB_MANAGEMENT_READ_USER\"; GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public TO \"$$DB_MANAGEMENT_READ_WRITE_USER\"; GRANT SELECT, USAGE, UPDATE ON ALL SEQUENCES IN SCHEMA public TO \"$$DB_MANAGEMENT_READ_WRITE_USER\";"; \
			echo "Created and migrated slot $$WORKTREE_SLOT management DB: $$DB_MANAGEMENT_NAME"; \
		else \
			echo "Slot $$WORKTREE_SLOT management DB already exists: $$DB_MANAGEMENT_NAME"; \
		fi; \
	else \
		echo "Note: $(LOCAL_PG_CONTAINER) is not running; start shared infra with 'make local_infra_up' and re-run 'make local_env_worktree_setup' (or 'make local_db_init')."; \
	fi
	@echo "Worktree env setup complete."

local_env_clean:
	@running=$$(docker ps -q --filter "name=metaboost_local_" 2>/dev/null); \
	if [ -n "$$running" ]; then \
		echo "ERROR: local_env_clean cannot run while Metaboost local containers are running."; \
		echo "Stop them first with: make local_down"; \
		docker ps --filter "name=metaboost_local_" --format "  {{.Names}}"; \
		exit 1; \
	fi
	@echo "Removing local env files and dev/env-overrides/local/*.env (repo symlinks to home overrides)..."
	@rm -f $(ROOT)infra/config/local/*.env \
		$(ROOT)apps/api/.env \
		$(ROOT)apps/web/.env.local \
		$(ROOT)apps/web/sidecar/.env \
		$(ROOT)apps/management-api/.env \
		$(ROOT)apps/management-web/.env.local \
		$(ROOT)apps/management-web/sidecar/.env
	@rm -f $(ROOT)dev/env-overrides/local/*.env
	@echo "Local env files removed. If you use home overrides, run make local_env_link before make local_env_setup. Home files under ~/.config/metaboost/local-env-overrides/ are unchanged."

# One-shot: env setup then start local infrastructure and initialize DB (migrations + seed).
local_setup: local_env_setup local_infra_up local_db_init

# Full reset: tear down Docker/tests, remove generated env, re-seed home override stubs, link,
# regenerate env, then start local infrastructure. Sequential (safe with make -j).
local_clean_env_setup_infra_up:
	$(MAKE) local_clean
	$(MAKE) local_env_clean
	$(MAKE) local_env_prepare
	$(MAKE) local_env_link
	$(MAKE) local_env_setup
	$(MAKE) local_infra_up
	$(MAKE) local_db_init

# Backward-compatible alias (canonical target is local_env_setup). See docs/development/env/LOCAL-ENV-OVERRIDES.md.
env_setup: local_env_setup
	@echo "Env files ready (infra/config/local/*.env, apps/*/.env or .env.local)."
	@echo "apps/api/.env is set for API-on-host (localhost:5532, localhost:6479). infra/config/local/api.env is for Docker (postgres, valkey)."
	@echo "apps/management-api/.env is set for Management API on host."
	@echo "After make local_infra_up, run make local_db_init (or make local_db_migrate_linear_all manually), then make local_management_superuser_create (runs in a temporary Docker container on $(LOCAL_NETWORK))."

# Remove local .env files (prompts for Y). Runs local_clean first. Prefer prepare/link/setup flow; see docs/development/env/LOCAL-ENV-OVERRIDES.md.
local_env_remove: local_clean
	@bash scripts/remove-local-env.sh

# Full reset: remove env and containers, recreate env, then bring up Postgres and Valkey.
local_reset_env_infra:
	$(MAKE) local_env_remove
	$(MAKE) env_setup
	$(MAKE) local_infra_up
	$(MAKE) local_db_init

# Nuclear rebuild: tear down, prune app images, env setup, infra, then build
# and start all app containers in Docker. After local_env_clean, runs
# local_env_prepare and local_env_link (same as local_clean_env_setup_infra_up) so home overrides
# are restored before local_env_setup. For stuck host dev ports, run
# scripts/development/kill-metaboost-port-blockers.sh manually (not invoked from Make).
local_nuke_rebuild_run:
	$(MAKE) local_clean
	$(MAKE) local_env_clean
	$(MAKE) local_env_prepare
	$(MAKE) local_env_link
	$(MAKE) local_prune_metaboost_images
	$(MAKE) local_env_setup
	$(MAKE) local_infra_up
	$(MAKE) local_db_init
	$(MAKE) local_apps_up_build
	@echo ""
	@echo "============================================"
	@echo "Local environment fully rebuilt and running!"
	@echo "============================================"
	@echo "  API:              http://127.0.0.1:4000"
	@echo "  Web:              http://127.0.0.1:4002"
	@echo "  Management API:   http://127.0.0.1:4100"
	@echo "  Management Web:   http://127.0.0.1:4102"
	@echo "  pgAdmin:          http://127.0.0.1:4050"
	@echo "Stop app containers: make local_apps_down | Stop everything: make local_down"
	@echo ""

# Reset management database in local Postgres (metaboost_local_postgres). Run after local_infra_up.
# This prepares an empty management database and roles; run linear migrations and create/update the superuser as separate steps.
local_db_init_management: infra/config/local/db.env
	@docker ps -q -f name=^/$(LOCAL_PG_CONTAINER)$$ | grep -q . || (echo "Error: Start local Postgres first: make local_infra_up"; exit 1)
	@set -a; . infra/config/local/db.env; set +a; \
	echo "Creating management database $$DB_MANAGEMENT_NAME..."; \
	docker exec $(LOCAL_PG_CONTAINER) psql -U "$$DB_APP_OWNER_USER" -d postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '"'"'"$$DB_MANAGEMENT_NAME"'"'"' AND pid <> pg_backend_pid();" 2>/dev/null || true; \
	docker exec $(LOCAL_PG_CONTAINER) psql -U "$$DB_APP_OWNER_USER" -d postgres -c "DROP DATABASE IF EXISTS $$DB_MANAGEMENT_NAME;"; \
	docker exec $(LOCAL_PG_CONTAINER) psql -U "$$DB_APP_OWNER_USER" -d postgres -c "CREATE DATABASE $$DB_MANAGEMENT_NAME;"; \
	bash $(ROOT)scripts/local-env/local-management-db.sh $(LOCAL_PG_CONTAINER) create-roles; \
	bash $(ROOT)scripts/local-env/local-management-db.sh $(LOCAL_PG_CONTAINER) grants "$$DB_MANAGEMENT_NAME"; \
	echo "Management database $$DB_MANAGEMENT_NAME reset with roles/grants."; \
	echo "Next steps:"; \
	echo "  make local_db_migrate_linear_management"; \
	echo "  make local_management_superuser_create   # temporary Docker runner on $(LOCAL_NETWORK)"
