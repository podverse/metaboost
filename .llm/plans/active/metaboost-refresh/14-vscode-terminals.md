# 14 — VS Code terminal tabs

**Branch:** `chore/refresh-guidance`
**Runs after:** plan 02 in this same worktree.

## Goal

Add `.vscode/terminals.json` and a `vscode-terminals-commands` rule so agents name the
tab a command belongs in. Tabs match this repo's scripts, not Podverse's mobile and
worker tabs.

## Constraints

- No mobile, Maestro, CarPlay, or worker tabs.
- Do not invent a command that is not in root `package.json` or a makefile.
- Plan 02 owns `AGENTS.md` and `.cursorrules`. Do not edit them here unless plan 02
  left no pointer and a single sentence is required. Prefer the new rule file only.
- Names are short and stable. Podverse's Root / Dev / Docker pattern is the model.

## Authority

- Podverse `.vscode/terminals.json` for the JSON shape (`autorun`, `name`,
  `description`, `cwd`, `open`).
- Podverse `.cursor/rules/vscode-terminals-commands.mdc` for the agent rule. Rewrite
  it for MetaBoost make and npm scripts.
- This repo's root `package.json` `dev:*` scripts and `makefiles/local/`.

## Steps

1. Read the dev scripts and makefile targets. Propose only tabs an operator actually
   leaves open or uses for one-shots.
2. A reasonable set, if the scripts still exist when you read them:
   - **Root** — git, make, lint, tests
   - **Dev** — `npm run dev:all` or the current all-apps script
   - **Docker** — `make local_infra_up` and other infra targets
   - **Tools** — storybook and generate-data, if those scripts exist
3. Drop a tab if its command does not exist. Add one if a leave-running script has no
   home. Descriptions say which command is leave-running and which are one-shots.
4. Write `.cursor/rules/vscode-terminals-commands.mdc`. Agents name the tab from this
   file's `name` strings. They do not paste a leave-running dev server into the same
   block as a one-shot test. E2E commands stay `make` targets from the repo root.
5. `autorun` stays false.

## Files

- `.vscode/terminals.json`
- `.cursor/rules/vscode-terminals-commands.mdc`

## Out of scope

- Changing dev scripts
- Podverse's terminal file

## Verification

Operator: open the worktree window and confirm the terminal list shows the names in
`terminals.json`. No need to start the servers.
