# Enable the named-export lint rule

This directory is one pull request. Do not combine it with another directory under `.llm/plans/active/` whose name starts with `lint-`.

Start from `develop` after https://github.com/podverse/metaboost/pull/143 has merged. Read the branch-naming skill, then use a new branch. Do not continue `llm/org-agent-efficiency`. Do not file a GitHub issue.

Uncomment the "Named exports" block in `eslint.config.mjs` and add the import it names:

`import noDefaultExport from './eslint-rules/no-default-export.mjs';`

Do not put this check on `no-restricted-syntax`.

Convert these default exports to named exports, or add a path to the block's `ignores` when the framework requires the default. Confirm the framework requirement before ignoring:

- `scripts/e2e-html-steps-reporter.ts` (Playwright reporter modules often require a default)
- `apps/web/src/components/Head/RuntimeConfigScript.tsx`
- `apps/management-web/src/components/Head/RuntimeConfigScript.tsx`

The block already ignores Next.js route files of the usual names, stories, `.storybook`, config files, `middleware.ts`, `i18n/request.ts`, `global-setup.mjs`, and `eslint-rules/**`.

Delete the commented block once the rule is on and lint is clean. Leave every other commented block in place.

Leave `prefer-named-exports` in place. Shrink the default-export half of that skill only after Podverse and MetaBoost both have this rule on. Keep the part of the skill that covers `export { Name as Other }`, because this rule does not.
