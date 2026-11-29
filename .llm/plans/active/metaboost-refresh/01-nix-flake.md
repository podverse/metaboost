# 01 — Nix flake refresh

**Branch:** `chore/refresh-nix-flake`

## Goal

Bring `flake.nix` / `flake.lock` forward so a new shell can build and run this repo.
Podverse's shell is the reference for tools this repo's scripts already assume. Do not
copy Podverse's shell wholesale.

## Constraints

- No product behavior change.
- No `package.json` edits. Plan 08 owns engines.
- No sops, helm, kompose, or mobile tooling added only because Podverse lists them.

## Authority

- Podverse `flake.nix` devShell inputs, as a list to compare.
- This repo's `flake.nix`.
- CI and `makefiles/` for tools they invoke (`kustomize`, Postgres client, `node`).

## Starting points

- This flake pins nixpkgs at `2fc6539b481e1d2569f25f8799236694180c0993`
  (lastModified 1771848320). Podverse's pin is much newer and uses `postgresql_18`.
- This shell is `nodejs_24`, `git`, `kubectl`, `age`, and unqualified `postgresql`.
- CI installs kustomize from a GitHub tarball because the shell does not provide it.
- MetaBoost Docker layout stays under `infra/docker/local/`. Do not add Docker to the
  shell unless a script in this repo fails without the Nix-provided `docker` binary.
  The operator's host Docker is the normal source.

## Steps

1. Read both flakes and this repo's CI install steps for kustomize and Postgres.
2. Update the nixpkgs input the same way this repo usually does (`nix flake update` of
   the inputs that are stale, or a targeted bump if a full update is unbounded). Prefer
   a current `nixos-unstable` pin that still resolves `nodejs_24`.
3. Depend on `postgresql_18`, matching the `postgres:18.3` images CI and Podverse use.
4. Add `kustomize` if the infra contract script needs it and the package exists.
5. Keep `age` and `kubectl`.
6. Record the resulting `node --version` in the PR body. Plan 08 sets `engines.node` to
   Podverse's floor only when that floor is at least this shell's Node.

## Files

- `flake.nix`
- `flake.lock`

## Out of scope

- `package.json`, workflows, Dockerfiles, shell hooks.
- Re-running `direnv allow` instructions beyond the verification line. The operator
  reloads the shell.

## Verification

Operator, in this worktree, after direnv reloads:

```bash
node --version
psql --version
kustomize version
```
