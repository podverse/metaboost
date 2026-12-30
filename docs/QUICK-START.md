# Quick Start

Shortest path from a fresh clone to a running local instance. Two options: **API + web dev
servers** (with Postgres and Valkey in Docker) or **everything in Docker**. Uses Make where
possible.

Normal human and agent development runs in the Linux `org-sandbox` container with
container-owned Linux `node_modules` volumes. Do not install workspace dependencies on the macOS
host or restore host `node_modules`. See the
[org-shared sandbox](https://github.com/podverse/org-shared/tree/main/sandbox).

## Path C: Containerized dev flow (`org-sandbox`)

From a worktree root with the `org-shared` submodule initialized:

```bash
make local_env_setup         # seed host infra env/secrets
make local_infra_up          # shared Postgres/Valkey on metaboost_local_network
make sandbox_deps            # container-owned Linux node_modules (lockfile-strict)
make sandbox_dev_up          # deps + env + slot DB + npm run dev:all:watch
make sandbox_dev_ports       # print host-browser http://localhost:<slot-port> URLs
make sandbox_dev_logs
make sandbox_dev_status
make sandbox_dev_down
```

`sandbox_dev_up` accepts `SANDBOX_PROFILE=all|main|web` (`all` = `npm run dev:all:watch`,
`main` = `npm run dev:all`, `web` = `npm run dev:web`) and `SANDBOX_DEV_ARGS="--detach"` to run
in the background. Use `make sandbox_storybook` for Storybook on its slot port (`6006` on slot 0,
`14000 + N*100 + 80` on linked slot `N`). Host edits propagate through the `/workspace` bind
mount; if your Docker host does not deliver file events, set `WATCHPACK_POLLING=true` and
`CHOKIDAR_USEPOLLING=true` in the container environment. If the `org-shared` submodule predates
the `org-sandbox deps`/`dev` flow, update it to include `podverse/org-shared#315` or newer.

- `make sandbox_deps` provisions lockfile-strict Linux `node_modules` in container-owned volumes;
  the host worktree root does not get a `node_modules` tree.
- `make sandbox_env_setup` runs `make local_env_worktree_setup` inside the container (container
  backing-service DNS in app env, browser URLs still `http://localhost:<slot-port>`, linked
  worktree slot DBs `metaboost_app_s<N>` / `metaboost_management_s<N>`). Shared Postgres/Valkey
  passwords must come from the host primary env (via `METABOOST_PRIMARY_ROOT` if mounted),
  existing worktree env files, or injected environment variables; current `org-sandbox` has no
  host primary mount, so store the host `DB_*_PASSWORD` / `KEYVALDB_PASSWORD` keys in OpenBao at
  `secret/dev/sandbox/metaboost` and launch with `--with-dev-secrets`. Setup fails clearly rather
  than generating mismatched passwords.
- `make sandbox_db_init` runs `make local_db_init` inside the container for this slot.
- `make sandbox_dev_up` runs the above and starts `npm run dev:all:watch` (API, management API,
  web, management web, both runtime-config sidecars, package/ORM watchers, Storybook). Use
  `SANDBOX_PROFILE=main` for `npm run dev:all`, `SANDBOX_PROFILE=web` for `npm run dev:web`, or
  `SANDBOX_DEV_ARGS="--detach"` to run in the background.
- `make sandbox_storybook` starts Storybook alone on its slot port (`6006` on slot 0; linked slot
  `N` uses `14000 + N*100 + 80`). `npm run storybook` also honors `STORYBOOK_PORT`.
- Host-browser access uses the printed slot URLs: API, web sidecar `/runtime-config`, web, management
  API, management web sidecar `/runtime-config`, management web, and Storybook. Redirects, cookies
  (`API_COOKIE_DOMAIN`/`MANAGEMENT_API_COOKIE_DOMAIN=localhost`), and runtime-config values stay on
  `http://localhost:<slot-port>`.
- Host edits propagate through the `/workspace` bind mount for hot reload. If your Docker host does
  not deliver file events, set `WATCHPACK_POLLING=true` (Next.js webpack watch) and
  `CHOKIDAR_USEPOLLING=true` (Storybook/Vite watch) in the container environment.

## Prerequisites

- **Docker** (required for both paths and for host-side local infrastructure)
- **Make**
- **Linux `org-sandbox` container** for workspace dependencies and npm dev commands (it includes
  Node.js 26). Host Node.js is not used for workspace dependency installs.

## LLM / editor guidance

**`.cursor/`** and **`.cursorrules`** are the source of truth for AI assistants. Shared rules
and skills come from the `org-shared` submodule. The clone steps below check it out. The
symlinks under `.cursor/` are already committed. After that, `org-shared/llm/MARKER` should be
readable. The first `npm install` inside the Linux `org-sandbox` container runs the repo `prepare`
script, which installs git hooks and enables `submodule.recurse` so they keep `org-shared`
updated on later pulls and new worktrees. See
[docs/development/llm/DOCS-DEVELOPMENT-LLM.md](development/llm/DOCS-DEVELOPMENT-LLM.md).

## Path A: API and web dev servers (Postgres and Valkey in Docker)

Run the clone and host-side setup commands below on the host, then install dependencies and run
the npm dev commands inside the worktree's Linux `org-sandbox` container.

```bash
git clone <repo-url> metaboost && cd metaboost
git submodule update --init --recursive
make local_env_setup
```

Provision container-owned Linux workspace dependencies for the worktree once:

```bash
make sandbox_deps
```

Do not run workspace `npm install` on the macOS host or restore host `node_modules`. If you add
or change dependencies later, do it inside the Linux container (for example
`make sandbox_exec CMD="npm install <pkg>"` or `npm install` inside the worktree container) so
`package-lock.json` stays Linux-canonical, and commit the updated lockfile. See
[Lockfile (Linux)](development/LOCKFILE-LINUX.md).

Prepare and link are not required; secrets are auto-generated by `make local_env_setup`. See
[docs/development/env/LOCAL-ENV-OVERRIDES.md](development/LOCAL-ENV-OVERRIDES.md).

`apps/api/.env` is set for API-on-host: `DB_HOST=localhost`, `DB_PORT=5532`, `KEYVALDB_HOST=localhost`, `KEYVALDB_PORT=6479` (so the API on your machine talks to Postgres/Valkey in Docker). The `org-sandbox` launcher rewrites these backing-service hosts to the shared Docker service names inside the container.

Run the infrastructure and database commands on the host, then start the containerized dev
stack with `make sandbox_dev_up` (or run `npm run dev:all` inside the container):

```bash
make local_infra_up
make local_db_init
make sandbox_dev_up
```

(`make local_setup` runs `local_env_setup`, `local_infra_up`, and `local_db_init` in one go—use it instead of the two Make lines above if you prefer.)

- **API:** http://localhost:4000
- **Web:** http://localhost:4002
- **Web runtime-config sidecar:** http://localhost:4001

### Local dev login

After **`make local_db_init`**, the main web app has a seeded account:

- **Email:** `localdev@example.com`
- **Password:** `Test!1Aa`

Management-web requires a superuser from **`make local_management_superuser_create`**
(default username **`superuser`**, password **`Test!1Aa`**).

If the browser loops between `/login` and `/dashboard` or logs **SecurityError** on history
API calls, clear site cookies for `http://localhost:4002` (remove `api_session` and
`api_refresh`) and use **`localhost`** consistently (not `127.0.0.1`). See
[INFRA-DOCKER-LOCAL.md](/infra/docker/local/INFRA-DOCKER-LOCAL.md) for infra details.

`make local_env_setup` seeds `apps/web/sidecar/.env` and `apps/management-web/sidecar/.env` from canonical
template defaults plus overrides; `infra/config/local/*-sidecar.env` remains Docker Compose-only.
See [LOCAL-ENV-OVERRIDES.md](development/LOCAL-ENV-OVERRIDES.md).

To run with auto-rebuild on file changes:

```bash
npm run dev:all:watch
```

### With Podverse and shared feeds (org-shared/dev-env)

The [org-shared dev stack](https://github.com/podverse/org-shared/tree/main/dev-env)
(`../org-shared/dev-env`) brings up MetaBoost and Podverse together on Path A. It serves one
generated set of feeds on
`localhost:4300`, writes the `dev-env.env` home override (`API_RSS_ALLOW_LOOPBACK`), and seeds
MetaBoost RSS buckets whose ids match each feed's `podcast:metaBoost` tag
(`make local_generate_data` with `--manifest`). See its README for the make targets.

## Path B: Everything in Docker

Same clone and env setup, then run the full stack (API, web, sidecar, Postgres, Valkey) in
containers. The sidecar is not exposed to the host; only the web container uses it.

```bash
git clone <repo-url> metaboost && cd metaboost
git submodule update --init --recursive
make local_env_setup
make local_all_up
make local_db_init
```

Alternatively: **`make local_setup`** (env + infra + DB init), then **`make local_apps_up`** or **`make local_apps_up_build`**—starts app containers without bringing Postgres up twice.

- **API:** http://localhost:4000
- **Web:** http://localhost:4002
- **Management API:** http://localhost:4100
- **Management Web:** http://localhost:4102
- Postgres (5532) and Valkey (6479) are on the host for tools if needed; sidecars are
  internal-only.

Teardown is the same as Path A: `make local_down`.

### Full nuke rebuild (all apps in Docker)

For a **from-scratch** local stack—tear down volumes, regenerate env, rebuild images, and start
Postgres, Valkey, pgAdmin, and **all** app containers (API, web, sidecars, management API, management
web)—use:

```bash
make local_nuke_rebuild_run
```

(Use `SUPERUSER_ARGS` for non-interactive setup, for example `make local_management_superuser_create SUPERUSER_ARGS="-u superuser --random-password"`. In Metaboost this target runs in a temporary Docker container on `metaboost_local_network`, so DB hostnames like `postgres` resolve consistently.)

This differs from **`make local_setup`**, which brings up **infra and DB** (`local_env_setup`, **`local_infra_up`**, **`local_db_init`**) but does **not** start app containers—use it for the containerized dev flow (`make sandbox_dev_up`) after a single Make chain. Use **`local_nuke_rebuild_run`** when you want every service, including API and web, running **in Docker** containers.

## Teardown

Stop and remove containers and network (volumes are kept; Postgres and Valkey data persist):

```bash
make local_down
```

To also remove volumes (e.g. for a clean DB and Valkey state), use either:

```bash
make local_down_volumes
```

or the combined full teardown:

```bash
make local_clean
```

(`local_clean` runs `local_down` then `local_down_volumes`.) The next time you start Postgres with an **empty** data volume, init scripts run again on first boot; then run **`make local_db_init`** for migrations and the dev seed user.

## Clean restart

To tear down and start again:

- **Path A:** `make local_down` then `make local_infra_up`, `make local_db_init`, and `make sandbox_dev_up`
- **Path B:** `make local_down` then `make local_all_up` and `make local_db_init`
- **Path B full nuke:** `make local_nuke_rebuild_run` (see Path B section above)

For a **clean** restart (no existing DB or Valkey data), run `make local_clean` (or `make local_down_volumes`) before starting again.

To remove local .env files and recreate them from templates (e.g. to test a clean env setup), run `make local_env_remove` (type **Y** when prompted), then `make env_setup`.

## Reference

- **Env templates:** `infra/config/env-templates/`. Local overrides (gitignored):
  `infra/config/local/`. To remove all local .env files: `make local_env_remove` (prompts for Y).
- **Single README:** Only the root [README.md](/README.md) is named README; other docs use
  full-path names (e.g. [INFRA.md](/infra/INFRA.md), [INFRA-DOCKER-LOCAL.md](/infra/docker/local/INFRA-DOCKER-LOCAL.md)).
