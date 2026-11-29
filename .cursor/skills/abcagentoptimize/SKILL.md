---
name: abcagentoptimize
description: Review how agent work on plans is going and recommend changes that make it faster without lowering quality. Use when the operator says abcagentoptimize.
---

# abcagentoptimize

The goal is shorter plan work at the same quality. Speed comes from fewer tool calls, fewer
operator round trips, and less context per request — never from skipping verification, tests a
plan requires, or the model a prompt names.

## Inputs

- **Speed-up log** — `agent-optimize/LOG.md` in the operator's personal agent store (path in
  the session's agent-store list). The log is shared with Podverse; tag entries with the repo.
  Agents append ideas there during normal work (**abcmemory-vocabulary**).
- **Active trials** — the log's **Trials** section says which plan sets used which trial.
- **Transcript metrics** — run the script from the repo root. Pass `--since` with the last run's
  date and one `--root` per folder open in the window:

```bash
python3 .cursor/skills/abcagentoptimize/transcript_metrics.py --since 2026-10-19 --root . --root ../podverse --json
```

The script counts plan turns (queries that start from `.llm/plans/active/`), tool calls,
same-turn re-reads, how often agents ran checks, debug round trips (pasted terminal output plus
debug or fix), and the always-on guidance size per root. Transcripts are shared across repos
opened in the same window, so one run covers both.

## What to compare

| Metric                        | Lower is better because                                 |
| ----------------------------- | ------------------------------------------------------- |
| Tool calls per plan turn      | Each call is a model round trip                         |
| Same-turn re-reads            | Usually context pressure or paging through a large file |
| Reads/searches per edit       | Exploration the plan could have answered                |
| Debug turns per plan turn     | Each is an operator run, paste, and wait                |
| Always-on bytes in the window | Sent with every request in that window                  |
| Top guidance reads            | A skill read every turn may belong inline in the prompt |

## Output

A short ranked list. For each item: the change, significance (high, medium, low), the main
trade-off, and yes / trial / no. Ask with AskQuestion only where the operator's goals decide it.
Prefer removing or scoping guidance over adding it.

## After the operator picks

Apply chosen guidance changes through the **abcremember** process. Append a dated **Run** entry
to the log with the metrics JSON, decisions, and trials started or ended. Remove ideas that were
applied or rejected.

## Levers already known

- **Window scope** — a multi-root window loads every root's always-on rules. Plan work in a
  window with only the repo it changes.
- **Toolchain once** — load the direnv environment once per agent shell
  (**nix-terminal-wrapper**).
- **Trials in Podverse** — a scoped self-check and a one-chat orchestrator are on trial in
  Podverse (`.cursor/prompts/plan-self-check.md`, `plan-orchestrator.md` there). Port one here
  only after the log shows it working.
- **Always-on size** — scope domain rules to globs or descriptions; keep an index of triggers.
