---
name: native-deps-platform-mismatch
description: Use when a native binary is missing inside the Linux org-sandbox container.
version: 3.0.0
---

# Native deps platform mismatch

Metaboost CI runs on Linux, and normal human and agent development runs in the Linux
`org-sandbox` container. Workspace dependencies are installed inside that container and owned
by container volumes, so `package-lock.json` stays Linux-canonical (see
[LOCKFILE-LINUX.md](/docs/development/tooling/LOCKFILE-LINUX.md)). A missing native binary means
the container `node_modules` was installed for the wrong platform or the install is incomplete,
not that the lockfile is wrong.

## When to use

Errors like:

- `Cannot find module @rollup/rollup-darwin-arm64` (the command is running on the macOS host)
- `Cannot find module @next/swc-darwin-arm64`
- `Cannot find module @parcel/watcher-darwin-arm64`
- `Cannot find module sharp` (when the prebuilt platform binary is missing)
- The Linux equivalent inside the container after a host-platform install

## Do

- Surface the error to the user with the missing package name and the platform where the command
  ran.
- If the command ran on the macOS host, stop and run it inside the worktree's Linux `org-sandbox`
  container instead (`make sandbox_deps`, then `make sandbox_dev_up` or
  `make sandbox_exec CMD="..."`). Do not install or restore host `node_modules`.
- If the command ran inside the container, re-provision the container-owned Linux `node_modules`:

```bash
make sandbox_deps SANDBOX_DEPS_ARGS="--refresh"
# or: ../org-shared/sandbox/bin/org-sandbox deps --repo metaboost --worktree . --refresh
```

Then rerun the command inside the container. Do not delete or restore a host root
`node_modules` tree.

## Do not

- Do not run `npm install`, `npm ci`, `npm rebuild`, `npm install --no-save`, or
  `npm install --no-save --no-package-lock` on the macOS host. These mutate host
  `node_modules` and can leave a macOS tree in a Linux worktree or rewrite the lockfile on the
  wrong platform.
- Do not mutate dependencies autonomously while debugging a missing-binary error beyond the
  documented container re-provision command; report dependency/lockfile fixes separately.
- Do not modify [package-lock.json](/package-lock.json), [package.json](/package.json), or
  [scripts/development/update-lockfile-linux.sh](/scripts/development/update-lockfile-linux.sh)
  unless the user explicitly asks for that work.
- Do not blame the lockfile. The lockfile entries are correct; the mismatched `node_modules`
  installation is the broken artifact.

## Why a rule, not a "ban npm ci"

`npm ci` itself is fine inside the Linux `org-sandbox` container (`make sandbox_deps` runs it
there), and the CI Dockerfiles under `infra/docker/local/**` use it intentionally. The agent
failure mode this skill prevents is running host installs or mutating commands speculatively
while debugging a missing-binary error, which can corrupt a worktree or hide the platform
mismatch from the user.
