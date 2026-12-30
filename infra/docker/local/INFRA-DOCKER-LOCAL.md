# Local Docker

API (4000), management-api (4100), web (4002), management-web (4102), postgres (5532),
valkey (6479, `--databases 32`) exposed on host. **Sidecars are never exposed in Docker or K8s** — web and
management-web sidecars have no host port mapping; only the web/management-web containers
reach them on the internal network via RUNTIME_CONFIG_URL. Sidecars are only reachable on
localhost when run via `npm run dev` (e.g. `npm run dev:web-sidecar`, port 4001;
`npm run dev:management-web-sidecar`, port 4101); those processes load **`apps/*/sidecar/.env`** from **`merge-env --profile dev`**, while Compose sidecar containers use **`infra/config/local/*-sidecar.env`** (**`local_docker`**). Shared network:
`metaboost_local_network`. Host ports 5532/6479 avoid conflict with default Postgres/Valkey
(5432/6379), including when another project on the same machine uses those default ports.

## Shared backing infra & parallel worktrees

Dev and test share the same **`metaboost_local_postgres`** (`:5532`) and **`metaboost_local_valkey`**
(`:6479`, `--databases 32`) containers — there are no separate `metaboost_test_postgres` or
`metaboost_test_valkey` containers. E2E Mailpit (`infra/docker/e2e/docker-compose.yml`) listens on
SMTP `1026` / HTTP `8026` so it never collides with Podverse (`1025`/`8025`).

- **Stable Compose project name:** the local Compose files declare top-level `name: metaboost`, so
  the primary checkout and linked worktrees resolve the same project and reuse the fixed
  `metaboost_local_*` containers and `metaboost_postgres_data` / `metaboost_valkey_data` named
  volumes. Do not override it with a worktree-specific `-p` or `COMPOSE_PROJECT_NAME`.
- **Primary checkout (Slot 0):** uses legacy default ports (`4000`/`4001`/`4002`, `4100`/`4101`/`4102`,
  E2E `4010`–`4020` / `4110`–`4120`), databases (`metaboost_app`, `metaboost_management`,
  `metaboost_app_test`, `metaboost_management_test`), and Valkey DBs `0` (dev) / `1` (test).
- **Linked worktrees (Slots 1..4):** run **`make local_env_worktree_setup`** in the worktree to
  link home overrides, sync shared DB/Valkey passwords from the primary checkout, generate
  slot-isolated host ports and DB names (`metaboost_app_sN`, `metaboost_management_sN`,
  `KEYVALDB_DB=2*N`), and create/migrate the slot's dev databases in `metaboost_local_postgres`.
- **Slot cleanup:** `bash scripts/local-env/cleanup-slot.sh` drops only a linked worktree's
  slot databases (`*_sN`) and flushes only its Valkey DBs (`2*N`, `2*N+1`); Slot 0 is never dropped.
- **Containerized dev flow (`org-sandbox`):** use `make sandbox_deps`, `make sandbox_env_setup`,
  `make sandbox_db_init`, and `make sandbox_dev_up` (see [QUICK-START.md](/docs/QUICK-START.md)).
  `local_env_worktree_setup` and `local_db_init` detect the container (`ORG_SANDBOX_CONTAINER=1` or
  `/.dockerenv`) and use `psql` over `metaboost_local_postgres:5432`/`metaboost_local_valkey:6379`
  instead of host `docker exec`; app env keeps browser URLs on `http://localhost:<slot-port>` and
  linked slot `N` uses slot DB names/Valkey DB index. Storybook uses `STORYBOOK_PORT` (`6006` on
  slot 0, `14000 + N*100 + 80` on linked slot `N`). Host root `node_modules` is not populated in
  this flow; dependencies live in container-owned volumes.

## First run

`make local_infra_up` requires **`infra/config/local/db.env`** (same values Docker Compose uses for `POSTGRES_USER` and bootstrap scripts). Generate it with **`make local_env_setup`** before bringing infra up.

1. Prepare env (from repo root): `make local_env_setup` (or use the home-directory flow:
   `make local_env_prepare`, edit `~/.config/metaboost/local-env-overrides/`, `make local_env_link`,
   `make local_env_setup` — see [docs/development/env/LOCAL-ENV-OVERRIDES.md](/docs/development/env/LOCAL-ENV-OVERRIDES.md)).
2. From repo root:  
   `docker compose -f infra/docker/local/docker-compose.yml --project-directory . up --build`

## Start infra (Postgres, Valkey, and management DB)

From repo root:

- `make local_infra_up` — starts Postgres and Valkey (and pgAdmin). On **first** container start with an empty data volume, Postgres runs the same bootstrap sequence as K8s (`0001`…`0003b` under `/docker-entrypoint-initdb.d/`, including **`0003_apply_linear_baselines.sh`** and generated **`0003a`** / **`0003b`** baseline archives). The dev-only user seed file is **not** run at init (it is applied by **`make local_db_init`**). The app baseline includes `ALTER DEFAULT PRIVILEGES FOR ROLE …` for whoever **`POSTGRES_USER`** is (`DB_APP_OWNER_USER` from **`infra/config/local/db.env`**); **`scripts/database/db.generate-baseline.env`** must use that **same** name when running **`make db_regen_linear_baseline`**, or init fails with a missing role (see **`docs/development/DB-MIGRATIONS.md`**).
- `make local_db_init` — waits for Postgres, applies **app** then **management** linear migrations, re-runs bootstrap **`0001`** (role passwords/grants), applies the dev seed from **`/opt/database/seed-scripts/local-dev-account.sql`** (`0008` content), then runs management migrations and verifies the bootstrap contract. Run after `local_infra_up` (or use **`make local_setup`**, which runs `local_env_setup`, `local_infra_up`, and `local_db_init`). Safe to re-run after rotating DB passwords in `db.env`. **`scripts/database/run-linear-migrations.sh`** uses host **`psql`** when it is on `PATH` (the Nix flake includes **`postgresql`**); if **`psql`** is missing, it runs **`psql` inside the Postgres container** via **`docker exec`** (container name **`metaboost_local_postgres`**, or **`METABOOST_LOCAL_PG_CONTAINER`**). Host-mode contract verification also runs the canonical verifier inside `metaboost_local_postgres` via `docker exec` (no host `psql` required); org-sandbox container mode runs it with TCP `psql` inside the container.

To start only Postgres or Valkey (no management DB):

- `docker compose -f infra/docker/local/docker-compose.yml --project-directory . up postgres`
- `docker compose -f infra/docker/local/docker-compose.yml --project-directory . up valkey`

Default terms rows are created when **api** / **management-api** first start if `terms_version` is empty (not by init SQL).
The local-only dev account (**localdev@example.com** / **Test!1Aa**) is inserted by **`make local_db_init`** (seed file mounted at **`/opt/database/seed-scripts/local-dev-account.sql`**), not during initdb. The seed includes terms acceptance for the bootstrap current version so host dev login can reach the dashboard without the terms gate.

If the browser loops between `/login` and `/dashboard` after host dev (`npm run dev:all`), clear
`api_session` and `api_refresh` cookies for `http://localhost:4002` and use **`localhost`**
(not `127.0.0.1`) so cookie domain and CORS match local env. Management-web superuser:
**`make local_management_superuser_create`** (default **`superuser`** / **`Test!1Aa`**).

API/ORM use `DB_HOST=postgres` and `KEYVALDB_HOST=valkey` when running in Docker (Compose service hostname `valkey`). Kubernetes bases use cluster DNS `metaboost-db` / `metaboost-keyvaldb` for Postgres and Valkey Services.

If Postgres previously failed during init (e.g. ordering bug) or you need a clean data directory, remove the volume and retry: **`make local_down_volumes`** or **`docker volume rm metaboost_postgres_data`**, then **`make local_infra_up`** and **`make local_db_init`**.

## Build only

- API: `docker compose -f infra/docker/local/api/docker-compose.yml build` (from api dir, or use
  combined compose with --project-directory .)
- Combined (all apps): `docker compose -f infra/docker/local/docker-compose.yml --project-directory . build`

## Start/stop app containers only

- `make local_apps_up` — starts API, management-api, web-sidecar, management-web-sidecar,
  web, management-web (Postgres and Valkey must already be running via
  `make local_infra_up`).
- `make local_apps_down` — stops those six app containers. `make local_down` — removes
  app containers and their images (api, management-api, web-sidecar,
  management-web-sidecar, web, management-web).

If using per-service compose files, create the network first:  
`docker network create metaboost_local_network`

## Postgres 18+ volume

Postgres 18 and later mount the volume at `/var/lib/postgresql` (not
`/var/lib/postgresql/data`). The cluster lives at `/var/lib/postgresql/<major>/docker`.
A new major does not open the previous major's directory. When that directory still has
`PG_VERSION`, the container exits with a pg_ctlcluster / data-directory error and does not
initdb.

Remove the local volume and start again. Init recreates the databases. To keep the data,
upgrade the cluster with `pg_upgrade` before starting the new image.

```bash
make local_down
docker volume rm metaboost_postgres_data
make local_infra_up
```
