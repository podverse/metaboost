# Type assertions: MetaBoost management API

This directory is one pull request. Do not combine it with another directory under `.llm/plans/active/` whose name starts with `lint-`.

Start from `develop` after https://github.com/podverse/metaboost/pull/143 has merged. Read the branch-naming skill, then use a new branch. Do not continue `llm/org-agent-efficiency`. Do not file a GitHub issue.

Uncomment only the block in `eslint.config.mjs` titled "Type assertions: MetaBoost management API".

A dry-run of the rule on Dec 21, 2026 found 95 hits in `apps/management-api`. Read request bodies as `unknown` and narrow. Keep `as const`.
