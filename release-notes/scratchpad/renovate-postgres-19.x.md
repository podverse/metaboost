## Postgres image 19.0

- Surfaces: k8s
- Change: Local Docker Compose, the alpha database image, the database StatefulSet, database
  ops CronJobs, CI, the test Postgres container, and the linear-baseline and bootstrap-contract
  scripts move from Postgres 18.7 to 19.0. Init containers that wait on migrations use
  `postgres:19-alpine`. The volume mount stays `/var/lib/postgresql`. The official image stores
  each major at `/var/lib/postgresql/<major>/docker` and exits before initdb when another
  major's `PG_VERSION` is still on the volume. Existing clusters need `pg_upgrade` or a
  dump/restore. A disposable volume can be deleted so first-start init runs. No application SQL
  change. The Node `pg` client stays on the existing 8.x release.
- Who notices: Operators who run local Postgres, test Postgres, or the alpha database after the
  cluster syncs. An existing 18 volume keeps the database pod down until the cluster is upgraded
  or the volume is removed.
- Operator steps: Before the database image rolls, dump or `pg_upgrade` the alpha cluster, or
  delete PVC `db-data-metaboost-db-0` when a wipe is acceptable. Locally, remove the
  `metaboost_postgres_data` volume (or `pg_upgrade`) and start Postgres again. Remove the test
  Postgres container so the next test start pulls `postgres:19.0`.

## Linear baseline archives for Postgres 19.0

- Surfaces: k8s
- Change: Regenerated `0003a_app_linear_baseline.sql.gz` and
  `0003b_management_linear_baseline.sql.gz` with pg_dump from Postgres 19.0. The SQL is unchanged
  aside from the dump version header. Postgres 19 does not load some pre-19 dumps taken with
  `standard_conforming_strings` off; these archives are dumped by 19.
- Who notices: Validate in CI, and a new database initialized from the bootstrap archives.
- Operator steps: none
