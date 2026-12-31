# Linux-canonical package lockfile

CI runs on **Linux** (GitHub Actions `ubuntu-latest`). Several dependencies use **optional**,
platform-specific native bindings (e.g. `@parcel/watcher`, `@next/swc-linux-x64-gnu`, next-intl’s
`@swc/core`). If `package-lock.json` is generated on macOS, it may not include the Linux optional
deps, and CI can fail when running `npm ci --include=optional`.

Normal human and agent development runs in the Linux `org-sandbox` container, so dependency
installs and lockfile updates happen on Linux. Do not install or restore root workspace
`node_modules` on a macOS host.

## Normal development (Linux `org-sandbox`)

- Install workspace dependencies in container-owned Linux volumes with `make sandbox_deps`
  (`org-sandbox deps`), or run `npm install`/`npm ci` inside the worktree's existing
  `org-sandbox` container when changing dependencies.
- **After adding or updating dependencies** (`npm install <pkg>`, or editing `package.json` by
  hand) inside the Linux container, commit the updated `package-lock.json`. Because the install
  runs on Linux, it is already Linux-canonical.
- **When bumping version** – the [bump-version script](/scripts/publish/bump-version.sh)
  regenerates the lockfile under Linux automatically before committing.

## Release automation helper

`scripts/development/update-lockfile-linux.sh` is kept only for release/sync/bump automation
(`scripts/publish/bump-version.sh` and the publish sync scripts) that must refresh
`package-lock.json` outside `org-sandbox`. It copies the working tree to a temporary directory,
runs `npm install --include=optional` inside a Node 26 Linux x64 container, and copies back only
`package-lock.json`; host `node_modules` is not changed. It is not the normal developer
dependency-change path, and you should not run it manually for routine dependency updates.

## Troubleshooting

### Missing native binary inside `org-sandbox`

If a root workspace command fails inside the Linux container with a missing Linux native binary
such as `@rollup/rollup-linux-arm64-gnu` or `@next/swc-linux-x64-gnu`, the container
`node_modules` was installed for the wrong platform or is incomplete. Re-provision the
container-owned Linux dependencies and keep the host worktree free of root `node_modules`:

```bash
make sandbox_deps SANDBOX_DEPS_ARGS="--refresh"
# or: ../org-shared/sandbox/bin/org-sandbox deps --repo metaboost --worktree . --refresh
```

Do not run host `npm install`/`npm ci` to repair this.

## See also

- [org-shared sandbox](https://github.com/podverse/org-shared/tree/main/sandbox) – Linux
  `org-sandbox` container
- [Quick Start](/docs/QUICK-START.md) – Local setup
