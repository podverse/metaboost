# Linux-canonical package lockfile

CI runs on **Linux** (GitHub Actions `ubuntu-latest`). Several dependencies use **optional**,
platform-specific native bindings (e.g. `@parcel/watcher`, `@next/swc-linux-x64-gnu`, next-intl’s
`@swc/core`). If `package-lock.json` is generated on macOS, it may not include the Linux optional
deps, and CI can fail when running `npm ci --include=optional`.

Normal human and agent development runs in the Linux `org-sandbox` container, so dependency
installs and lockfile updates happen on Linux. Run `npm install` inside that container; do not run
it on a macOS host or restore host `node_modules`.

## When to do it

- **After adding or updating dependencies** in the Linux `org-sandbox` container (for example
  `npm install <pkg>`, or editing `package.json` by hand), commit the updated `package-lock.json`.
  Because the install runs on Linux, it is already Linux-canonical.
- **When bumping version** – The [bump-version script](/scripts/publish/bump-version.sh) still
  regenerates the lockfile under Linux automatically before committing by calling
  `scripts/development/update-lockfile-linux.sh`. You do not run that script yourself for normal
  dependency changes or version bumps.

## Release automation and compatibility helper

`./scripts/development/update-lockfile-linux.sh` is retained for release automation and as a
compatibility helper when npm has to run outside the container:

```bash
./scripts/development/update-lockfile-linux.sh
```

It copies the working tree to a temporary directory, runs `npm install --include=optional` inside
a Node 26 Linux x64 container, and copies back only `package-lock.json`. It forces Linux x64 to
match GitHub Actions runners. Host `node_modules` is not changed, and it does not need a host
reinstall. Release automation keeps calling it (`scripts/publish/bump-version.sh`) or running
npm under Linux in a temporary worktree (`scripts/publish/sync-develop-to-staging.sh`) so CI
keeps a Linux-canonical lockfile.

On Apple Silicon, emulated `linux/amd64` can fail during optional native postinstalls. Enable
Rosetta for x86/amd64 in Docker Desktop, or run:

```bash
LOCKFILE_DOCKER_PLATFORM=linux/arm64 ./scripts/development/update-lockfile-linux.sh
```

## See also

- [org-shared sandbox](https://github.com/podverse/org-shared/tree/main/sandbox) – Linux
  `org-sandbox` container
- [Quick Start](/docs/QUICK-START.md) – Local setup
