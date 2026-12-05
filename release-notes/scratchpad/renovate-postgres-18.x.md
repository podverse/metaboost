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
