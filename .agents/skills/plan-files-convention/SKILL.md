---
name: plan-files-convention
description: Use when creating, saving, or completing plan sets. Local plan-file layout.
version: 1.1.0
---

# Plan Files Convention

This skill describes how to save plan files locally in the Metaboost repo, following the same convention as the Podverse monorepo.

## When Asked to Create a Plan That Is Too Big for One Pass

If the user asks you to create a plan and the plan is **too large to implement in a single pass**:

1. **First goal**: Treat the deliverable as **creating detailed plan files and saving them locally**. Do not attempt to implement the full plan in one go.
2. **Produce and save**:
   - A plan-set directory under `.llm/plans/active/[plan-set-name]/`
   - `00-EXECUTION-ORDER.md`, `00-SUMMARY.md`, numbered plan files (e.g. `01-topic.md` …), and `COPY-PASTA.md` as described below.
3. **After the plan files exist**: The user will use the **COPY-PASTA.md** (copy-pasta doc) to ask you to implement the plans, one after another. Simultaneous agents each get a worktree. Do not start implementation until the user requests it via those prompts.
4. When the user pastes a prompt from COPY-PASTA.md, execute that plan immediately (see parallel-plan-execution skill for copy-pasta behavior).

## Where to Save Plans

- **Active plans**: `.llm/plans/active/[plan-set-name]/`
- **Completed plans**: `.llm/plans/completed/[plan-set-name]/` (move here when the plan set is done)

Use a short, kebab-case name for the set (e.g. `metaboost`, `web-runtime-config-endpoint`).

## Standard File Layout (Active Set)

Inside the plan-set directory, use:

- **00-EXECUTION-ORDER.md** – Phase order and pointers to each numbered plan.
- **00-SUMMARY.md** – Scope summary, list of plan files, dependency map, and recorded decisions.
- **01-topic.md** … **NN-topic.md** – One markdown file per topic (e.g. `01-infra-directory.md`, `09-gitflow-test.md`). Each has: Scope, Steps, Key files, Verification.
- **COPY-PASTA.md** – Copy-paste prompts that reference the numbered plans. One agent per checkout.

During **plan creation**, do not modify product code or test files. For plans that touch **api** or **management-api**, include explicit integration-test steps (see api-testing). For plans that touch **web** or **management-web**, include explicit E2E-test steps (see e2e-page-tests).

Past about 500 lines, check whether the file is two changes. That is a check, not a stop. Do not trim a plan to hit a length. `00-*` index files have no length limit. Split a topic that is two changes into part files (for example `22-part-1-dashboard.md`).

## How to use COPY-PASTA (execution order)

- **Phases are sequential.** Do not start Phase N+1 until Phase N is fully complete.
- **Within a phase,** finish each step before the next. Simultaneous agents each get a
  worktree. Same-tree parallel is an error.

## When Creating a New Plan Set

1. Create the directory: `.llm/plans/active/[plan-set-name]/`.
2. Add 00-EXECUTION-ORDER.md and 00-SUMMARY.md first.
3. Add one file per topic (01, 02, …) with scope, steps, key files, verification.
4. Add COPY-PASTA.md with copy-paste prompts that **reference** the numbered plan files.
5. **Stop when the plan files are saved.** Do not implement product code or test files in this pass. Implementation happens when the user uses COPY-PASTA.md to ask you to execute each plan. Simultaneous agents each get a worktree.

## When a Plan Set Is Complete

A plan-only PR with no implementation work yet stays draft and is not merged until the work
is complete.

Follow **plan-completion** together with this list:

1. Execute numbered plan files in the order in `00-EXECUTION-ORDER.md` and `COPY-PASTA.md`.
2. After each completed numbered prompt, mark that prompt done in `COPY-PASTA.md` and move
   that file from `active/` to the mirrored `completed/` path.
3. Keep `COPY-PASTA.md` and `00-*` files in `active/` until every numbered prompt is done.
4. When every numbered prompt is done, move the rest of the directory to `completed/`.
5. Update cross-references in `.llm/LLM.md` or the set's `00-SUMMARY.md` when the completed
   set is indexed there.
6. The response that completes the last numbered prompt ends with the cumulative operator
   checks for the set (**response-ending-make-verify**). An earlier prompt in the set omits
   that block.
7. When a PR includes plan files with completed work, the final ready-to-merge PR must not
   add or change them. As the final step before marking the PR ready, move the plans to
   `completed/`, commit and push, then delete them from the tree in a second commit and push.
   They stay in branch history but are absent from the final PR. Follow **completion-checks**
   before marking the PR ready.

## Reference

- Podverse: `.llm/plans/active/` and `.llm/plans/completed/`; see e.g. `podverse/.llm/plans/completed/web-runtime-config-endpoint/` for layout.
- Metaboost: active plan sets live in topic-specific directories under `.llm/plans/active/`
  (e.g. `web-dashboard/`, `documentation-diagrams/`, `git-hooks/`, `jenkins-local/`,
  `deployment-installer-roadmap/`). Index: `.llm/plans/active/metaboost/00-overview.md`.
  Completed: `.llm/plans/completed/metaboost/`, `.llm/plans/completed/metaboost-k3s/`.
