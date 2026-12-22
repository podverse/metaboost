# Type assertions: MetaBoost packages

This directory is one pull request. Do not combine it with another directory under `.llm/plans/active/` whose name starts with `lint-`.

Start from `develop` after https://github.com/podverse/metaboost/pull/143 has merged. Read the branch-naming skill, then use a new branch. Do not continue `llm/org-agent-efficiency`. Do not file a GitHub issue.

Uncomment only the block in `eslint.config.mjs` titled "Type assertions: MetaBoost packages".

A dry-run of the rule on Dec 21, 2026 found 63 hits in `packages`. `packages/helpers-requests/src/request.ts` is in this pull request. Keep `as const`.
