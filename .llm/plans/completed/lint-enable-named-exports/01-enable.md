**Cursor model:** Cursor Grok 4.7 · **Reasoning:** medium

# Enable the named-export lint rule

Uncomment the "Named exports" block in `eslint.config.mjs` and add the import it names:

`import noDefaultExport from './eslint-rules/no-default-export.mjs';`

Do not put this check on `no-restricted-syntax`.

Convert these default exports to named exports, or add a path to the block's `ignores` when the framework requires the default. Confirm the framework requirement before ignoring:

- `scripts/e2e-html-steps-reporter.ts` (Playwright reporter modules often require a default)
- `apps/web/src/components/Head/RuntimeConfigScript.tsx`
- `apps/management-web/src/components/Head/RuntimeConfigScript.tsx`

A Dec 21, 2026 scan found no other ordinary default exports outside the ignore list. Re-scan before editing.

The block already ignores Next.js route files of the usual names, stories, `.storybook`, config files, `middleware.ts`, `i18n/request.ts`, `global-setup.mjs`, and `eslint-rules/**`.

After the rule is on, update the comment in `eslint-rules/no-default-export.mjs` so it no longer says the registration block is commented. Keep that file aligned with the Podverse copy.

Delete the commented block once the rule is on and lint is clean. Leave every other commented block in place.

Leave `prefer-named-exports` in place. Shrink the default-export half of that skill only after Podverse and MetaBoost both have this rule on. Keep the part of the skill that covers `export { Name as Other }`, because this rule does not.

## Verify

**Metaboost Root**

```bash
npm run lint
```
