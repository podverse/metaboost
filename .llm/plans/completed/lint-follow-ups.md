# Lint follow-ups

Each directory under `.llm/plans/active/` whose name starts with `lint-` is one pull request.
Do not combine two of them.

Start from `develop` after https://github.com/podverse/metaboost/pull/143 has merged. Use a new branch. Do not continue `llm/org-agent-efficiency`.

Podverse finished the matching work on `origin/develop` in https://github.com/podverse/podverse/pull/965. MetaBoost still has the commented blocks. Enabling them here is the consistency work.

The commented blocks in `eslint.config.mjs` match these directories. Uncomment one block per pull request. `lint-clean-console-calls` and `lint-json-unknown` do not uncomment a block.

Config env defaults are already on in this repo. Do not add a MetaBoost config-defaults pull request.

Run `npm run lint` from the repo root in **Metaboost Root**.

A Dec 21, 2026 sweep is in `.llm/plans/completed/lint-parity-podverse/00-SUMMARY.md`.

## Directories

- `lint-clean-console-calls`
- `lint-enable-named-exports`
- `lint-enable-type-assertions-packages`
- `lint-enable-type-assertions-api`
- `lint-enable-type-assertions-management-api`
- `lint-enable-type-assertions-web`
- `lint-enable-type-assertions-management-web`
- `lint-enable-raw-fetch`
- `lint-json-unknown`

Run `lint-json-unknown` after every type-assertion directory in this list is on `develop`.

After MetaBoost has enabled type assertions, named exports, and raw fetch, run the org-shared set `lint-guidance-after-metaboost`. That deletion is an org-shared change, not a MetaBoost pull request.
