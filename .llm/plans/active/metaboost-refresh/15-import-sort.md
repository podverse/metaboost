# 15 — Import sort

**Branch:** `chore/refresh-import-sort`
**Runs after:** `chore/refresh-dependencies` is on `develop` (plans 09–12) and
`chore/refresh-root-scripts` is on `develop` (plan 08). Create this worktree from that
`develop`. Do not start it beside the dependency window.

## Goal

Use Podverse's import sorter. Remove `eslint-plugin-perfectionist`. Add
`eslint-plugin-simple-import-sort`. Apply the fixer across the tree. The diff is
mechanical. Runtime behavior stays the same.

The parity-gaps set left Perfectionist in place. This plan supersedes that note.
Podverse is the authority for the sorter and the group order.

## Constraints

- Do not port Podverse product restrictions (`mediaRef`, `StatsListener`,
  `podverse-partytime`, `video.js`, or any other `no-restricted-imports` block).
- Do not change `verbatimModuleSyntax`.
- Do not change the `nodeNextRelativeImports` rule or its globs.
- Keep the Storybook flat config.
- Keep test overrides that turn `no-non-null-assertion` and `no-empty-pattern` off.
- The fixer may reorder imports and blank lines between groups. It may not change
  call sites, strings, or tests' assertions. If a file needs a logic edit to satisfy
  the new rule, stop on that file and report it.
- Do not run `npm run lint:fix`. That script also runs `prettier --write .` on the
  whole tree and type-check. Apply the ESLint fixer, then Prettier only on files the
  fixer changed.
- One lockfile refresh, after the devDependency change, run by the operator with
  `./scripts/development/update-lockfile-linux.sh`.

## Authority

- Podverse `eslint.config.mjs` plugin block for `simple-import-sort/imports`, and the
  `semi` block that follows `eslintConfigPrettier`.
- Podverse root `package.json` devDependency `eslint-plugin-simple-import-sort`.
  Re-read the range. It was `^12.1.1`.
- This repo's `eslint.config.mjs` and `AGENTS.md` import-order section.

## Podverse groups to copy

Replace `@podverse/` with `@metaboost/` in both the group and the negative lookahead:

1. `^node:`
2. External packages, excluding the workspace scope
3. `^@metaboost/`
4. Relative imports `^\.`
5. Style files (css, scss, sass)

Rule level is `error`.

Perfectionist currently puts every `import type` in a type group above value imports,
and it alphabetizes inside groups. `simple-import-sort` sorts by the module specifier
inside the groups above. `import type` stays a separate statement because
`consistent-type-imports` is already `fixStyle: 'separate-type-imports'`. Do not
recreate a type-first group.

Podverse turns `simple-import-sort/imports` off for
`apps/management-web/src/app/layout.tsx`. Read that file and this repo's layout. Copy
the off-switch only when this repo's layout has the same side-effect import constraint.

## Semicolons in the same file

This repo sets `semi: ['error', 'always']` before `eslintConfigPrettier`, so the flat
Prettier config turns that ESLint rule off. Prettier itself still has `"semi": true`.
Podverse sets `semi` again after `eslintConfigPrettier`. Do the same here, after the
Prettier config and before or after the Storybook config, matching Podverse's effect:
ESLint still reports a missing semicolon. Do not change Prettier's `semi` setting.

## Steps

1. Re-read Podverse's `eslint.config.mjs` sort block and this repo's config.
2. Swap the plugin and the rule. Remove the Perfectionist options (`type`, `order`,
   `newlinesBetween`, `internalPattern`).
3. In root `package.json`, remove `eslint-plugin-perfectionist` and add
   `eslint-plugin-simple-import-sort` at Podverse's range.
4. Update `AGENTS.md`: the import hierarchy is already the group list above. Name
   `simple-import-sort/imports` as the enforcer. In the upgrade-policy sentence,
   replace the Perfectionist example with `eslint-plugin-simple-import-sort`.
5. Operator refreshes the lockfile:

```bash
./scripts/development/update-lockfile-linux.sh
```

6. From this worktree, after `npm ci`:

```bash
npx eslint . --fix
```

7. Format the files that command changed. A fish-safe pass:

```bash
git diff --name-only | rg '\.(ts|tsx|js|mjs|cjs)$' | xargs prettier --write
```

8. If ESLint reports an import it cannot fix, fix that import by hand. Do not reorder
   statements that are not imports.

## Files

- `eslint.config.mjs`
- `package.json` (devDependencies only)
- `package-lock.json` (operator script)
- `AGENTS.md` (the import-order paragraph and the one upgrade-policy example)
- Every source file the fixer rewrites

## Out of scope

- Completed plan files under `.llm/plans/completed/` that mention Perfectionist
- `.llm/history/`
- k8s Prettier width
- Product ESLint restrictions from Podverse
- Dependency majors (already merged)

## Verification

Operator, in this worktree, with test ports free if you include the API tier. Lint is
the check that matters for this change. Unit tests confirm the fixer did not drop an
import.

```bash
npm run lint
npm run test:unit
```

`npm run lint` already type-checks. API and Playwright stay in the cumulative run
after this branch merges, unless lint is red.
