## Containerized org-sandbox dev flow

- Surfaces: api, web, management-api, management-web, ui, docs
- Change: The web and management-web dev servers read slot ports (`WEB_PORT`,
  `MANAGEMENT_WEB_PORT`) and bind `0.0.0.0` inside `org-sandbox`; the web dev proxy uses
  `API_PORT`; `@metaboost/ui` Storybook honors `STORYBOOK_PORT` (slot 0 `6006`, linked
  slots `+80`) and binds `0.0.0.0` in-container. Local env setup and DB init scripts support
  container mode (backing Docker DNS in app env, browser URLs on `localhost:<slot-port>`,
  in-container `psql` for slot DBs) while host mode keeps `docker exec`. New Make targets wrap
  `org-sandbox deps`/`dev` and container-side env/DB setup, and Phase 1 docs describe the flow.
- Test flow follow-up (org-shared #319 / PR #320): `make test_deps`, `make e2e_test_api`, and the
  Playwright E2E make targets run inside `org-sandbox` against the shared backing services and
  slot-isolated test DBs using the image-installed Playwright Chromium at `/opt/ms-playwright`,
  with no Docker socket or host Playwright dependency. Product AGENTS.md and local verification
  skills now direct agents to run supported narrow API integration and web/management-web E2E
  themselves instead of deferring to the operator. The `org-shared` submodule pointer advances to
  include #320; `org-sandbox deps`/`dev` (#315) is still unmerged.
- Who notices: Developers running MetaBoost dev servers, Storybook, or narrow API/Playwright
  tests inside `org-sandbox` on slot-isolated ports; linked worktrees get slot-isolated
  web/API/Storybook ports, slot DBs, and isolated Valkey DB indexes.
- Live container fixes: container-side slot resolution trusts the sandbox `WORKTREE_SLOT` /
  mounted registry entry instead of worktree-slot pruning through the container `.git` pointer;
  container env setup reuses shared Postgres/Valkey credentials or fails clearly instead of
  generating mismatched passwords; web/management-web app env mirrors required sidecar
  runtime-config keys (including session refresh intervals); and `dev:all`/`dev:all:watch` build
  all shared packages before launching API/web/sidecar processes.
- Compose project name: local Compose files pin `name: metaboost` so linked worktrees share the
  fixed `metaboost_local_*` containers and named Postgres/Valkey volumes with the primary checkout
  instead of colliding under a worktree-derived project name.
- Host-mode DB contract verification: `make local_db_init` runs the canonical bootstrap contract
  verifier inside `metaboost_local_postgres` via `docker exec` with container-local DB host/port,
  so host mode requires only Docker and bash (no host `psql`); org-sandbox container mode keeps
  in-container TCP `psql`, and K8s/canonical verifier behavior is unchanged.
- Test DB sequence ownership: `make test_db_init` and `make test_db_init_management` now
  explicitly transfer any remaining `public` sequences to the read_write role after
  `REASSIGN OWNED` (using `scripts/local-env/test-db-sequence-ownership-sql.sh`), so
  `TRUNCATE ... RESTART IDENTITY CASCADE` in test globalSetup works on fresh test databases
  even for SERIAL-owned sequences such as `billing_domain_event_id_seq`.
- Test global setup DB resolution: API and management-api test globalSetup/setup files and
  `scripts/check-test-requirements.mjs` now prefer non-empty test-specific values
  (`TEST_DB_NAME`, `TEST_MANAGEMENT_DB_NAME`, `TEST_DB_HOST`, `TEST_DB_PORT`, `TEST_KEYVALDB_*`)
  over ambient dev values (`DB_APP_NAME`, `DB_MANAGEMENT_NAME`, `DB_HOST`, `DB_PORT`,
  `KEYVALDB_*`). A slot-3 container run with ambient dev `DB_APP_NAME=metaboost_app_s3` and
  `TEST_DB_NAME=metaboost_app_test_s3` had globalSetup leave the ambient `DB_APP_NAME` in place
  and truncate the dev DB; it now resolves and syncs the test DB values explicitly.
  `scripts/local-env/test-db-env.test.mjs` covers API and management resolution precedence.
- Test Valkey env isolation: management-api test setup now clears ambient `KEYVALDB_*` and
  `MANAGEMENT_API_AUTH_RATE_LIMIT_USE_KEYVALDB` before app config loads, so `/health/ready` skips
  Valkey deterministically inside org-sandbox instead of probing dev/slot Valkey and
  returning 503. API test setup still resolves `KEYVALDB_*` intentionally to reach the shared
  test Valkey. `scripts/local-env/test-valkey-env.test.mjs` covers the cleanup.
- Web unit test slot isolation: `apps/web/src/test/playwright.e2e-server-env.test.ts` now passes
  `env: {}` to `buildE2eWebServers(...)` for default/skip-build assertions so expected port
  defaults (`RUNTIME_CONFIG_URL=http://localhost:4011`) do not pick up ambient org-sandbox slot
  env (`E2E_WEB_*`); explicit slot-override coverage and production `process.env` fallback are
  unchanged. Found while running `npm run test:unit` in the slot-3 container; other `@metaboost/web`
  unit tests do not read ambient env.
- E2E Next server API base isolation: after `make e2e_test_playwright` in slot 3 failed broadly with `fetch failed` / `ECONNREFUSED 127.0.0.1:14300` once the dev stack was stopped, `buildE2eWebAppEnvPrefix` now explicitly sets `API_SERVER_BASE_URL=http://127.0.0.1:<E2E API port>` for Next build/start so `getServerApiBaseUrl()` cannot prefer the dev port from generated `apps/web/.env.local`. Management-web E2E app and sidecar prefixes likewise set `MANAGEMENT_API_SERVER_BASE_URL` (management API E2E port) and `API_SERVER_BASE_URL` (main API E2E port); both prefixes are covered by unit tests for default and slot-overridden ports.
- Operator steps: Requires an `org-shared` submodule with the `org-sandbox deps`/`dev` flow
  (`podverse/org-shared#315` or later) and live Docker verification; provide shared host DB/Valkey
  passwords to the container via `org-sandbox --with-dev-secrets` (`secret/dev/sandbox/metaboost`),
  an existing worktree env, or `METABOOST_PRIMARY_ROOT`; Phase 2 host-npm cleanup remains gated on
  the feature-parity matrix.
