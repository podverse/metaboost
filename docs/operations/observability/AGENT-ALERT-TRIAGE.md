# Alert triage

MetaBoost alpha uses the triage job in
[podverse/bots](https://github.com/podverse/bots/blob/main/docs/triage.md). That
repository describes the job. This file is this deployment's site. A clone of the
bots repository fills its own site file and does not use these hosts.

The operator copies this table into the site file on the computer that runs the
bot. The alert topic URL is not in the table. It stays in that agent's environment.

Security notices for this app, and setup problems broader than this job, go to the
General room in the MetaBoost bots space. An error while this job is handling an alert
stays in the Triage room. Those notices are not copied into another app's space.

| Field | Value |
| --- | --- |
| product | metaboost |
| env | alpha |
| issue_repo | podverse/metaboost |
| namespace | metaboost-alpha |
| web_origin | https://alpha.metaboost.cc |
| api_origin | https://api.alpha.metaboost.cc |
| management_origin | https://management.alpha.metaboost.cc |
| management_api_origin | https://management-api.alpha.metaboost.cc |

Public GitHub issues are alpha only, in `podverse/metaboost`. The labels
`triage-bot` and `env:alpha` are already on this repository. Beta and production
never get a GitHub issue. A finding there stays in `private-findings.md` on the
operator's computer.

The token is issues read and write on `podverse/metaboost` and nothing else.
Create that token when issue filing starts. The title digest does not need it.

There is no second writer for this product yet. The Hermes digest is the first
reader of the alpha topic. It posts alert titles. It does not file issues.

The read-only Role example is
`infra/k8s/alpha/examples/alert-triage-read/`. It grants get, list, and watch
in namespace `metaboost-alpha` to group `metaboost-alpha-triage`. It does not
grant secrets, configmaps, pod exec, or any write verb. The tailnet tag
`tag:metaboost-alpha-triage-air` impersonates that group. Argo CD applies the
GitOps copy of that example. This repository's copy is not applied. Until that
applied Role is in the cluster, an alert in this namespace is a title. It is
not a log read and not a handoff.
