# Copy-pasta — Shared UI copy

`@metaboost/ui` stops importing `next-intl`; every shared component takes its strings as props.
Screen copy does not change. Scope: [00-SUMMARY.md](00-SUMMARY.md). Order and file ownership:
[00-EXECUTION-ORDER.md](00-EXECUTION-ORDER.md).

## How to use

**Run the set unattended (Root tab of this worktree):** `./scripts/abcplan/run.sh run shared-ui-copy`.
It passes `--parallel`, so every pending prompt under the first pending `##` heading runs at once,
and it stops at the first blocker.

- Phases are sequential. Prompts under one phase heading edit disjoint files and run at the same
  time; the next phase starts when all of them finish.
- **Precondition (R11):** `.llm/plans/active/metaboost-refresh/` plan 05 (i18n workflow, PR #62)
  and plan 15 (import sort, PR #71) are already merged into this branch. Nothing to wait for.
- Every prompt is Cursor Grok 4.7 · high, per 00-REQUEST § Model.
- Agents do not run tests. The last prompt lists the verification for the whole set.
- No GitHub issue for this set. No Podverse plan: `@podverse/ui` already follows this pattern.

## Phase 1 — loading spinner, tabs, bucket messages

Files each prompt owns: [00-EXECUTION-ORDER.md § Phase 1 file ownership](00-EXECUTION-ORDER.md).
Only plan 30 edits `packages/ui/src/index.ts` in this phase.

- [x] **10 — Loading spinner and navigation overlay label**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/10-loading-spinner.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md.

Plans 20 and 30 run at the same time. Edit only the files in this plan's "## Files" list; 00-EXECUTION-ORDER.md § Phase 1 file ownership lists theirs. Do not edit packages/ui/src/index.ts or release-notes/scratchpad.md. Put any release-notes entry in your final message under "Release notes entry" (this plan expects none).

Do not run tests. Do not file a GitHub issue. When the plan is done, move 10-loading-spinner.md to .llm/plans/completed/shared-ui-copy/ (create the directory if missing).
```

- [x] **20 — Tabs navigation label**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/20-tabs-nav-label.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md.

Plans 10 and 30 run at the same time. Edit only the files in this plan's "## Files" list; 00-EXECUTION-ORDER.md § Phase 1 file ownership lists theirs. Do not edit packages/ui/src/index.ts or release-notes/scratchpad.md. Put any release-notes entry in your final message under "Release notes entry" (this plan expects none).

Do not run tests. Do not file a GitHub issue. When the plan is done, move 20-tabs-nav-label.md to .llm/plans/completed/shared-ui-copy/ (create the directory if missing).
```

- [x] **30 — Bucket message card and list labels**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/30-bucket-message-labels.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md.

Plans 10 and 20 run at the same time. Edit only the files in this plan's "## Files" list; 00-EXECUTION-ORDER.md § Phase 1 file ownership lists theirs. You are the only prompt in this phase that edits packages/ui/src/index.ts. Do not edit release-notes/scratchpad.md. Put any release-notes entry in your final message under "Release notes entry" (this plan expects none).

Do not run tests. Do not file a GitHub issue. When the plan is done, move 30-bucket-message-labels.md to .llm/plans/completed/shared-ui-copy/ (create the directory if missing).
```

## Phase 2 — modal close label, form links separator

Files each prompt owns: [00-EXECUTION-ORDER.md § Phase 2 file ownership](00-EXECUTION-ORDER.md).
Only plan 11 edits `packages/ui/src/index.ts` in this phase.

- [x] **11 — Modal close label**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/11-modal-close-label.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md. Plan 10 is done; finished plans of this set are in .llm/plans/completed/shared-ui-copy/.

Plan 40 runs at the same time. Edit only the files in this plan's "## Files" list; 00-EXECUTION-ORDER.md § Phase 2 file ownership lists plan 40's. You are the only prompt in this phase that edits packages/ui/src/index.ts. Do not edit release-notes/scratchpad.md. Put any release-notes entry in your final message under "Release notes entry" (this plan expects none).

Do not run tests. Do not file a GitHub issue. When the plan is done, move 11-modal-close-label.md to .llm/plans/completed/shared-ui-copy/.
```

- [x] **40 — Form links separator label**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/40-form-links-separator.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md. Plan 10 is done and already edited verify-email/page.tsx and confirm-email-change/page.tsx; keep its changes.

Plan 11 runs at the same time. Edit only the files in this plan's "## Files" list; 00-EXECUTION-ORDER.md § Phase 2 file ownership lists plan 11's. Do not edit packages/ui/src/index.ts or release-notes/scratchpad.md. Put any release-notes entry in your final message under "Release notes entry" (this plan expects none).

Do not run tests. Do not file a GitHub issue. When the plan is done, move 40-form-links-separator.md to .llm/plans/completed/shared-ui-copy/.
```

## Phase 3 — rate-limit modal

- [x] **12 — Rate-limit modal plain-string labels**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/12-rate-limit-modal.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md, and the D2 answer in 00-REQUEST.md § Review of the first planning pass. Plans 10, 11, and 40 are done; finished plans are in .llm/plans/completed/shared-ui-copy/. Keep their edits in the auth pages you touch.

Do not run tests. Do not file a GitHub issue. Release scratchpad: none. When the plan is done, move 12-rate-limit-modal.md to .llm/plans/completed/shared-ui-copy/.
```

## Phase 4 — confirm delete modal

- [x] **13 — Confirm delete modal labels**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/13-confirm-delete-modal.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md. Plans 11 and 12 are done; finished plans are in .llm/plans/completed/shared-ui-copy/. Plan 20 already edited apps/web/src/app/(main)/settings/SettingsPageContent.tsx; keep its changes.

Do not run tests. Do not file a GitHub issue. Release scratchpad: none. When the plan is done, move 13-confirm-delete-modal.md to .llm/plans/completed/shared-ui-copy/.
```

## Phase 5 — pagination

- [x] **14 — Pagination and go-to-page modal labels**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/14-pagination-labels.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md. Plans 11 and 13 are done; finished plans are in .llm/plans/completed/shared-ui-copy/. Plan 30 already edited both BucketMessagesPanel.tsx files and did not change the Pagination element; keep its changes.

Do not run tests. Do not file a GitHub issue. Release scratchpad: none. When the plan is done, move 14-pagination-labels.md to .llm/plans/completed/shared-ui-copy/.
```

## Phase 6 — theme selector

- [x] **21 — Theme selector labels**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/21-theme-selector-labels.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md. Plan 20 is done; finished plans are in .llm/plans/completed/shared-ui-copy/. Plans 13 and 20 already edited the settings files; keep their changes.

Do not run tests. Do not file a GitHub issue. Release scratchpad: none. When the plan is done, move 21-theme-selector-labels.md to .llm/plans/completed/shared-ui-copy/.
```

## Phase 7 — nav bar

- [x] **22 — Nav bar labels**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/22-navbar-labels.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md. Plan 21 is done; finished plans are in .llm/plans/completed/shared-ui-copy/. Plan 30 already added four buckets keys to apps/management-web/i18n/originals; keep them.

Do not run tests. Do not file a GitHub issue. Release scratchpad: none. When the plan is done, move 22-navbar-labels.md to .llm/plans/completed/shared-ui-copy/.
```

## Phase 8 — password strength meter

- [x] **41 — Password strength labels**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/41-password-strength-labels.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md. Plan 40 is done; finished plans are in .llm/plans/completed/shared-ui-copy/. Plans 12, 13, 20, and 21 already edited set-password/page.tsx and the settings files; keep their changes.

Do not run tests. Do not file a GitHub issue. Release scratchpad: none. When the plan is done, move 41-password-strength-labels.md to .llm/plans/completed/shared-ui-copy/.
```

## Phase 9 — auth validation hook

- [x] **42 — Move useAuthValidation to apps/web**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/42-auth-validation-hook.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md. Plan 41 is done; finished plans are in .llm/plans/completed/shared-ui-copy/. Plans 12, 40, and 41 already edited the web auth pages; keep their changes.

Do not run tests. Do not file a GitHub issue. Release scratchpad: none. When the plan is done, move 42-auth-validation-hook.md to .llm/plans/completed/shared-ui-copy/.
```

## Phase 10 — auth forms

- [x] **43 — Auth form labels**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/43-auth-form-labels.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md. Plan 42 is done; finished plans are in .llm/plans/completed/shared-ui-copy/. Plans 12, 40, 41, and 42 already edited the auth forms and the login, signup, forgot-password, reset-password, and invite pages; keep their changes.

Do not run tests. Do not file a GitHub issue. Release scratchpad: none. When the plan is done, move 43-auth-form-labels.md to .llm/plans/completed/shared-ui-copy/.
```

## Phase 11 — table filter bar

- [x] **50 — Table filter bar labels**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/50-table-filter-bar-labels.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md. Finished plans of this set are in .llm/plans/completed/shared-ui-copy/.

Do not run tests. Do not file a GitHub issue. Release scratchpad: none. When the plan is done, move 50-table-filter-bar-labels.md to .llm/plans/completed/shared-ui-copy/.
```

## Phase 12 — table with filter

- [x] **51 — Table with filter labels**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/51-table-with-filter-labels.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md. Plans 14 and 50 are done; read them in .llm/plans/completed/shared-ui-copy/. Plans 22 and 30 already edited the i18n originals and overrides; keep their keys.

Do not run tests. Do not file a GitHub issue. Release scratchpad: none. When the plan is done, move 51-table-with-filter-labels.md to .llm/plans/completed/shared-ui-copy/.
```

## Phase 13 — resource table with filter

- [x] **52 — Resource table with filter labels**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/52-resource-table-labels.md

Follow "Prop conventions for every area" and "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md. Plans 13, 14, 50, and 51 are done; read them in .llm/plans/completed/shared-ui-copy/.

Do not run tests. Do not file a GitHub issue. Release scratchpad: none. When the plan is done, move 52-resource-table-labels.md to .llm/plans/completed/shared-ui-copy/.
```

## Phase 14 — drop next-intl from @metaboost/ui

- [x] **60 — Remove the next-intl dependency**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/60-remove-next-intl-dependency.md

Follow "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md. Plans 10 through 52 are done; finished plans are in .llm/plans/completed/shared-ui-copy/. If rg still finds a next-intl import in packages/ui/src, stop and report which file and which plan owned it instead of editing that component.

Do not run tests. Do not file a GitHub issue. Release scratchpad: none. When the plan is done, move 60-remove-next-intl-dependency.md to .llm/plans/completed/shared-ui-copy/.
```

## Phase 15 — guidance and close

- [x] **61 — Shared UI copy guidance, then close the set**

**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

```
Read and execute .llm/plans/active/shared-ui-copy/61-shared-ui-copy-guidance.md

Follow "Constraints for every area" in .llm/plans/active/shared-ui-copy/00-SUMMARY.md. Plans 10 through 60 are done; finished plans are in .llm/plans/completed/shared-ui-copy/. Document the prop names and label types those plans actually landed in the code.

This is the last prompt and it runs alone. Grep "Release notes entry" in .artifacts/plan-runner/shared-ui-copy/*.md and append any entry found to release-notes/scratchpad.md. Every plan lists none, so expect none.

Then close the set: move 61-shared-ui-copy-guidance.md, 00-REQUEST.md, 00-SUMMARY.md, 00-EXECUTION-ORDER.md, and COPY-PASTA.md to .llm/plans/completed/shared-ui-copy/, and remove the empty .llm/plans/active/shared-ui-copy/ directory. .llm/plans/active/LLM-PLANS-ACTIVE.md does not list this set; leave it.

Do not run tests. Do not file a GitHub issue. There is no Podverse plan, so give no Podverse commands.

End with the cumulative verification for the whole set in one fenced bash block for the Root tab, exactly:
npm run build
npm run type-check
npm run lint
npm run build-storybook -w @metaboost/ui
npm run test:unit
make e2e_test_report
Say that the HTML reports open from .artifacts/e2e-reports/latest/web/index.html and .artifacts/e2e-reports/latest/management-web/index.html. Then give the operator's git and gh commands (fish-safe, per operator-only-git-operations) to commit on chore/shared-ui-copy, push with git push -u origin chore/shared-ui-copy, and open a pull request into develop.
```
