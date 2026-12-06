# Renovate

Renovate opens pull requests against `develop`. It never merges them. A person reviews and merges
each one. The configuration is [`renovate.json`](/renovate.json). It extends the shared preset
[`podverse/renovate-config`](https://github.com/podverse/renovate-config), which holds the rules
every Podverse and MetaBoost repository follows. This repository's file adds only what is specific
to it.

Renovate is the Mend Renovate GitHub app. There is no server to run.

## Schedule

Renovate runs before 8am on Monday, America/Chicago. A security fix opens at any time. At most 5
pull requests are open at once and 2 open per hour.

## What it updates

- npm: the root `package.json` and the npm workspaces.
- Docker: the `FROM` lines under `infra/docker/local/` and the images in `infra/k8s`.
- Kustomize and Kubernetes manifests under `infra/k8s`.
- GitHub Actions in `.github/workflows`.
- `.nvmrc`, which carries the Node major.

Podverse images (`ghcr.io/podverse/**`) are left to the publish and deploy flow.

## Stable releases only

- Prereleases are not proposed.
- A release waits three days before Renovate proposes it.
- Every major update waits for approval on the Dependency Dashboard. A pull request opens after
  someone checks its box.

### Node.js

The minimum is Node.js 26 LTS. Node and `@types/node` move to even majors only (24, 26, 28, and so
on). Odd majors (25, 27, 29) are Current releases that never become LTS, so Renovate does not
propose them. See the [Node.js release schedule](https://github.com/nodejs/release#release-schedule).

Node moves in one pull request across `.nvmrc`, the Dockerfiles, CI, and the k8s jobs. Keep
`node-version` in a workflow file on an even LTS major.

## Pull requests

Minor and patch npm updates share one pull request, and so do minor and patch GitHub Actions
updates. Container images each get their own pull request. The shared preset adds `major` on
major updates, next to `dependencies`, and `security` on security fixes. The PR labeler adds `ci`
when a pull request changes `.github/`, and `infra` for `infra/`.

CI runs when a maintainer comments `/test` on a pull request. Comment `/test` on a Renovate pull
request before you merge it.

## Finishing upgrades with abcrenovate

After Renovate opens pull requests, finish them with:

```bash
./scripts/abcrenovate/run.sh
```

That command never checks Dependency Dashboard boxes. It checks every open Renovate pull request
and skips the green ones: the newest `<!-- abcrenovate head=<sha> -->` comment names the current
head, there is no merge conflict, and no check failed. When more than one Renovate pull request
is open, a read-only ordering pass decides which non-green ones must wait for another open pull
request (for example TypeScript that needs Node 26) or for a dashboard approval. Only the ready
ones get an agent in a sibling worktree. The agent fixes them, runs lint, type-check, build, and
the unit tier, pushes the `renovate/*` branch when needed, and leaves a ready-to-merge comment.
Waiting pull requests get no comment.

Typical loop: run the script, merge the ready pull requests, run the script again for the next
batch. Repeat until nothing is left. Run it again after a check fails or `develop` moves.
`--dry-run` prints the selection and whether an ordering pass would run. It does not merge and
does not comment `/test`. See **abcrenovate**.

## Working with the pull requests

The Dependency Dashboard is a GitHub issue titled Dependency Dashboard. It lists open and pending
updates. Check a box there to open a pull request early or to approve a major update.

Close a pull request you do not want:

```bash
gh pr close <number> --comment "Closing: reason"
```

Renovate does not reopen a closed pull request for the same version. Add a `packageRules` entry
with `"enabled": false` in `renovate.json` when a dependency should stay closed for good.

After you change `renovate.json`, merge that change to `develop`. Open pull requests follow the
edited file on the next run. Check the file with:

```bash
npx --yes --package renovate -- renovate-config-validator --strict
```

## First-time setup

The Dependency Dashboard needs Issues turned on for the repository. Sync labels from a sibling
org-shared checkout so Renovate and the PR labeler can apply them:

```bash
../org-shared/labels/sync-labels.sh --repo podverse/metaboost
../org-shared/labels/sync-labels.sh --apply --repo podverse/metaboost
```

See [GITHUB-SETUP.md](GITHUB-SETUP.md) for one-time repo setup.

## Related documentation

- [GITHUB-LABELS.md](GITHUB-LABELS.md) – Label reference
- [GITHUB-SETUP.md](GITHUB-SETUP.md) – One-time repo configuration
- [Renovate docs](https://docs.renovatebot.com/)
