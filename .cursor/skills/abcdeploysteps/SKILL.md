---
name: abcdeploysteps
description: When the operator says abcdeploysteps plus a repo and an environment (abcdeploysteps metaboost alpha), check deploy blockers and, if alpha is clear and there is something to ship, write a local step-by-step deploy checklist. Use only for that keyword, and only when the repo word is metaboost. Metaboost has no mobile app.
---

# abcdeploysteps

The operator is asking for a deploy checklist, not for the agent to deploy. Investigate, warn,
and write the steps. Do not run publish, push, Argo, or kubectl apply.

This repo has no mobile app. Do not add EAS, store, or TestFlight steps.

## The repo and the environment are required

`abcdeploysteps` is three words. The second word is the repo. The third word is the environment.

- `abcdeploysteps metaboost alpha`
- `abcdeploysteps metaboost beta`
- `abcdeploysteps metaboost production`

This skill applies only when the repo word is `metaboost`. `abcdeploysteps podverse …` belongs to
the Podverse repo's skill. Do not write a Metaboost checklist for it, and do not add Podverse or
Podverse Next steps here.

If the repo word or the environment word is missing, ask for both and stop. Do not infer the repo
from the open workspace. Do not assume alpha.

## What the names mean right now

Only **alpha** is in use. Beta and production are real words for later. They are not aliases for
alpha.

| Word         | Right now                                                             |
| ------------ | --------------------------------------------------------------------- |
| `alpha`      | The live preprod cluster. See hosts below.                            |
| `beta`       | No cluster and no GitOps overlay. Stop.                               |
| `production` | No production cluster. Stop. Do not promote `main` from this keyword. |

**Alpha.** GitOps namespace `metaboost-alpha` in the `metaboost.cc` checkout (sibling of this
repo). Argo CD applications under `argocd/metaboost-alpha/` track that repo's `main` branch and
use automated sync. Public hosts:

- `https://alpha.metaboost.cc` (web)
- `https://api.alpha.metaboost.cc` (API)
- `https://management.alpha.metaboost.cc` (management web)
- `https://management-api.alpha.metaboost.cc` (management API)

When the operator says this meaning has changed, update this skill before writing another
checklist.

There is no `make alpha_*` path that deploys this cluster. Do not invent one.

## Stop before writing a checklist

Write the temp file only when alpha is clear **and** `origin/develop` has shippable changes since
the tag pinned in `metaboost.cc`. Otherwise say why and stop.

### Hard stops

- Environment is `beta` or `production`. Say those environments are not stood up. Do not draft a
  `sync-staging-to-main.sh` run from this keyword.
- Nothing to ship. Docs-only, test-only, and `.cursor/`-only diffs do not ship.
- Dirty worktree (`git status --porcelain`). The staging sync refuses or prompts. List the paths
  and stop.
- `staging` is not a fast-forward ancestor of `develop`. Do not suggest a force push.
- The commits need a database wipe or a PVC delete. Say so and wait. Do not put those commands
  in the file unless the operator confirms that wipe in this conversation.
- `gh auth status` is not logged in.

Metaboost has no release scratchpad and no `release-notes/` gate. Do not invent an
**abcreleasenotes** step.

### Warn, and leave the step out until they agree

- `./scripts/publish/bump-version.sh`. **Publish (staging)** mints the next `X.Y.Z-staging.N`
  from the current base version. Do not bump just to deploy. The script pushes `develop`.
- `./scripts/publish/sync-staging-to-main.sh`. That publishes production GHCR tags. Alpha pins
  stay on `X.Y.Z-staging.N`.
- Pinning GitOps to a tag that does not exist yet, or to `develop` / `main`.
- Changing third-party image tags (Postgres) while bumping Metaboost images.
- Publishing `metaboost-signing` to npm. A signing change inside this monorepo ships in the alpha
  images. The public npm tag is a separate release. Include it only when the operator asks, and
  follow `docs/api/METABOOST-SIGNING-DISTRIBUTION.md`.

## What changed

Last deploy is the immutable tag pinned in `metaboost.cc` `apps/metaboost-alpha/` (`?ref=` on
`github.com/podverse/metaboost` bases). Compare:

```bash
git fetch origin
git log --oneline <pinned-tag>..origin/develop
```

A change under `infra/k8s/base/` counts even when application code did not change, because GitOps
`?ref=` is that tag.

### Env since the last pin

Run this before the checklist file exists. A checklist with no `Env:` line is incomplete. Do not
guess `none`.

Diff `<pinned-tag>..origin/develop` for:

- `apps/*/.env.example` and `apps/*/sidecar/.env.example`
- `infra/k8s/base/**/source/*.env`
- `apps/api` and `apps/management-api` `src/lib/startup/validation.ts`
- `apps/web/scripts/validate-env.ts` and `apps/management-web/scripts/validate-env.ts`

A key is in play when that diff adds it, removes it, or changes a `KEY=` value, or when it adds or
drops `validateRequired('KEY'` or another validator called with required true. Ignore comment-only
edits. Ignore `READINESS_API_EXPECTED_RELEASE`; the pin step already sets it.

Alpha pods receive the base env from the pinned tag, then `configMapGenerator` `behavior: merge`
from `metaboost.cc` `apps/metaboost-alpha/**/source/*.env`. The overlay wins on the same key.
Match a base file to the overlay file with the same basename (`api.env` to
`apps/metaboost-alpha/api/source/api.env`, and the same for web, management-api, and
management-web, including sidecars).

A required key is one that `origin/develop` rejects at startup when unset. It is **missing** when
it is absent from the base env at `origin/develop`, absent from the alpha overlay, and absent from
secret key names, or when the overlay sets it to an empty value. Secret key names come from
comments in the alpha env files and from `scripts/secret-generators/` in `metaboost.cc`. A SOPS
file that lists the key next to `ENC[` counts as present. Do not decrypt, and do not copy a value
or an `ENC[` blob into the checklist or the reply.

An overlay key is **stale** when the overlay sets it and the base `source/*.env` value changed in
the range (or `.env.example`, when the base file has no line). The new base value will not apply.
Do not print either value. Do not replace the overlay with the base file. Alpha hosts and flags
differ from base on purpose; the operator confirms the alpha value before the pin commit.

A new key that is already in the base env and not overridden ships with the pin. Leave it off the
`Env:` line. A new optional key that is in neither the base env nor the overlay is a confirm line
under `Env:`, not a commit requirement, unless startup requires it.

`Env:` is `none` when nothing is missing or stale. Otherwise one clause per key, with the overlay
path or the secret name. When the GitOps checkout cannot be read, write `unconfirmed` plus which
keys the diff added. Do not write `none` for that case.

The pin commit includes every missing or stale edit whose value the operator has already chosen.
Skip secret generators unless startup needs a new secret. Never commit decrypted secrets.

## Where the checklist file goes

`/tmp/abcdeploysteps/metaboost-alpha-<YYYYMMDD-HHMM>.md`

Create the directory if needed. Not in the git repo. No secrets. The chat reply is the same
checklist, with the blockers (or "clear") first.

## How to write the file

Short headings, ordered steps, copy-paste commands. Almost no explanation. Fill in the real pin,
version, and commit range. Until **Publish (staging)** finishes, the new tag is
`<X.Y.Z-staging.N from the Publish (staging) log>`.

The file starts with `Clear to deploy.`, the commit range, and the `Env:` line from **Env since
the last pin**.

Operator commands are fish-safe (**fish-operator-commands**): fence labeled `bash`, no heredoc,
no `VAR=value command`, no `[[ ]]`.

Name the cwd in bold before each fence. **Root** means this repo's root. GitOps commands are a
terminal whose cwd is the `metaboost.cc` repo root.

### Step numbers

Label every operator step `<number><letter>`: `1a`, `1b`, `2a`, `3a`, `3b`, `3c`.

The number is one terminal. Letters in that number run there, in order. Do not paste `1b` into a
different terminal, and do not paste it until `1a` in that terminal has finished.

A different number is a different terminal. It can run beside the others when the start condition
on its first letter says so. Put that start condition on the first letter (`2a` starts with `1a`
when its lane allows it). GitOps starts when Publish (staging) has created the tag.

When a step has a command and a prompt/answer table, the command fence comes first and the table
follows it.

When a later step must wait for auto-sync, a workflow, or any other background finish, the step
in front of it is a command that blocks until that condition is true and exits 0. The operator
runs the next command only after that one returns. Do not write "after it is healthy" without
that command. A timeout means stop.

For this cluster, run that wait from the `metaboost.cc` repo root so `git rev-parse HEAD` is the
pin commit. The first wait returns when each named Argo app is synced to that commit. The next
wait returns when those apps are Healthy.

The recipes below use `1.` `2.` `3.` as content order. Those are not the labels in the file or the
reply. Translate them into `1a`, `1b`, `2a`, and so on when writing the checklist.

Publish has no Make target. Use `scripts/publish/` from the repo root.

### Lanes that may run at the same time

| Lane              | Starts when                                    | Terminal                   |
| ----------------- | ---------------------------------------------- | -------------------------- |
| Publish (staging) | `develop` is clean and pushed                  | **Root**                   |
| GitOps pin        | Publish (staging) succeeded and the tag exists | `metaboost.cc` repo root   |

Do not start GitOps before the tag exists. The sync script publishes from a temporary worktree.
It does not switch branches in this checkout and it does not change `node_modules`.

### Server steps

1. **Root.** If `develop` is ahead of origin, the operator pushes it. Do not push it yourself.

```bash
git status
git push origin develop
```

2. **Root.** Fast-forward `staging` from `origin/develop` and push. Docker `npm ci` runs in a
   temporary worktree. This checkout and its `node_modules` stay as they are. Publish (staging)
   creates the git tag when that workflow finishes.

```bash
./scripts/publish/sync-develop-to-staging.sh
```

3. Read `X.Y.Z-staging.N` from the workflow log. The sync script says to do that when it exits.

### GitOps steps

In one commit on `metaboost.cc`, set all of these to that tag:

- Every `https://github.com/podverse/metaboost//infra/k8s/base/...?ref=` under
  `apps/metaboost-alpha/*/kustomization.yaml`
- Every `newTag` whose image name is `ghcr.io/podverse/metaboost/` (including web and
  management-web sidecars)
- `READINESS_API_EXPECTED_RELEASE` in
  `apps/metaboost-alpha/web/source/web-sidecar.env` and
  `apps/metaboost-alpha/management-web/source/management-web-sidecar.env`

Leave Postgres tags as they are. The `Env:` line is the list of overlay edits for this release.
Include each one whose value the operator has already chosen in this same commit, before the
contract checks. A missing or stale key with no chosen value stops the commit. Do not invent a
value and do not copy an example file over the overlay.

Components are `common`, `db`, `keyvaldb`, `ops`, `api`, `management-api`, `web`,
`management-web`. There are no workers, cron, or mq apps.

**metaboost.cc repo root:**

```bash
bash ./scripts/check_metaboost_alpha_version_contract.sh
bash ./scripts/secret-generators/check_db_secret_contract.sh alpha
```

Operator commit and push of `main` (Argo auto-sync tracks `main`):

```bash
git add apps/metaboost-alpha
git commit -m 'Pin metaboost-alpha to X.Y.Z-staging.N.'
git push
```

Sync waves: `common` (-3), `db` / `keyvaldb` (-2), `ops` (-1), `api` / `management-api` (0),
`web` / `management-web` (1). Do not add manual `argocd app sync` unless an application is stuck.
If one is stuck, sync in that order (`metaboost-alpha-common`, then `metaboost-alpha-db`, and so
on).

Before any `kubectl`, the operator confirms the context:

```bash
kubectl config current-context
kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}'
```

Before smoke, from the `metaboost.cc` repo root after the pin is pushed. The first command returns
when the public apps are synced to that commit. The second returns when they are Healthy. Run the
curls only after both return.

```bash
kubectl wait -n argocd application/metaboost-alpha-api application/metaboost-alpha-management-api application/metaboost-alpha-web application/metaboost-alpha-management-web --for=jsonpath='{.status.sync.revision}'="$(git rev-parse HEAD)" --timeout=20m
```

```bash
kubectl wait -n argocd application/metaboost-alpha-api application/metaboost-alpha-management-api application/metaboost-alpha-web application/metaboost-alpha-management-web --for=jsonpath='{.status.health.status}'=Healthy --timeout=20m
```

Smoke:

```bash
curl -fsS -o /dev/null -w '%{http_code}\n' https://alpha.metaboost.cc/
curl -fsS -o /dev/null -w '%{http_code}\n' https://api.alpha.metaboost.cc/
curl -fsS -o /dev/null -w '%{http_code}\n' https://management.alpha.metaboost.cc/
curl -fsS -o /dev/null -w '%{http_code}\n' https://management-api.alpha.metaboost.cc/
```

Canonical pin rules:
[METABOOST-PUBLISH-GITOPS-BUMP-CHECKLIST.md](/docs/development/release/METABOOST-PUBLISH-GITOPS-BUMP-CHECKLIST.md)
and the `metaboost.cc` doc `docs/k8s/metaboost-alpha/README.md`.

## Reply shape

1. Clear, or the blockers. Blockers end the reply.
2. Commits since the pinned tag, a few subjects.
3. The `Env:` line. A checklist that omits it is not done.
4. The lanes that run together.
5. The steps (same text as the file).
6. The temp file path.

Do not run the steps. If the operator later says to run one, still refuse push, secret
generation, and anything that deletes cluster data. Repeat the warning before any step in the
inadvisable list.
