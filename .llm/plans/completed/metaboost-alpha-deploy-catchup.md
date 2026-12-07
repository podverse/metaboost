# MetaBoost alpha deploy catch-up

Finished 2026-12-06. Phase 3 landed on `metaboost.cc` `main` `821312e`.
`metaboost-db-0` runs `postgres:19.0` at `/var/lib/postgresql/19/docker`.
Delete the `pg18-dump` PVC and the cold copy on or after 2026-12-13.

## Goal

MetaBoost alpha (`alpha.metaboost.cc`) runs the current staging app images, then
the database moves from Postgres 18 to 19 so the GitOps overlay matches the
base image `postgres:19.0`.

## Where alpha is deployed

The GitOps repo is **`metaboost.cc`** (sibling checkout). Argo CD apps under
`argocd/metaboost-alpha/` track its `main` branch. `k.podcastdj.com` only deploys
Podverse.

## Status on 2026-12-06

Phases 1 and 2 are done. Do not publish again and do not re-pin for this plan.

- `release-notes/0.1.16.md` is on `origin/develop`. `release-notes/scratchpad/`
  holds only `README.md`.
- `metaboost.cc` `main` `f18b9cd` pins every MetaBoost base `?ref=`, GHCR
  `newTag`, `READINESS_API_EXPECTED_RELEASE`, `API_RELEASE`, and
  `MANAGEMENT_API_RELEASE` to **`0.1.16-staging.4`**.
- `0.1.16-staging.3` is the tag from the failed image build (the API image did
  not copy `scripts/`). It has no images. Do not pin it.
- All eight `metaboost-alpha-*` apps were Synced and Healthy at `f18b9cd`.
  Web and management-web returned 307. Both APIs returned 200.
- `metaboost-db-0` was Postgres 18 with overlay `newTag` `"18.3"` when this
  plan was written. Phase 3 set the pin to `"19.0"` and fixed the kustomization
  comment.
- keyvaldb moved to `valkey/valkey:9-alpine` with the pin. Valkey 9 loads the
  Valkey 7 dump, and the next save writes RDB 81, which Valkey 7 cannot read.
  Do not roll that volume back to 7.

## Phase 3: Postgres 18.3 to 19.0 on metaboost-alpha

This is the remaining work. It is a separate `metaboost.cc` change. It keeps
the data. Podverse alpha ran the same upgrade on 2026-12-04 with the files in
`k.podcastdj.com/apps/podverse-alpha/db/pg19/`. Copy them to
`metaboost.cc/apps/metaboost-alpha/db/pg19/` and change:

| Podverse value | MetaBoost value |
| --- | --- |
| `podverse-alpha` | `metaboost-alpha` |
| `db-data-podverse-db-0` | `db-data-metaboost-db-0` |
| `podverse-db-opaque` | `metaboost-db-secrets` |
| `podverse-db` (STS) | `metaboost-db` |
| `podverse_app` database | `DB_APP_NAME` from secret |

`DB_APP_OWNER_USER` is the superuser key in both secrets. The node is
`k3s-server` in both. Leave the pg19 files out of the parent `kustomization.yaml`
so Argo CD does not adopt them. Write a `pg19/README.md` with a pre-upgrade
baseline: server version, row counts of a few app and management tables, and
database sizes. Dump both databases. The app and management databases share one
cluster, and Podverse dumped only its app database.

Order, mirroring the Podverse README:

1. Dump PVC and dump Job while `metaboost-db` is up. Copy the dump off the node.
2. Rehearse the restore into a scratch PVC on `postgres:19.0`. Compare the
   baseline counts, then delete the rehearsal Job and PVC.
3. Commit a `replicas: 0` patch for `metaboost-db` on `metaboost.cc` `main` and
   push. API and web go unready while the database is down. That is the alpha
   outage window.
4. Cold copy Job after `pg_controldata` reports the cluster shut down.
5. `pg_upgrade` Job (`tianon/postgres-upgrade:18-to-19`) with `MODE=--check`,
   then delete and re-apply with `MODE=--link`.
6. After `Upgrade Complete`, in one commit set the db overlay `newTag` to
   `"19.0"`, fix the kustomization comment, and remove the freeze patch. Push
   `main`.
7. Wait for `metaboost-alpha-db` Synced and Healthy, rerun the bootstrap
   contract Job, compare the baseline counts, and smoke the four hosts.
8. Keep the dump and cold copy for a week of healthy operation, then delete
   those PVCs and the finished pg19 Jobs.

Deleting `db-data-metaboost-db-0` instead of `pg_upgrade` drops every alpha
bucket, user, and management account. That needs an explicit yes in the
conversation that runs it.

## Out of scope

- `sync-staging-to-main.sh` and production GHCR tags. Alpha stays on
  `X.Y.Z-staging.N`.
- `metaboost-signing` npm publish.
- Beta or production environments. Neither exists.
- Podverse third-party pins that are still older than that product's base.
  Those are `org-shared/.llm/plans/completed/alpha-runtime-images.md`.

## Done when

- `metaboost-db-0` runs `postgres:19.0` on `/var/lib/postgresql/19/docker`.
- The db overlay pin says `"19.0"`.
- The baseline counts match.
- `metaboost-alpha-db` is Synced and Healthy, and the four public hosts return
  a successful status.
