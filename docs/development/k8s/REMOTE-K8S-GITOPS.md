# Remote Kubernetes (GitOps)

Alpha deploy/ship is operator-only on the host via
`org-shared/scripts/alpha-deploy/run-alpha-deploy.sh`; see
[ALPHA-DEPLOY.md](/org-shared/docs/ALPHA-DEPLOY.md). Agents never run it and hand off.

Use this guide to deploy Metaboost to a remote Kubernetes cluster with Argo CD and a **separate
GitOps repository**.

**Working directory:** This runbook assumes you have a local checkout of your GitOps repository that
contains `apps/`, `argocd/`, `secrets/`, and `scripts/`. Cluster-facing and secret-generation steps
run from that GitOps repository, not from this Metaboost source repository.

This repository is the source for reusable base manifests under `infra/k8s/base/` and reference
secret-generator scripts under
[`infra/k8s/scripts/secret-generators/`](/infra/k8s/scripts/secret-generators/INFRA-K8S-SCRIPTS-SECRET-GENERATORS.md).

## Scope and model

- Metaboost repository:
  - Owns application code, Docker build inputs, and shared Kustomize bases (`infra/k8s/base/*`).
  - Owns reference docs and generator source scripts.
- GitOps repository:
  - Owns environment overlays (`apps/metaboost-<env>/`).
  - Owns Argo CD `AppProject` and `Application` CRs.
  - Owns ingress hosts, TLS issuer wiring, ConfigMap/Secret values, and encrypted SOPS manifests.

### Ownership boundary (portable Argo model)

- Keep **live** Argo CD `Application` manifests in the GitOps repository for each environment.
- Keep **portable source artifacts** in Metaboost:
  - Argo application-set examples (copy/paste starter files)
  - Sync-wave ordering contract and rationale
  - Reusable validation scripts that GitOps CI can call
- Do **not** move environment-specific Argo app definitions from GitOps repos into this monorepo.

The recommended operating model is:

- Keep all environment-specific values and secrets in your GitOps repository.
- Pin remote bases by immutable tag/sha.
- Sync applications in dependency order.

### GitOps directory symmetry (Podverse-aligned)

Hub repositories such as **`k.podcastdj.com`** often use **`apps/<product>-alpha/<component>/`** for
environment overlays (each with a **`kustomization.yaml`** that pins **`github.com/podverse/<repo>//infra/k8s/base/<component>?ref=...`**), plus **`argocd/<product>-alpha/*.yaml`** child Applications.

Mirror that layout for Metaboost when using a separate GitOps repo (for example **`metaboost.cc`**):

- **`apps/metaboost-alpha/db/`**, **`apps/metaboost-alpha/web/`**, etc., parallel to **`apps/podverse-alpha/*`**.
- **`argocd/metaboost-alpha/`** Application manifests named like **`metaboost-alpha-db.yaml`**, **`metaboost-alpha-web.yaml`**, consistent with Podverse naming.

The Metaboost **application** repo also ships **`infra/k8s/alpha/apps/`** (App of Apps) pointing at **`infra/k8s/alpha/<component>`** on the same repository; remote-first GitOps checkouts are optional but keep filenames and component segmentation consistent when present.

## Defaults

- **Image tags (alpha example):** set app images to `newTag: "X.Y.Z-staging.N"`.
- **Remote base refs (alpha example):** set Metaboost remote bases to `?ref=X.Y.Z-staging.N`.
- **Bump together:** every publish bump should update both `?ref=` and `images[].newTag`.
- **No branch refs:** do not commit moving refs like `?ref=main` or `?ref=develop`.

## Health readiness semantics (Podverse comparison)

- **Main API:** Readiness checks database and Valkey (same idea as Podverse main API checking DB + KeyVal).
- **Management API:** Readiness checks management DB, app DB, **and Valkey** unless `skipValkeyReachabilityCheck` is enabled in [`apps/management-api/src/lib/health/registerHealthRoutes.ts`](/apps/management-api/src/lib/health/registerHealthRoutes.ts). **Podverse** management-api readiness checks **both databases only**—no KeyVal probe—and base manifests omit a KeyVal wait on that workload. Metaboost base manifests include `wait-valkey` before management migrations so kube readiness matches app semantics.
- **Probe timings:** Base `Deployment` `readinessProbe` / `livenessProbe` delays for `api` and `management-api` match Podverse base timings (`infra/k8s/base`) for similar rollout curves.

## Encrypted secrets (GitOps repository)

Workload and registry pull secrets should live **only** in your GitOps repository (commonly under
`secrets/`).

Required secret names expected by current Metaboost base manifests:

- `metaboost-db-secrets`
- `metaboost-api-secrets`
- `metaboost-management-api-secrets`
- `metaboost-keyvaldb-secrets`
- `github-registry-secret`
- optional: `metaboost-mailer-opaque`

Reference generator scripts live in this repository under
[`infra/k8s/scripts/secret-generators/`](/infra/k8s/scripts/secret-generators/INFRA-K8S-SCRIPTS-SECRET-GENERATORS.md).
Many operators keep synced copies under `metaboost.cc/scripts/secret-generators/` (or equivalent)
and run them there so outputs land directly in that repo’s `./secrets/` tree.

If your ingress uses cert-manager DNS01 with Cloudflare, use
[`scripts/infra/sops/create_cloudflare_api_token_secret.sh`](/scripts/infra/sops/create_cloudflare_api_token_secret.sh)
to generate `secrets/cloudflare-api-token-secret.enc.yaml` in your GitOps repository.

If Argo CD must clone a **private GitHub** GitOps repository, generate a repository `Secret` with
[`infra/k8s/scripts/secret-generators/create_argocd_github_repo_secret.sh`](/infra/k8s/scripts/secret-generators/create_argocd_github_repo_secret.sh) from your GitOps repo root (the same script may be vendored in the Podverse monorepo or operator GitOps checkouts for discoverability). Use the script’s default **`<slug>-repo-creds`** and **`./secrets/<slug>-argoc-repo.enc.yaml`** naming so Metaboost and other private GitOps URLs align; namespace **`argocd`** only.

## End-to-end command checklist

Set once for your target environment:

```fish
set -gx GITOPS_REPO_DIR "<absolute-path-to-your-gitops-repository>"
set -gx KUBE_CONTEXT "<kubectl-context-name>"
set -gx EXPECTED_SERVER_FRAGMENT "<unique-substring-of-api-server-url>"
set -gx NAMESPACE "metaboost-alpha"
set -gx ENV "alpha"
```

Prerequisites: `kubectl`, `sops`, and access to the GitOps repo’s `.sops.yaml` keys.

### 1. Hard safety gate (context + API server)

```fish
set current (kubectl config current-context)
test "$current" = "$KUBE_CONTEXT"; or begin
  echo "wrong kubectl context"
  exit 1
end
set server (kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}')
string match -q "*$EXPECTED_SERVER_FRAGMENT*" "$server"; or begin
  echo "API server mismatch: $server"
  exit 1
end
echo "gate ok: $server"
```

### 2. Ensure namespace exists

```fish
cd "$GITOPS_REPO_DIR"
kubectl create namespace "$NAMESPACE" --dry-run=client -o yaml | kubectl apply -f -
```

### 3. Generate encrypted secrets (GitOps repo)

Use your GitOps repository’s script copies (for example under `./scripts/secret-generators/`):

```fish
cd "$GITOPS_REPO_DIR"
bash ./scripts/secret-generators/create_github_registry_secret.sh "$ENV"
bash ./scripts/secret-generators/create_all_secrets_auto_gen.sh "$ENV"
bash ./scripts/secret-generators/check_db_secret_contract.sh "$ENV"
```

If your GitOps repo includes a Metaboost version-contract script (for example
`scripts/check_metaboost_alpha_version_contract.sh` in `metaboost.cc`), run it before sync.

### 4. Server dry-run secret apply, then apply for real

```fish
cd "$GITOPS_REPO_DIR"
test -f .sops.yaml; or begin
  echo "need .sops.yaml at gitops root"
  exit 1
end

for f in ./secrets/metaboost-"$ENV"-*.enc.yaml
  test -e "$f"; or continue
  sops -d "$f" | kubectl apply --dry-run=server -f -
end

if test -f ./secrets/github-registry-secret.enc.yaml
  sops -d ./secrets/github-registry-secret.enc.yaml | kubectl apply --dry-run=server -f -
end

for f in ./secrets/metaboost-"$ENV"-*.enc.yaml
  test -e "$f"; or continue
  sops -d "$f" | kubectl apply -f -
end

if test -f ./secrets/github-registry-secret.enc.yaml
  sops -d ./secrets/github-registry-secret.enc.yaml | kubectl apply -f -
end
```

### 5. Update GitOps overlay env and patches

Maintain these in your GitOps repository:

- `apps/metaboost-<env>/<component>/source/*.env`
- deployment/service/ingress patches
- hostname/CORS/cookie/public URL values
- TLS issuer annotations and cert-manager integration details

### 6. Local kustomize compile for every overlay

```fish
cd "$GITOPS_REPO_DIR"
for c in common db keyvaldb ops api management-api web management-web
  kubectl kustomize "apps/metaboost-$ENV/$c" --load-restrictor LoadRestrictionsNone >/dev/null
  echo "ok apps/metaboost-$ENV/$c"
end
```

### 7. Apply Argo `AppProject` and `Application` manifests

```fish
cd "$GITOPS_REPO_DIR"
kubectl apply --dry-run=server -f argocd/apps/project-metaboost.yaml
kubectl apply --dry-run=server -f "argocd/metaboost-$ENV/"
kubectl apply -f argocd/apps/project-metaboost.yaml
kubectl apply -f "argocd/metaboost-$ENV/"
```

### 8. Sync applications in dependency order and verify

Recommended sync order:

1. `metaboost-<env>-common`
2. `metaboost-<env>-db`
3. `metaboost-<env>-keyvaldb`
4. `metaboost-<env>-ops`
5. `metaboost-<env>-api`
6. `metaboost-<env>-management-api`
7. `metaboost-<env>-web`
8. `metaboost-<env>-management-web`

Canonical wave contract reference: [ARGOCD-SYNC-WAVE-CONTRACT.md](ARGOCD-SYNC-WAVE-CONTRACT.md).

Then verify:

```fish
kubectl -n "$NAMESPACE" get pods
kubectl -n "$NAMESPACE" get svc,ingress
kubectl -n argocd get applications
```

### 9. Post-sync DB bootstrap verification (required)

After **db** sync on a **new empty volume**, or after the **ops schema-reset** job sequence (see §10),
verify extension, grants, and `linear_migration_history` with the suspended ops CronJob:

```fish
kubectl -n $NAMESPACE create job --from=cronjob/metaboost-db-verify-bootstrap-contract metaboost-db-verify-bootstrap-contract-manual
kubectl -n $NAMESPACE logs -f job/metaboost-db-verify-bootstrap-contract-manual
```

Expected result includes: `Bootstrap contract verification passed for app and management databases.`

If it fails, do **not** proceed to app rollouts until the DB bootstrap contract is green.

### 10. Ops-only schema reset (checksum mismatch / edited historical SQL)

When migrate jobs fail with **checksum mismatch for already-applied migration** (common after a
release edits `0001_*` or other files that an environment already applied), reset via **ops CronJobs**
only — no PVC delete required. **Destructive:** drops `public` schema on app and management DBs.

**Prerequisite:** `metaboost-<env>-ops` synced so `metaboost-db-drop-everything` exists (Metaboost
`base/ops` at your pinned `?ref=`).

Run jobs **in order** (Argo CD UI: create Job from each suspended CronJob, or from Metaboost repo root):

1. `metaboost-db-drop-everything`
2. `metaboost-db-rebootstrap-roles`
3. `metaboost-db-migrate-app`
4. `metaboost-db-migrate-management`
5. `metaboost-db-verify-bootstrap-contract` (§9)
6. `metaboost-management-superuser-create`

One-shot from Metaboost monorepo (waits for each step):

```bash
export K8S_NAMESPACE=metaboost-alpha
npm run db:ops:schema-reset:k8s
```

Then rollout-restart API deployments and re-sync web tiers. Full detail:
[DB-MIGRATIONS.md](/docs/development/DB-MIGRATIONS.md).

**PVC wipe alternative:** delete Postgres PVC and rely on first-start init baselines — see
[REMOTE-K8S-POSTGRES-REINIT.md](/docs/development/k8s/REMOTE-K8S-POSTGRES-REINIT.md) §3. You do **not**
need drop/rebootstrap when that init path completes successfully.

## GitOps overlay contract

- Every deployed overlay uses immutable refs for remote Metaboost bases.
- Every Metaboost workload image tag in overlays matches the pinned release ref.
- ConfigMap env fragments stay in overlay `source/*.env` files; secrets stay in encrypted manifests.
- Keep app-specific hostnames and URL/cookie/CORS values in GitOps overlay files, not in this repo.

## Argo CD source contract

- `AppProject` must allow both your GitOps repo and `https://github.com/podverse/metaboost.git` in
  `sourceRepos` so remote Kustomize URLs resolve.
- `Application.spec.source.path` should reference overlay paths under
  `apps/metaboost-<env>/<component>`.
- Use one tracked branch in GitOps (commonly `main`) and separate environment paths
  (`metaboost-alpha`, `metaboost-beta`, `metaboost-prod`) instead of branch-per-env.

## Shared-cluster operator alerts (ntfy)

If the cluster uses Podverse
[optional-alerting](https://github.com/podverse/podverse/blob/develop/infra/k8s/alpha/examples/optional-alerting/README.md)
(Alertmanager + Argo CD notifications to hosted ntfy), each Metaboost Argo CD `Application` needs
label `podverse.fm/notify-env=metaboost-alpha` (or the matching env name) in **this GitOps repo**.
In-cluster-only labels do not survive Application recreate. That path is **operator** phone/Mac
alerts; it is not product Web Push / FCM and needs no Metaboost app code change.

## Verification checklist

- Argo applications are **Synced** and **Healthy**.
- Namespace pods are running and stable (no restart loops).
- DB and Valkey are reachable by API and management-api workloads.
- Public web/API and management hostnames route correctly via ingress.
- API health checks return expected status at your deployed paths.

## Related docs

- [ARGOCD-GITOPS-METABOOST.md](ARGOCD-GITOPS-METABOOST.md)
- [GITOPS-CUTOVER-STAGING-CHECKLIST.md](GITOPS-CUTOVER-STAGING-CHECKLIST.md)
- [K8S-ENV-RENDER.md](K8S-ENV-RENDER.md)
- [infra/k8s/INFRA-K8S.md](/infra/k8s/INFRA-K8S.md)
- [AGENT-ALERT-TRIAGE.md](/docs/operations/observability/AGENT-ALERT-TRIAGE.md)

Environment-specific alpha details (example GitOps layout, hostnames, and scripts) are documented in
`metaboost.cc/docs/k8s/metaboost-alpha/README.md`.

## Documentation guardrails (must pass)

When updating this runbook:

- Keep the command checklist executable from a GitOps repository root.
- Keep required secret names aligned with current `infra/k8s/base/*` manifests.
- Keep the sync order aligned with actual component dependencies.
- Keep links synchronized with:
  - `docs/development/k8s/ARGOCD-GITOPS-METABOOST.md`
  - `docs/development/k8s/GITOPS-CUTOVER-STAGING-CHECKLIST.md`
  - environment-specific GitOps docs (for example `metaboost.cc/docs/k8s/metaboost-alpha/README.md`)
