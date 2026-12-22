# Enable the raw-fetch lint rule

This directory is one pull request. Do not combine it with another directory under `.llm/plans/active/` whose name starts with `lint-`.

Start from `develop` after https://github.com/podverse/metaboost/pull/143 has merged. Read the branch-naming skill, then use a new branch. Do not continue `llm/org-agent-efficiency`. Do not file a GitHub issue.

Uncomment the "Raw fetch()" block in `eslint.config.mjs`.

The block ignores `packages/helpers-requests/src/request.ts`. Keep that ignore.

`apps/api/src/lib/rss-safe-fetch.ts` is the RSS outbound helper. Ignore that file after confirming it is still the wrapper.

Web and management-web callers of this repo's APIs switch to `@metaboost/helpers-requests`. Server outbound calls to a third party go through one timeout helper, then that helper file is ignored.

A Dec 21, 2026 ESLint dry-run found 14 files. `apps/api/src/controllers/bucketsController.ts` is no longer one of them.

Delete the commented block once the rule is on and lint is clean. Leave every other commented block in place.

Leave any fetch guidance in place until Podverse and MetaBoost both have this rule on.
