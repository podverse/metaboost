# MetaBoost alpha deploy catch-up

## Goal

Ship `origin/develop` to MetaBoost alpha (`alpha.metaboost.cc`). Then move the alpha database
from Postgres 18 to 19 so the GitOps overlay stops holding back the base image.

## Where alpha is deployed

The GitOps repo is **`metaboost.cc`** (sibling checkout). Argo CD apps under
`argocd/metaboost-alpha/` track its `main` branch. `k.podcastdj.com` only deploys Podverse.
Its only MetaBoost reference is in the Argo CD notifications config.

## State on 2026-12-05

- `metaboost.cc` `main` pins every MetaBoost base `?ref=`, image `newTag`, and
  `READINESS_API_EXPECTED_RELEASE` to **`0.1.16-staging.2`** (published 2026-06-24). That is the
  newest MetaBoost tag. Every `metaboost-alpha-*` Argo CD app is Synced and Healthy at
  `metaboost.cc` HEAD `0c439cf`.
- `origin/develop` is 214 commits past `0.1.16-staging.2`. No newer staging tag exists, so
  alpha cannot move until Publish (staging) mints `0.1.16-staging.3`.
- `staging` is a fast-forward ancestor of `develop`. `gh` is logged in.
- `metaboost-db-0` runs Postgres 18 with its data in `/var/lib/postgresql/18` (74 MB). The
  `metaboost.cc` db overlay pins `postgres` to `"18.3"`. That pin overrides the base
  `postgres:19.0`.

## What ships in the new tag

Most of the range is dependency upgrades and agent guidance. These parts reach the cluster:

- **App images:** Node 26 runtime, Nodemailer 10 in the API, and the web-push 4 named-export
  fix. Without that fix the API threw at start on web-push 4. Also TypeORM, Prettier, Next
  bundle analyzer, Storybook, and other npm upgrades.
- **Base manifests:** `busybox:1.38` and `postgres:19-alpine` init containers,
  `curlimages/curl:8.23.0`, `postgres:19.0` in the ops CronJobs, `node:26-slim` superuser
  CronJobs, and a relaxed `management_user` read check in `verify-bootstrap-contract.sh`.
- **keyvaldb:** `valkey/valkey:7-alpine` becomes `valkey/valkey:9-alpine`. Valkey 9 loads the
  Valkey 7 dump, and the next save writes RDB 81, which Valkey 7 cannot read. **The keyvaldb
  image cannot be rolled back to 7 after this sync.** No overlay pin holds it back.
- **Database server:** the base moves to `postgres:19.0`, but the alpha overlay keeps 18.3.
  The pin stays until Phase 3.

Checked for the pin and found nothing to act on:

- **Migrations:** none. No new file under `linear-migrations/app` or `linear-migrations/management`.
  `0003a` and `0003b` changed only in their pg_dump headers, and they run only on a fresh
  database.
- **Env:** none. The `validation.ts` diffs only reorder imports. No `.env.example`,
  `source/*.env`, or `validate-env.ts` change.
- **Postgres 19 clients against the 18.3 server:** the init containers and ops CronJobs connect
  over the network with `pg_isready` and `psql`. A 19 client talks to an 18 server, so the
  Phase 2 pin is safe with the db overlay still on 18.3.

## Blockers before the staging sync

1. **Release notes.** `release-notes/0.1.16.md` does not exist. `release-notes/scratchpad/` has
   six entry files, and the leftover `release-notes/scratchpad.md` still has two entries
   (Nodemailer 10, web-push 4). `sync-develop-to-staging.sh` refuses on both counts.
2. **llm-guidance pointer.** `develop` commit `366ea1c` added the `org-naming.mdc` symlink, but
   the recorded `llm-guidance` commit is still `b4dd5bd`, which does not contain that file. The
   local checkout is on `d1071ea` (ahead, detached HEAD), so `git status` shows
   ` M llm-guidance`. Publish (staging) does not read this worktree, but **abcdeploysteps**
   stops on it and a fresh clone has a dangling symlink.

## Phase 1: clear the blockers on `develop`

### 1a. Bump the llm-guidance pointer (guidance only)

**Root**, MetaBoost repo:

```bash
git switch -c llm/llm-guidance-org-naming
git add llm-guidance
git commit -m 'Point llm-guidance at the commit with org-naming.mdc.'
git push -u origin llm/llm-guidance-org-naming
gh pr create --base develop --fill
```

Merge that pull request before 1b, so the release-notes branch starts from a clean `develop`.

### 1b. Write the 0.1.16 release notes

Run `/abcreleasenotes metaboost` from an up-to-date `develop`. It writes
`release-notes/0.1.16.md` from every scratchpad entry (including the leftover
`scratchpad.md`) and deletes the consumed entry files. Lead the operator bullets with:

- Valkey 9 cannot be rolled back to 7 after it saves.
- An existing Postgres 18 volume needs `pg_upgrade` before the server image moves to 19.
- `metaboost-signing` now requires Node 26 (only matters for the next npm publish).

Commit on a `chore/release-notes-0-1-16` branch and merge it into `develop`. Afterward
`release-notes/scratchpad/` holds only `README.md`, and `scratchpad.md` has only its
description line.

## Phase 2: publish and pin the app tag (Postgres stays 18.3)

### 2a. Publish (staging)

**Root**, MetaBoost repo, on a clean `develop` matching `origin/develop`:

```bash
git status
./scripts/publish/sync-develop-to-staging.sh
```

Read the new tag from the workflow log. The expected tag is `0.1.16-staging.3`. Do not run
`bump-version.sh`.

### 2b. Pin `metaboost.cc`

**metaboost.cc repo root.** This replaces every `0.1.16-staging.2` (base `?ref=`, image
`newTag`, sidecar `READINESS_API_EXPECTED_RELEASE`). It leaves `postgres` `newTag: "18.3"` alone.

```bash
set new_tag (git -C ../metaboost ls-remote --tags origin 'refs/tags/0.1.16-staging.*' | string match -ar '0\.1\.16-staging\.[0-9]+' | sort -t. -k4n | tail -1)
echo $new_tag
test "$new_tag" != '0.1.16-staging.2'; or echo 'Stop: no new tag yet.'
perl -pi -e "s/0\.1\.16-staging\.2/$new_tag/g" (git grep -l '0.1.16-staging.2' -- apps/metaboost-alpha)
git grep -n '0.1.16-staging.2' -- apps/metaboost-alpha
git grep -nE 'staging\.N|REPLACE_WITH|X\.Y\.Z' -- apps/metaboost-alpha
bash ./scripts/check_metaboost_alpha_version_contract.sh
bash ./scripts/secret-generators/check_db_secret_contract.sh alpha
```

Both `git grep` lines must print nothing. Then:

```bash
git add apps/metaboost-alpha
git commit -m "Pin metaboost-alpha to $new_tag."
git push origin main
```

### 2c. Wait and smoke

Confirm the context first:

```bash
kubectl config current-context
```

From the `metaboost.cc` root after the push:

```bash
kubectl wait -n argocd application/metaboost-alpha-keyvaldb application/metaboost-alpha-ops application/metaboost-alpha-api application/metaboost-alpha-management-api application/metaboost-alpha-web application/metaboost-alpha-management-web --for=jsonpath='{.status.sync.revision}'="$(git rev-parse HEAD)" --timeout=20m
```

```bash
kubectl wait -n argocd application/metaboost-alpha-keyvaldb application/metaboost-alpha-ops application/metaboost-alpha-api application/metaboost-alpha-management-api application/metaboost-alpha-web application/metaboost-alpha-management-web --for=jsonpath='{.status.health.status}'=Healthy --timeout=20m
```

```bash
curl -fsS -o /dev/null -w '%{http_code}\n' https://alpha.metaboost.cc/
curl -fsS -o /dev/null -w '%{http_code}\n' https://api.alpha.metaboost.cc/
curl -fsS -o /dev/null -w '%{http_code}\n' https://management.alpha.metaboost.cc/
curl -fsS -o /dev/null -w '%{http_code}\n' https://management-api.alpha.metaboost.cc/
```

No migrate Job is needed for this pin. Run the bootstrap contract check once to exercise the
new `postgres:19.0` client against the 18.3 server:

```bash
kubectl -n metaboost-alpha create job --from=cronjob/metaboost-db-verify-bootstrap-contract metaboost-db-verify-bootstrap-contract-manual
kubectl wait -n metaboost-alpha --for=condition=complete job/metaboost-db-verify-bootstrap-contract-manual --timeout=20m
kubectl -n metaboost-alpha logs job/metaboost-db-verify-bootstrap-contract-manual
```

## Phase 3: Postgres 18.3 to 19.0 on metaboost-alpha

This is a separate `metaboost.cc` change, and it is not a wipe. Podverse alpha ran the same
upgrade on 2026-12-04 with the files in `k.podcastdj.com/apps/podverse-alpha/db/pg19/`. Copy
them to `metaboost.cc/apps/metaboost-alpha/db/pg19/` and change:

| Podverse value          | MetaBoost value          |
| ----------------------- | ------------------------ |
| `podverse-alpha`        | `metaboost-alpha`        |
| `db-data-podverse-db-0` | `db-data-metaboost-db-0` |
| `podverse-db-opaque`    | `metaboost-db-secrets`   |
| `podverse-db` (STS)     | `metaboost-db`           |
| `podverse_app` database | `DB_APP_NAME` from secret |

`DB_APP_OWNER_USER` is the superuser key in both secrets. The node is `k3s-server` in both. Leave
the pg19 files out of the parent `kustomization.yaml` so Argo CD does not adopt them. Write a
`pg19/README.md` with a pre-upgrade baseline: server version, row counts of a few app and
management tables, and database sizes. **Dump both databases:** the app and management
databases share one cluster, and Podverse dumped only its app database.

Order, mirroring the Podverse README:

1. Dump PVC and dump Job while `metaboost-db` is up. Copy the dump off the node.
2. Rehearse the restore into a scratch PVC on `postgres:19.0`. Compare the baseline counts, then
   delete the rehearsal Job and PVC.
3. Commit a `replicas: 0` patch for `metaboost-db` on `metaboost.cc` `main` and push. API and
   web go unready while the database is down; that is the alpha outage window.
4. Cold copy Job after `pg_controldata` reports the cluster shut down.
5. `pg_upgrade` Job (`tianon/postgres-upgrade:18-to-19`) with `MODE=--check`, then delete and
   re-apply with `MODE=--link`.
6. After `Upgrade Complete`, in one commit set the db overlay `newTag` to `"19.0"` and remove
   the freeze patch. Push `main`.
7. Wait for `metaboost-alpha-db` Synced and Healthy, rerun the bootstrap contract Job, compare
   the baseline counts, and smoke the four hosts.
8. Keep the dump and cold copy for a week of healthy operation, then delete those PVCs and the
   finished pg19 Jobs.

A wipe instead of `pg_upgrade` (deleting `db-data-metaboost-db-0`) needs explicit operator
approval. It would remove every alpha bucket, user, and management account.

## Out of scope

- `sync-staging-to-main.sh` and production GHCR tags. Alpha stays on `X.Y.Z-staging.N`.
- `metaboost-signing` npm publish.
- Beta or production environments. Neither exists.

## Done when

- `metaboost.cc` pins the new staging tag, all eight `metaboost-alpha-*` apps are Synced and
  Healthy at that commit, and the four hosts return 200.
- `metaboost-db-0` runs `postgres:19.0` on `/var/lib/postgresql/19/docker`, the overlay pin says
  `"19.0"`, and the baseline counts match.
