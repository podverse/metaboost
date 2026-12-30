# --- Test requirements (local & CI). Shares metaboost_local_postgres (:5532) and metaboost_local_valkey (:6479)
#    with local dev. Each worktree slot gets isolated test DBs (metaboost_app_test[_sN], metaboost_management_test[_sN])
#    and an isolated Valkey logical DB index (TEST_KEYVALDB_DB = slot*2 + 1). ---

.PHONY: test_deps test_postgres_up test_valkey_up test_db_init test_db_init_management test_db_list help_test test_check test_clean validate_ci
.PHONY: sync_k8s_postgres_init check_k8s_postgres_init_sync

# Canonical DB source is infra/k8s/base/db/source (no copy step required).
sync_k8s_postgres_init:
	@echo "sync_k8s_postgres_init: no-op (base/db is canonical)."

check_k8s_postgres_init_sync:
	@bash scripts/database/validate-linear-migrations.sh
	@echo "Linear migration validation passed."

# Default test ports & CI fallback credentials (local dev reads passwords from infra/config/local/db.env & valkey.env).
TEST_DB_PORT ?= 5532
TEST_KEYVALDB_PORT ?= 6479
TEST_PG_USER ?= postgres
TEST_PG_PASSWORD ?= postgres
TEST_DB_NAME ?=
TEST_MANAGEMENT_DB_NAME ?=
TEST_APP_MIGRATOR_USER ?= metaboost_app_migrator
TEST_APP_MIGRATOR_PASSWORD ?= test
TEST_APP_READ_USER ?= metaboost_app_read
TEST_APP_READ_PASSWORD ?= test
TEST_APP_READ_WRITE_USER ?= metaboost_app_read_write
TEST_APP_READ_WRITE_PASSWORD ?= test
TEST_MGMT_MIGRATOR_USER ?= metaboost_management_migrator
TEST_MGMT_MIGRATOR_PASSWORD ?= test
TEST_MGMT_READ_USER ?= metaboost_management_read
TEST_MGMT_READ_PASSWORD ?= test
TEST_MGMT_READ_WRITE_USER ?= metaboost_management_read_write
TEST_MGMT_READ_WRITE_PASSWORD ?= test

TEST_PG_CONTAINER := metaboost_local_postgres
TEST_VALKEY_CONTAINER := metaboost_local_valkey

# Local superset of the CI validate job. CI steps first (linear migration validation,
# build:packages, lint, build:apps, i18n validate, type-check, security:check), then the
# tests CI skips (test_deps and npm run test). Use after make sandbox_deps.
validate_ci:
	@echo "============================================"
	@echo "  Local superset of CI validate"
	@echo "  CI steps, then tests CI skips"
	@echo "============================================"
	@$(MAKE) check_k8s_postgres_init_sync
	@npm run build:packages
	@npm run lint
	@npm run build:apps
	@npm run i18n:validate
	@npm run type-check
	@npm run security:check
	@$(MAKE) test_deps
	@npm run test
	@echo "============================================"
	@echo "  CI steps and local tests passed"
	@echo "============================================"

# Ensure shared Postgres, Valkey, and Mailpit are running and this slot's main and management test DBs exist.
# Run this before npm run test or e2e_test_report.
test_deps: test_postgres_up test_valkey_up test_db_init test_db_init_management e2e_mailpit_up
	@eval "$$(bash scripts/local-env/runtime-env.sh)"; \
	DB_APP="$${TEST_DB_NAME:-metaboost_app_test}"; \
	DB_MGMT="$${TEST_MANAGEMENT_DB_NAME:-metaboost_management_test}"; \
	echo "Test dependencies ready (slot $$WORKTREE_SLOT): main DB $$DB_APP, management DB $$DB_MGMT, Valkey DB $$TEST_KEYVALDB_DB, Mailpit (SMTP $$MAILER_HOST:$$MAILER_PORT / HTTP $$MAILPIT_HTTP_HOST:$$MAILPIT_HTTP_PORT)."

# List this slot's test databases in the shared Postgres (container psql over TCP in org-sandbox).
test_db_list: test_postgres_up
	@eval "$$(bash scripts/local-env/runtime-env.sh)"; \
	RUNTIME_DB_HOST="$$DB_HOST"; \
	RUNTIME_TEST_DB_PORT="$$TEST_DB_PORT"; \
	PG_USER="$(TEST_PG_USER)"; \
	PG_PASS="$(TEST_PG_PASSWORD)"; \
	if [ -f infra/config/local/db.env ]; then \
		set -a; . infra/config/local/db.env; set +a; \
		PG_USER="$${DB_APP_OWNER_USER:-$(TEST_PG_USER)}"; \
		PG_PASS="$${DB_APP_OWNER_PASSWORD:-$(TEST_PG_PASSWORD)}"; \
	fi; \
	source scripts/local-env/runtime-mode.sh; \
	if is_org_sandbox_container; then \
		PG_HOST="$$RUNTIME_DB_HOST"; \
		PG_PORT="$$RUNTIME_TEST_DB_PORT"; \
		run_psql() { PGPASSWORD="$$PG_PASS" psql -h "$$PG_HOST" -p "$$PG_PORT" -U "$$PG_USER" "$$@"; }; \
		TARGET_LABEL="$$PG_HOST:$$PG_PORT"; \
	else \
		run_psql() { docker exec "$(TEST_PG_CONTAINER)" psql -U "$$PG_USER" "$$@"; }; \
		TARGET_LABEL="$(TEST_PG_CONTAINER)"; \
	fi; \
	TARGET_APP="$(if $(TEST_DB_NAME),$(TEST_DB_NAME),$$TEST_DB_NAME)"; \
	TARGET_MGMT="$(if $(TEST_MANAGEMENT_DB_NAME),$(TEST_MANAGEMENT_DB_NAME),$$TEST_MANAGEMENT_DB_NAME)"; \
	echo "Test databases in $$TARGET_LABEL (slot $$WORKTREE_SLOT):"; \
	run_psql -d postgres -c "SELECT datname FROM pg_database WHERE datname IN ('$$TARGET_APP', '$$TARGET_MGMT') ORDER BY datname;"

# Ensure shared Postgres (metaboost_local_postgres) is running on $(TEST_DB_PORT) (idempotent).
# Locally uses Compose with infra/config/local/db.env when available; in CI starts a standalone postgres:19.0 container.
# Inside org-sandbox, uses the shared backing-service DNS name and in-network port instead of Docker.
test_postgres_up:
	@eval "$$(bash scripts/local-env/runtime-env.sh)"; \
	RUNTIME_DB_HOST="$$DB_HOST"; \
	RUNTIME_TEST_DB_PORT="$$TEST_DB_PORT"; \
	PG_PORT="$(TEST_DB_PORT)"; \
	PG_USER="$(TEST_PG_USER)"; \
	PG_PASS="$(TEST_PG_PASSWORD)"; \
	if [ -f infra/config/local/db.env ]; then \
		set -a; . infra/config/local/db.env; set +a; \
		PG_USER="$${DB_APP_OWNER_USER:-$(TEST_PG_USER)}"; \
		PG_PASS="$${DB_APP_OWNER_PASSWORD:-$(TEST_PG_PASSWORD)}"; \
	fi; \
	source scripts/local-env/runtime-mode.sh; \
	if is_org_sandbox_container; then \
		PG_HOST="$$RUNTIME_DB_HOST"; \
		PG_PORT="$$RUNTIME_TEST_DB_PORT"; \
		echo "Using shared Postgres at $$PG_HOST:$$PG_PORT from the org-sandbox backing network."; \
		for i in 1 2 3 4 5 6 7 8 9 10; do \
			if PGPASSWORD="$$PG_PASS" psql -h "$$PG_HOST" -p "$$PG_PORT" -U "$$PG_USER" -d postgres -tAc 'SELECT 1' >/dev/null 2>&1; then \
				echo "Shared Postgres ready ($$PG_HOST:$$PG_PORT)."; \
				exit 0; \
			fi; \
			sleep 1; \
		done; \
		echo "Shared Postgres ($$PG_HOST:$$PG_PORT) is not reachable from org-sandbox."; \
		echo "On the host, start the shared backing services with: make local_infra_up"; \
		echo "If the host service is running, report the missing container network/service capability as a setup gap."; \
		exit 1; \
	elif docker ps -q -f name=^/$(TEST_PG_CONTAINER)$$ | grep -q .; then \
		echo "Shared Postgres already running ($(TEST_PG_CONTAINER))."; \
	elif docker ps -aq -f name=^/$(TEST_PG_CONTAINER)$$ | grep -q .; then \
		echo "Starting existing Postgres container ($(TEST_PG_CONTAINER))..."; \
		docker start $(TEST_PG_CONTAINER); \
		echo "Waiting for Postgres to be ready..."; \
		for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do \
			if docker exec $(TEST_PG_CONTAINER) pg_isready -U "$$PG_USER" >/dev/null 2>&1 || docker exec $(TEST_PG_CONTAINER) pg_isready >/dev/null 2>&1; then break; fi; \
			sleep 1; \
			if [ $$i -eq 20 ]; then echo "Postgres did not become ready (run: docker logs $(TEST_PG_CONTAINER))."; exit 1; fi; \
		done; \
		echo "Shared Postgres ready on port $$PG_PORT."; \
	elif [ -f infra/config/local/db.env ] && [ "$${CI:-}" != "true" ]; then \
		echo "Starting shared Postgres via Compose ($(TEST_PG_CONTAINER))..."; \
		docker network create $(LOCAL_NETWORK) 2>/dev/null || true; \
		docker compose --env-file infra/config/local/db.env -f $(COMPOSE_LOCAL) --project-directory . up -d postgres; \
		echo "Waiting for Postgres to be ready..."; \
		for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30; do \
			if docker exec $(TEST_PG_CONTAINER) pg_isready -U "$$PG_USER" >/dev/null 2>&1; then break; fi; \
			sleep 1; \
			if [ $$i -eq 30 ]; then echo "Postgres did not become ready (run: docker logs $(TEST_PG_CONTAINER))."; exit 1; fi; \
		done; \
		echo "Shared Postgres ready on port $$PG_PORT."; \
	else \
		echo "Starting Postgres ($(TEST_PG_CONTAINER)) on port $$PG_PORT..."; \
		docker run -d --name $(TEST_PG_CONTAINER) \
			-p 127.0.0.1:$$PG_PORT:5432 \
			-e POSTGRES_USER=$(TEST_PG_USER) \
			-e POSTGRES_PASSWORD=$(TEST_PG_PASSWORD) \
			postgres:19.0 \
		|| (echo "If bind failed: check docker ps and free port $$PG_PORT or set TEST_DB_PORT."; exit 1); \
		echo "Waiting for Postgres to be ready..."; \
		for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do \
			if docker exec $(TEST_PG_CONTAINER) pg_isready -U $(TEST_PG_USER) >/dev/null 2>&1; then break; fi; \
			sleep 1; \
			if [ $$i -eq 20 ]; then echo "Postgres did not become ready (run: docker logs $(TEST_PG_CONTAINER))."; exit 1; fi; \
		done; \
		echo "Postgres ready on port $$PG_PORT."; \
	fi

# Ensure shared Valkey (metaboost_local_valkey) is running on $(TEST_KEYVALDB_PORT)
# and flush ONLY this slot's test Valkey DB (TEST_KEYVALDB_DB) — NEVER FLUSHALL or recreate the shared container.
# Inside org-sandbox, uses the shared backing-service DNS name and in-network port instead of Docker.
test_valkey_up:
	@eval "$$(bash scripts/local-env/runtime-env.sh)"; \
	RUNTIME_VK_HOST="$$KEYVALDB_HOST"; \
	RUNTIME_VK_PORT="$$TEST_KEYVALDB_PORT"; \
	VK_PORT="$(TEST_KEYVALDB_PORT)"; \
	VK_DB="$$TEST_KEYVALDB_DB"; \
	VK_PASS="test"; \
	if [ -f infra/config/local/valkey.env ]; then \
		set -a; . infra/config/local/valkey.env; set +a; \
		VK_PASS="$${KEYVALDB_PASSWORD:-test}"; \
	fi; \
	source scripts/local-env/runtime-mode.sh; \
	if is_org_sandbox_container; then \
		echo "Using shared Valkey at $$RUNTIME_VK_HOST:$$RUNTIME_VK_PORT from the org-sandbox backing network."; \
		if ! VALKEY_HOST="$$RUNTIME_VK_HOST" VALKEY_PORT="$$RUNTIME_VK_PORT" VALKEY_PASSWORD="$$VK_PASS" VALKEY_DB="$$VK_DB" \
			node scripts/local-env/test-services.mjs valkey-flush; then \
			echo "Shared Valkey ($$RUNTIME_VK_HOST:$$RUNTIME_VK_PORT) is not reachable from org-sandbox."; \
			echo "On the host, start the shared backing services with: make local_infra_up"; \
			echo "If the host service is running, report the missing container network/service capability as a setup gap."; \
			exit 1; \
		fi; \
		echo "Shared Valkey ready ($$RUNTIME_VK_HOST:$$RUNTIME_VK_PORT; flushed slot $$WORKTREE_SLOT test DB $$VK_DB)."; \
	elif docker ps -q -f name=^/$(TEST_VALKEY_CONTAINER)$$ | grep -q .; then \
		echo "Shared Valkey already running ($(TEST_VALKEY_CONTAINER))."; \
	elif docker ps -aq -f name=^/$(TEST_VALKEY_CONTAINER)$$ | grep -q .; then \
		echo "Starting existing Valkey container ($(TEST_VALKEY_CONTAINER))..."; \
		docker start $(TEST_VALKEY_CONTAINER); \
	elif [ -f infra/config/local/valkey.env ] && [ -f infra/config/local/valkey-source-only.env ] && [ "$${CI:-}" != "true" ]; then \
		echo "Starting shared Valkey via Compose ($(TEST_VALKEY_CONTAINER))..."; \
		docker network create $(LOCAL_NETWORK) 2>/dev/null || true; \
		docker compose --env-file infra/config/local/db.env -f $(COMPOSE_LOCAL) --project-directory . up -d valkey; \
	else \
		echo "Starting Valkey ($(TEST_VALKEY_CONTAINER)) on port $$VK_PORT with --databases 32..."; \
		docker run -d --name $(TEST_VALKEY_CONTAINER) \
			-p 127.0.0.1:$$VK_PORT:6379 \
			valkey/valkey:9-alpine valkey-server --requirepass "$$VK_PASS" --databases 32 \
		|| (echo "If bind failed: check docker ps and free port $$VK_PORT or set TEST_KEYVALDB_PORT."; exit 1); \
	fi; \
	if ! is_org_sandbox_container; then \
		echo "Waiting for Valkey to be ready..."; \
		for i in 1 2 3 4 5 6 7 8 9 10; do \
			if docker exec $(TEST_VALKEY_CONTAINER) valkey-cli -a "$$VK_PASS" ping 2>/dev/null | grep -q PONG; then break; fi; \
			sleep 1; \
			if [ $$i -eq 10 ]; then echo "Valkey did not become ready (run: docker logs $(TEST_VALKEY_CONTAINER))."; exit 1; fi; \
		done; \
		docker exec $(TEST_VALKEY_CONTAINER) valkey-cli -a "$$VK_PASS" -n "$$VK_DB" FLUSHDB >/dev/null; \
		echo "Shared Valkey ready on port $$VK_PORT (flushed slot $$WORKTREE_SLOT test DB $$VK_DB)."; \
	fi

# Create/recreate ONLY this slot's app test database (metaboost_app_test[_sN]), apply linear migrations,
# ensure app DB roles exist (without overwriting existing dev passwords), and apply grants.
test_db_init: test_postgres_up
	@eval "$$(bash scripts/local-env/runtime-env.sh)"; \
	RUNTIME_DB_HOST="$$DB_HOST"; \
	RUNTIME_TEST_DB_PORT="$$TEST_DB_PORT"; \
	SLOT_DB_NAME="$(if $(TEST_DB_NAME),$(TEST_DB_NAME),$$TEST_DB_NAME)"; \
	PG_PORT="$(TEST_DB_PORT)"; \
	PG_USER="$(TEST_PG_USER)"; \
	PG_PASS="$(TEST_PG_PASSWORD)"; \
	APP_MIGRATOR_USER="$(TEST_APP_MIGRATOR_USER)"; \
	APP_MIGRATOR_PASS="$(TEST_APP_MIGRATOR_PASSWORD)"; \
	APP_READ_USER="$(TEST_APP_READ_USER)"; \
	APP_READ_PASS="$(TEST_APP_READ_PASSWORD)"; \
	APP_RW_USER="$(TEST_APP_READ_WRITE_USER)"; \
	APP_RW_PASS="$(TEST_APP_READ_WRITE_PASSWORD)"; \
	if [ -f infra/config/local/db.env ]; then \
		set -a; . infra/config/local/db.env; set +a; \
		PG_USER="$${DB_APP_OWNER_USER:-$$PG_USER}"; \
		PG_PASS="$${DB_APP_OWNER_PASSWORD:-$$PG_PASS}"; \
		APP_MIGRATOR_USER="$${DB_APP_MIGRATOR_USER:-$$APP_MIGRATOR_USER}"; \
		APP_MIGRATOR_PASS="$${DB_APP_MIGRATOR_PASSWORD:-$$APP_MIGRATOR_PASS}"; \
		APP_READ_USER="$${DB_APP_READ_USER:-$$APP_READ_USER}"; \
		APP_READ_PASS="$${DB_APP_READ_PASSWORD:-$$APP_READ_PASS}"; \
		APP_RW_USER="$${DB_APP_READ_WRITE_USER:-$$APP_RW_USER}"; \
		APP_RW_PASS="$${DB_APP_READ_WRITE_PASSWORD:-$$APP_RW_PASS}"; \
	fi; \
	source scripts/local-env/runtime-mode.sh; \
	if is_org_sandbox_container; then \
		PG_HOST="$$RUNTIME_DB_HOST"; \
		PG_PORT="$$RUNTIME_TEST_DB_PORT"; \
		MIGRATION_DB_HOST="$$PG_HOST"; \
		run_psql() { PGPASSWORD="$$PG_PASS" psql -h "$$PG_HOST" -p "$$PG_PORT" -U "$$PG_USER" "$$@"; }; \
	else \
		MIGRATION_DB_HOST="127.0.0.1"; \
		run_psql() { docker exec "$(TEST_PG_CONTAINER)" psql -U "$$PG_USER" "$$@"; }; \
	fi; \
	echo "Creating slot $$WORKTREE_SLOT app test database ($$SLOT_DB_NAME) and ensuring roles..."; \
	run_psql -d postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$$SLOT_DB_NAME' AND pid <> pg_backend_pid();" >/dev/null 2>&1 || true; \
	run_psql -d postgres -c "DROP DATABASE IF EXISTS \"$$SLOT_DB_NAME\";"; \
	run_psql -d postgres -c "CREATE DATABASE \"$$SLOT_DB_NAME\";"; \
	run_psql -d postgres -c "DO \$$$$ BEGIN IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '$$APP_MIGRATOR_USER') THEN CREATE USER \"$$APP_MIGRATOR_USER\" WITH PASSWORD '$$APP_MIGRATOR_PASS'; END IF; IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '$$APP_READ_USER') THEN CREATE USER \"$$APP_READ_USER\" WITH PASSWORD '$$APP_READ_PASS'; END IF; IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '$$APP_RW_USER') THEN CREATE USER \"$$APP_RW_USER\" WITH PASSWORD '$$APP_RW_PASS'; END IF; END \$$$$;"; \
	run_psql -d "$$SLOT_DB_NAME" -c "ALTER DATABASE \"$$SLOT_DB_NAME\" OWNER TO \"$$APP_MIGRATOR_USER\";"; \
	run_psql -d "$$SLOT_DB_NAME" -c "GRANT CONNECT ON DATABASE \"$$SLOT_DB_NAME\" TO \"$$APP_MIGRATOR_USER\", \"$$APP_READ_USER\", \"$$APP_RW_USER\";"; \
	run_psql -d "$$SLOT_DB_NAME" -c "GRANT USAGE, CREATE ON SCHEMA public TO \"$$APP_MIGRATOR_USER\";"; \
	METABOOST_LOCAL_PG_CONTAINER="$(TEST_PG_CONTAINER)" DB_HOST="$$MIGRATION_DB_HOST" DB_PORT="$$PG_PORT" DB_APP_NAME="$$SLOT_DB_NAME" DB_APP_MIGRATOR_USER="$$APP_MIGRATOR_USER" DB_APP_MIGRATOR_PASSWORD="$$APP_MIGRATOR_PASS" \
		bash scripts/database/run-linear-migrations.sh --database app; \
	run_psql -d "$$SLOT_DB_NAME" -c "REASSIGN OWNED BY \"$$APP_MIGRATOR_USER\" TO \"$$APP_RW_USER\";"; \
	run_psql -d "$$SLOT_DB_NAME" -c "$$(bash scripts/local-env/test-db-sequence-ownership-sql.sh "$$APP_RW_USER")"; \
	run_psql -d "$$SLOT_DB_NAME" -c " \
		GRANT CONNECT ON DATABASE \"$$SLOT_DB_NAME\" TO \"$$APP_READ_USER\", \"$$APP_RW_USER\"; \
		GRANT USAGE ON SCHEMA public TO \"$$APP_READ_USER\", \"$$APP_RW_USER\"; \
		GRANT SELECT ON ALL TABLES IN SCHEMA public TO \"$$APP_READ_USER\"; \
		GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO \"$$APP_READ_USER\"; \
		GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public TO \"$$APP_RW_USER\"; \
		GRANT SELECT, USAGE, UPDATE ON ALL SEQUENCES IN SCHEMA public TO \"$$APP_RW_USER\"; \
		ALTER DEFAULT PRIVILEGES FOR ROLE \"$$APP_MIGRATOR_USER\" IN SCHEMA public GRANT SELECT ON TABLES TO \"$$APP_READ_USER\"; \
		ALTER DEFAULT PRIVILEGES FOR ROLE \"$$APP_MIGRATOR_USER\" IN SCHEMA public GRANT SELECT ON SEQUENCES TO \"$$APP_READ_USER\"; \
		ALTER DEFAULT PRIVILEGES FOR ROLE \"$$APP_MIGRATOR_USER\" IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON TABLES TO \"$$APP_RW_USER\"; \
		ALTER DEFAULT PRIVILEGES FOR ROLE \"$$APP_MIGRATOR_USER\" IN SCHEMA public GRANT SELECT, USAGE, UPDATE ON SEQUENCES TO \"$$APP_RW_USER\";"; \
	echo "Test database $$SLOT_DB_NAME and users ready."

# Create/recreate ONLY this slot's management test database (metaboost_management_test[_sN])
# and apply management linear migrations. Requires test_db_init.
test_db_init_management: test_db_init
	@eval "$$(bash scripts/local-env/runtime-env.sh)"; \
	RUNTIME_DB_HOST="$$DB_HOST"; \
	RUNTIME_TEST_DB_PORT="$$TEST_DB_PORT"; \
	SLOT_MGMT_DB_NAME="$(if $(TEST_MANAGEMENT_DB_NAME),$(TEST_MANAGEMENT_DB_NAME),$$TEST_MANAGEMENT_DB_NAME)"; \
	PG_PORT="$(TEST_DB_PORT)"; \
	PG_USER="$(TEST_PG_USER)"; \
	PG_PASS="$(TEST_PG_PASSWORD)"; \
	MGMT_MIGRATOR_USER="$(TEST_MGMT_MIGRATOR_USER)"; \
	MGMT_MIGRATOR_PASS="$(TEST_MGMT_MIGRATOR_PASSWORD)"; \
	MGMT_READ_USER="$(TEST_MGMT_READ_USER)"; \
	MGMT_READ_PASS="$(TEST_MGMT_READ_PASSWORD)"; \
	MGMT_RW_USER="$(TEST_MGMT_READ_WRITE_USER)"; \
	MGMT_RW_PASS="$(TEST_MGMT_READ_WRITE_PASSWORD)"; \
	if [ -f infra/config/local/db.env ]; then \
		set -a; . infra/config/local/db.env; set +a; \
		PG_USER="$${DB_APP_OWNER_USER:-$$PG_USER}"; \
		PG_PASS="$${DB_APP_OWNER_PASSWORD:-$$PG_PASS}"; \
		MGMT_MIGRATOR_USER="$${DB_MANAGEMENT_MIGRATOR_USER:-$$MGMT_MIGRATOR_USER}"; \
		MGMT_MIGRATOR_PASS="$${DB_MANAGEMENT_MIGRATOR_PASSWORD:-$$MGMT_MIGRATOR_PASS}"; \
		MGMT_READ_USER="$${DB_MANAGEMENT_READ_USER:-$$MGMT_READ_USER}"; \
		MGMT_READ_PASS="$${DB_MANAGEMENT_READ_PASSWORD:-$$MGMT_READ_PASS}"; \
		MGMT_RW_USER="$${DB_MANAGEMENT_READ_WRITE_USER:-$$MGMT_RW_USER}"; \
		MGMT_RW_PASS="$${DB_MANAGEMENT_READ_WRITE_PASSWORD:-$$MGMT_RW_PASS}"; \
	fi; \
	source scripts/local-env/runtime-mode.sh; \
	if is_org_sandbox_container; then \
		PG_HOST="$$RUNTIME_DB_HOST"; \
		PG_PORT="$$RUNTIME_TEST_DB_PORT"; \
		MIGRATION_DB_HOST="$$PG_HOST"; \
		run_psql() { PGPASSWORD="$$PG_PASS" psql -h "$$PG_HOST" -p "$$PG_PORT" -U "$$PG_USER" "$$@"; }; \
	else \
		MIGRATION_DB_HOST="127.0.0.1"; \
		run_psql() { docker exec "$(TEST_PG_CONTAINER)" psql -U "$$PG_USER" "$$@"; }; \
	fi; \
	echo "Creating slot $$WORKTREE_SLOT management test database ($$SLOT_MGMT_DB_NAME)..."; \
	run_psql -d postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$$SLOT_MGMT_DB_NAME' AND pid <> pg_backend_pid();" >/dev/null 2>&1 || true; \
	run_psql -d postgres -c "DROP DATABASE IF EXISTS \"$$SLOT_MGMT_DB_NAME\";"; \
	run_psql -d postgres -c "CREATE DATABASE \"$$SLOT_MGMT_DB_NAME\";"; \
	run_psql -d postgres -c "DO \$$$$ BEGIN IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '$$MGMT_MIGRATOR_USER') THEN CREATE USER \"$$MGMT_MIGRATOR_USER\" WITH PASSWORD '$$MGMT_MIGRATOR_PASS'; END IF; IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '$$MGMT_READ_USER') THEN CREATE USER \"$$MGMT_READ_USER\" WITH PASSWORD '$$MGMT_READ_PASS'; END IF; IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '$$MGMT_RW_USER') THEN CREATE USER \"$$MGMT_RW_USER\" WITH PASSWORD '$$MGMT_RW_PASS'; END IF; END \$$$$;"; \
	run_psql -d "$$SLOT_MGMT_DB_NAME" -c "ALTER DATABASE \"$$SLOT_MGMT_DB_NAME\" OWNER TO \"$$MGMT_MIGRATOR_USER\";"; \
	run_psql -d "$$SLOT_MGMT_DB_NAME" -c "GRANT CONNECT ON DATABASE \"$$SLOT_MGMT_DB_NAME\" TO \"$$MGMT_MIGRATOR_USER\", \"$$MGMT_READ_USER\", \"$$MGMT_RW_USER\";"; \
	run_psql -d "$$SLOT_MGMT_DB_NAME" -c "GRANT USAGE, CREATE ON SCHEMA public TO \"$$MGMT_MIGRATOR_USER\";"; \
	METABOOST_LOCAL_PG_CONTAINER="$(TEST_PG_CONTAINER)" DB_HOST="$$MIGRATION_DB_HOST" DB_PORT="$$PG_PORT" DB_MANAGEMENT_NAME="$$SLOT_MGMT_DB_NAME" DB_MANAGEMENT_MIGRATOR_USER="$$MGMT_MIGRATOR_USER" DB_MANAGEMENT_MIGRATOR_PASSWORD="$$MGMT_MIGRATOR_PASS" \
		bash scripts/database/run-linear-migrations.sh --database management; \
	run_psql -d "$$SLOT_MGMT_DB_NAME" -c "REASSIGN OWNED BY \"$$MGMT_MIGRATOR_USER\" TO \"$$MGMT_RW_USER\";"; \
	run_psql -d "$$SLOT_MGMT_DB_NAME" -c "$$(bash scripts/local-env/test-db-sequence-ownership-sql.sh "$$MGMT_RW_USER")"; \
	run_psql -d "$$SLOT_MGMT_DB_NAME" -c " \
		GRANT CONNECT ON DATABASE \"$$SLOT_MGMT_DB_NAME\" TO \"$$MGMT_READ_USER\", \"$$MGMT_RW_USER\"; \
		GRANT USAGE ON SCHEMA public TO \"$$MGMT_READ_USER\", \"$$MGMT_RW_USER\"; \
		GRANT SELECT ON ALL TABLES IN SCHEMA public TO \"$$MGMT_READ_USER\"; \
		GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO \"$$MGMT_READ_USER\"; \
		GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public TO \"$$MGMT_RW_USER\"; \
		GRANT SELECT, USAGE, UPDATE ON ALL SEQUENCES IN SCHEMA public TO \"$$MGMT_RW_USER\"; \
		ALTER DEFAULT PRIVILEGES FOR ROLE \"$$MGMT_MIGRATOR_USER\" IN SCHEMA public GRANT SELECT ON TABLES TO \"$$MGMT_READ_USER\"; \
		ALTER DEFAULT PRIVILEGES FOR ROLE \"$$MGMT_MIGRATOR_USER\" IN SCHEMA public GRANT SELECT ON SEQUENCES TO \"$$MGMT_READ_USER\"; \
		ALTER DEFAULT PRIVILEGES FOR ROLE \"$$MGMT_MIGRATOR_USER\" IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON TABLES TO \"$$MGMT_RW_USER\"; \
		ALTER DEFAULT PRIVILEGES FOR ROLE \"$$MGMT_MIGRATOR_USER\" IN SCHEMA public GRANT SELECT, USAGE, UPDATE ON SEQUENCES TO \"$$MGMT_RW_USER\";"; \
	echo "Management test database $$SLOT_MGMT_DB_NAME ready."

# Stop E2E Mailpit, clean up any legacy test-only containers, and (in linked worktrees) drop this slot's DBs.
# Does NOT remove shared metaboost_local_postgres or metaboost_local_valkey (use make local_down for those).
test_clean:
	@source scripts/local-env/runtime-mode.sh; \
	if is_org_sandbox_container; then \
		echo "Container mode: skipping host Docker test cleanup; shared Postgres, Valkey, and Mailpit are preserved."; \
		echo "Run 'make test_clean' on the host (or remove the worktree slot) to drop slot test databases and containers."; \
	else \
		docker rm -f metaboost_test_postgres metaboost_test_valkey metaboost_e2e_mailpit 2>/dev/null || true; \
		bash scripts/local-env/cleanup-slot.sh || true; \
		echo "Test cleanup complete (E2E Mailpit stopped; shared metaboost_local_postgres/valkey preserved)."; \
	fi

# Print instructions for meeting test requirements.
help_test:
	@echo "Test requirements: shared Postgres ($(TEST_PG_CONTAINER)) on port $(TEST_DB_PORT) and Valkey ($(TEST_VALKEY_CONTAINER)) on port $(TEST_KEYVALDB_PORT)."
	@echo "Each worktree slot gets isolated test databases (metaboost_app_test[_sN], metaboost_management_test[_sN]) and Valkey DB index (slot*2 + 1)."
	@echo ""
	@echo "From repo root, run:"
	@echo "  make test_deps"
	@echo ""
	@echo "This will:"
	@echo "  1. Ensure shared Postgres ($(TEST_PG_CONTAINER)) is running on port $(TEST_DB_PORT)."
	@echo "  2. Ensure shared Valkey ($(TEST_VALKEY_CONTAINER)) is running on port $(TEST_KEYVALDB_PORT) and FLUSHDB only this slot's test DB."
	@echo "  3. Drop and recreate ONLY this slot's app test DB, run linear migrations (--database app), align object/sequence ownership to read_write, and apply role grants."
	@echo "  4. Drop and recreate ONLY this slot's management test DB, run linear migrations (--database management), align object/sequence ownership to read_write, and apply role grants."
	@echo "  5. Start Mailpit (SMTP 1026, web UI 8026) for E2E signup-enabled runs (idempotent)."
	@echo ""
	@echo "Inside org-sandbox, these targets use the shared backing services (metaboost_local_postgres:5432,"
	@echo "metaboost_local_valkey:6379, metaboost_e2e_mailpit:1025/8025) with no Docker socket or host services;"
	@echo "start the host backing services with 'make local_infra_up' / 'make e2e_mailpit_up' if they are missing."
	@echo ""
	@echo "Then run:  make e2e_test_api / make e2e_test_report (or npm run test)."
	@echo ""
	@echo "make test_clean stops E2E Mailpit and cleans up linked worktree slot DBs without touching shared dev containers (host mode only)."
