## Node.js 26 runtime

- Surfaces: api, management-api, web, management-web, metaboost-signing, k8s
- Change: The runtime pin moves from Node.js 24 to Node.js 26. `.nvmrc`, the Nix dev shell,
  local Dockerfiles (`node:26-slim`), CI `node-version` and the bootstrap image pull, the
  lockfile and staging-sync Node images, the management superuser CronJobs, and the `engines`
  range on the root package and `metaboost-signing` are `>=26.0.0`. `@types/node` is
  `^26.0.0`. Removed Node 25 and 26 APIs (`SlowBuffer`, `fs.F_OK` / `R_OK` / `W_OK` / `X_OK`,
  recursive `fs.rmdir`, `http` `writeHeader`, `_stream_*`) are not used in this repo.
- Who notices: Anyone running the apps, local Docker, the Nix shell, CI, the superuser
  CronJobs after the cluster syncs, and consumers of `metaboost-signing` on the next publish
  (the engines floor is 26).
- Operator steps: Reload the Nix shell (`direnv` or `nix develop`) and rebuild local images.
  After merge, push so Argo CD can sync the CronJob image `node:26-slim`. No env change and
  no data migration. Official `node:26` images include `libatomic`.
