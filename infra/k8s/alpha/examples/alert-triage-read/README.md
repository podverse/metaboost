# Alert triage read role

Copy [triage-read.yaml](triage-read.yaml) into the environment's GitOps manifests.
Argo CD applies that GitOps copy. This folder is not applied from this repository.

The Role grants get, list, and watch on workloads, logs, and events in
`metaboost-alpha`. It does not grant secrets, configmaps, pod exec, or any write
verb.

The RoleBinding subject is group `metaboost-alpha-triage`. The tailnet tag
`tag:metaboost-alpha-triage-air` impersonates that group. The tag is not a field
on the Role.

See [Agent alert triage](/docs/operations/observability/AGENT-ALERT-TRIAGE.md).
