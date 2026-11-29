# 02 — Org guidance rules

**Branch:** `chore/refresh-guidance`

## Goal

Add the Podverse practice rules that apply to any app in this organization, adapted to
MetaBoost paths. They govern later edits. They do not trigger a sweep of existing
comments, copy, or layout.

## Constraints

- No product source, test, or workflow edits.
- Do not copy rules whose subject is mobile, podcasts, playback, v4, Add by RSS, or
  Podverse billing processors.
- Do not edit `release-notes-suggest.mdc` (plan 04), `copy-pasta-recommend-model.mdc`
  (plan 07 creates it), or `vscode-terminals-commands.mdc` (plan 14).
- Do not add `plan-github-issue`. MetaBoost git policy does not allow `gh issue create`.
- Do not add a second plan-lifecycle rule. `plan-execution-completion-tracking.mdc` is
  the MetaBoost rule.
- New rules are normal files in this repo, not `llm-guidance` commits. Extraction waits
  until a second consumer would share the same text.
- Examples in a copied rule must not name another media player as a design shorthand.

## Authority

Podverse `.cursor/rules/` for each file below. MetaBoost `.cursorrules` and `AGENTS.md`
for where a one-line pointer belongs.

## Rules to add

Read the Podverse file, then write a MetaBoost file. Change globs and examples to this
repo (`apps/web`, `apps/management-web`, `apps/api`, `apps/management-api`,
`packages/ui`). Drop mobile and Maestro paragraphs.

| File | Adaptation |
| --- | --- |
| `comments-future-forward.mdc` | General. Copy, drop Podverse-only examples if they confuse. |
| `llm-safe-plan-vocabulary.mdc` | General. Copy. |
| `ui-copy-casing.mdc` | Surfaces: web, management-web, API emails. No mobile. |
| `screen-reader-accessibility.mdc` | Web and management-web. |
| `even-content-spacing.mdc` | Web and `packages/ui`. |
| `react-components-as-elements.mdc` | Web and `packages/ui`. |
| `reuse-beyond-components.mdc` | Hooks and plain functions. `reusable-components` stays the component skill. |
| `avoid-reexport-wrappers.mdc` | General. Leave the shared `app-local-ui-wrappers` rule as the UI exception. |
| `input-rate-control.mdc` | Web and `packages/ui`. Read before copying. Skip if the Podverse file is mobile-only. |
| `i18n-user-facing-strings.mdc` | Rewrite paths. This repo uses app `i18n/originals`, not `packages/i18n-catalog`. `shared-ui-i18n.mdc` stays. |
| `ui-response-screenshot.mdc` | One finished screenshot after a browser check. No Maestro. |
| `deferred-feature-placeholders.mdc` | Web. Title case comes from `ui-copy-casing`. |
| `reinstall-node-modules-after-linux-npm.mdc` | `scripts/development/update-lockfile-linux.sh` already exists here. |

`cross-surface-change-impact.mdc`: read it. If the remainder after stripping mobile,
catalogs, and entitlements is a short duplicate of `feature-implementation-testing`,
skip it and say why in the PR body. If a real API/ORM paragraph remains, write that
paragraph only.

## Also edit

- `AGENTS.md`: one short pointer that these practice rules exist. Do not restate them.
  Do not change the test policy or the E2E API gate.
- `.cursorrules`: one bullet for title case under Code Quality, matching the new rule.
  Do not copy Podverse's mobile bullets.

## Files

- The new `.cursor/rules/*.mdc` files listed above
- `AGENTS.md`
- `.cursorrules`

## Out of scope

- Rewriting existing UI strings, comments, or SCSS to satisfy the new rules
- abc skills, plan-runner, terminals, release notes
- Running `link-into-consumer.sh` unless a symlink you meant to keep is broken

## Verification

Operator, from this worktree:

```bash
git status --short .cursor/rules AGENTS.md .cursorrules
```

Confirm no file under `apps/` or `packages/` changed.
