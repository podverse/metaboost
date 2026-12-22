# Alert triage

MetaBoost alpha uses the triage job in
[podverse/bots](https://github.com/podverse/bots/blob/main/docs/triage.md). That
repository describes the job. This file is this deployment's site. A clone of the
bots repository fills its own site file and does not use these hosts.

Hermes Agent runs the job on a computer the operator provides. The room is a
Matrix room in Element, in the MetaBoost bots space. The room title is
Alpha - Triage. Security notices for this app, and setup problems broader than
this job, go to the General room in that space. An error while this job is
handling an alert stays in the Alpha - Triage room. Those notices are not
copied into another app's space.

The operator copies this table into the site file on the computer that runs the
bot. The alert topic URL is not in the table. It stays in that agent's environment.

| Field                 | Value                                       |
| --------------------- | ------------------------------------------- |
| product               | metaboost                                   |
| env                   | alpha                                       |
| issue_repo            | podverse/metaboost                          |
| namespace             | metaboost-alpha                             |
| role_path             | infra/k8s/alpha/examples/alert-triage-read/ |
| web_origin            | https://alpha.metaboost.cc                  |
| api_origin            | https://api.alpha.metaboost.cc              |
| management_origin     | https://management.alpha.metaboost.cc       |
| management_api_origin | https://management-api.alpha.metaboost.cc   |

Public GitHub issues are alpha only, in `podverse/metaboost`. The labels
`triage-bot` and `env:alpha` are already on this repository. They are opened by
the MetaBoost alpha triage GitHub App, with issues read and write on that
repository only. A personal GitHub account does not open them. One app that can
write `podverse/podverse` cannot write this repository. Beta and production
never get a GitHub issue. A finding there stays in `private-findings.md` on the
operator's computer.

A would-file line is filed by that app. The issue says the cluster was not
read only when the namespace check does not succeed.

The read-only Role example is
`infra/k8s/alpha/examples/alert-triage-read/`. It grants get, list, and watch
in namespace `metaboost-alpha` to group `metaboost-alpha-triage`. It does not
grant secrets, configmaps, pod exec, or any write verb. The tailnet tag
`tag:metaboost-alpha-triage-air` impersonates that group. Argo CD applies the
GitOps copy of that example. This repository's copy is not applied.
