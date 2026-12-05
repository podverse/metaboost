## Node.js 26 runtime

- Surfaces: api, web, management-api, management-web, metaboost-signing, k8s
- Change: The runtime moves from Node.js 24 to Node.js 26 LTS. `.nvmrc`, the Nix flake
  (`nodejs_26`), local Dockerfiles (`node:26-slim`), CI `node-version`, the superuser CronJob
  images, the local superuser Make targets, the lockfile and staging-sync scripts, and the
  bootstrap-contract smoke image all use 26. Root and `metaboost-signing` `engines` are
  `>=26.0.0`. `@types/node` is `^26.6.11`. Removed Node 25 and 26 APIs (`writeHeader`,
  `_stream_*`, `fs.F_OK` / `R_OK` / `W_OK` / `X_OK`, `SlowBuffer`, recursive `fs.rmdir`) are not
  used in this repo.
- Who notices: Anyone running the apps, CI, the published `metaboost-signing` package, or the
  superuser CronJobs after the cluster syncs. The next publish of `metaboost-signing` requires
  Node.js 26.
- Operator steps: After merge, let Argo CD sync so the superuser CronJobs pull `node:26-slim`.
  Reload the local Nix shell so `node` is 26, then reinstall dependencies if native modules were
  built on Node 24.
