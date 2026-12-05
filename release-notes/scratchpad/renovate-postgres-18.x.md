## Postgres image 18.7

- Surfaces: k8s
- Change: Local Docker Compose, the alpha database image, the database StatefulSet, and the
  database ops CronJobs move from `postgres:18.3` to `postgres:18.7`. CI, the test Postgres
  container, and the linear-baseline and bootstrap-contract scripts use the same tag. This stays
  on major 18, so existing data directories do not need a dump/restore or `pg_upgrade`.
- Who notices: Operators who run local Postgres, test Postgres, or the alpha database after the
  cluster syncs.
- Operator steps: Merge so Argo CD can sync the database image. Restart local and test Postgres
  containers so they pull `postgres:18.7`. No schema migration.

## Linear baseline archives for Postgres 18.7

- Surfaces: k8s
- Change: Regenerated `0003a_app_linear_baseline.sql.gz` and
  `0003b_management_linear_baseline.sql.gz` with pg_dump from Postgres 18.7. The SQL is unchanged
  aside from the dump version header.
- Who notices: Validate in CI, and a new database initialized from the bootstrap archives.
- Operator steps: none
