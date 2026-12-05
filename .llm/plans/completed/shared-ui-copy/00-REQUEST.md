# Shared UI copy

## Request

Podverse and MetaBoost are both monorepos for different applications within the Podverse organization. They are separate applications, although they have integration potential. I want you to create plans that will do a deep dive using Grok 4.7, looking for alignment opportunities between these two repos. They are separate tech stacks, but their patterns should be aligned. We have already done a pass through of a task like this before, but I want you to double check and see if there are any areas that you would highly recommend we align further between these two repos and our standards. If no, that is okay, but try to see if there's anything that you think could be aligned better. Podverse is generally the authority since it has been worked on the most actively the most recently.

the work you think should be done, but also if you think Podverse also needs changes, include it within this plan process that we will do.

## Operator answers

No questions were asked. The check the first paragraph asks for was done in the chat that wrote this file. The second paragraph limits this set to that result. Apply it as follows.

- Plan the shared-UI copy change described in Orientation. Visible copy stays the same. Components receive strings through props.
- Do not plan a second general alignment sweep. Finished sets and `.llm/plans/active/metaboost-refresh/` already cover env, migrations, k8s, CI, dependencies, import sort, and guidance sync.
- Include a Podverse change in this same set when research of this change shows the Podverse repo is missing a practice both repos should share. The prior check found no such Podverse edit: `@podverse/ui` is already the pattern. Do not plan a Podverse change that makes `@podverse/ui` call `next-intl`.
- A Podverse edit, if one is required, is its own plan in this set. Its files live in the sibling checkout `../podverse`. It is committed in that repo on `chore/shared-ui-copy`, with a pull request into `develop`. It is not part of the MetaBoost pull request. If research finds no Podverse edit, write no Podverse plan and say so.
- Do not file a GitHub issue.

### Review of the first planning pass

The operator answered the eleven decisions listed under "## Decisions to review" in 00-SUMMARY.md.

- **D1** kept: "A close label is required only when the modal has a close button." (plan 11)
- **D2** revised (plans 12 and 61): "The modal receives plain strings only: title, body, and closeAriaLabel. The app builds one finished body from retryAfterSeconds, using the existing ui.rateLimitModal keys and the current minutes-versus-seconds branch, so the sentence on screen stays the same. The modal does not take function fields and does not choose minutes or seconds. Do not change Podverse. Do not switch MetaBoost to minutes only." Plan 61 updates its `RateLimitModalLabels` description to match.
- **D3** kept: "visible theme label stays optional." (plan 21)
- **D4** kept: "remove the unused confirm dialog." (plan 30)
- **D5** kept: "drop unused per-message label overrides." (plan 30)
- **D6** kept: "one empty-list sentence." (plan 30)
- **D7** kept: "add the four management-web keys and keep every label required." (plan 30)
- **D8** kept: "seven plain password-strength strings." (plan 41)
- **D9** kept: "remove LoginIdentifierType and let each app pass its identifier copy." (plan 43)
- **D10** kept: "move useAuthValidation to apps/web." (plan 42)
- **D11** kept: "keep the filter bar three current label names in one labels object, and do not add a clear button." (plan 50)

## Glossary

- "Grok 4.7" is Cursor Grok 4.7.

## Orientation

Checked facts a planner should start from. Podverse is the authority for this pattern.

- MetaBoost `packages/ui/package.json` depends on `next-intl`. These files import it: `packages/ui/src/components/table/TableWithFilter/TableWithFilter.tsx`, `packages/ui/src/components/table/TableFilterBar/TableFilterBar.tsx`, `packages/ui/src/components/table/ResourceTableWithFilter/ResourceTableWithFilter.tsx`, `packages/ui/src/components/navigation/ThemeSelector/ThemeSelector.tsx`, `packages/ui/src/components/navigation/Tabs/Tabs.tsx`, `packages/ui/src/components/navigation/Pagination/Pagination.tsx`, `packages/ui/src/components/navigation/Pagination/GoToPageModal.tsx`, `packages/ui/src/components/navigation/NavBar/NavBar.tsx`, `packages/ui/src/components/modal/ConfirmDeleteModal/ConfirmDeleteModal.tsx`, `packages/ui/src/components/modal/ConfirmDeleteModal/ConfirmDeleteModal.stories.tsx`, `packages/ui/src/components/modal/Modal/Modal.tsx`, `packages/ui/src/components/modal/Modal/RateLimitModal.tsx`, `packages/ui/src/components/form/Form/FormLinks/FormLinks.tsx`, `packages/ui/src/components/form/AuthForms/SignupForm/SignupForm.tsx`, `packages/ui/src/components/form/AuthForms/ResetPasswordForm/ResetPasswordForm.tsx`, `packages/ui/src/components/form/AuthForms/LoginForm/LoginForm.tsx`, `packages/ui/src/components/form/AuthForms/ForgotPasswordForm/ForgotPasswordForm.tsx`, `packages/ui/src/components/form/PasswordStrengthMeter/PasswordStrengthMeter.tsx`, `packages/ui/src/components/form/PasswordStrengthMeter/PasswordStrengthMeter.stories.tsx`, `packages/ui/src/components/feedback/LoadingSpinner/LoadingSpinner.tsx`, `packages/ui/src/components/bucket/MessageCard/MessageCard.tsx`, `packages/ui/src/components/bucket/BucketMessageList/BucketMessageList.tsx`, `packages/ui/src/hooks/useAuthValidation.ts`.
- MetaBoost `.cursor/rules/shared-ui-i18n.mdc` already says `@metaboost/ui` does not import `next-intl` and receives every user-visible string as props. Keys stay in `apps/web` and `apps/management-web` `i18n/originals`.
- MetaBoost `.cursor/skills/i18n/SKILL.md` says the opposite: UI components call `useTranslations` and each app duplicates a `ui` namespace. Update that skill so it matches the rule.
- Podverse `.cursor/rules/shared-ui-i18n.mdc` is the pattern. `@podverse/ui` has no `next-intl` import. `packages/ui/src/components/navigation/Breadcrumbs/Breadcrumbs.tsx` takes its landmark label from the app. Copy that props shape. For a control with several strings, prefer a typed `labels` object, as that rule names for `CursorPagination` and `CopyToClipboardButton`.
- Do not add `packages/i18n-catalog`. `.llm/plans/active/metaboost-refresh/02-org-guidance.md` keeps this repo on app `i18n/originals`. Podverse `packages/i18n-catalog` is the reference for string ownership, not a package to port.
- Callers in `apps/web` and `apps/management-web` pass the strings. Storybook stories pass them too. Screen copy does not change.
- `.llm/plans/active/metaboost-refresh/` is still open. Its plan 05 owns the i18n workflow and its plan 15 rewrites TypeScript import order. This set's implementation waits until those branches are on `develop`, or the operator rebases. Planning does not wait. Do not edit that set.
- Do not redo `.llm/plans/completed/metaboost-podverse-alignment/`, `metaboost-podverse-parity-gaps/`, or `metaboost-abcmemory-align/`.
- The Podverse reminder `.llm/plans/active/metaboost-practice-sweep/00-REQUEST.md` (in the Podverse repo) is a different, later sweep. This set does not start it and does not replace it.
- Sibling Podverse checkout from this worktree: `../podverse`.

## Model

The request says "using Grok 4.7."

Every area step that step 01 inserts, every numbered plan's opening model line, and every implementation prompt Assemble writes is Cursor Grok 4.7, reasoning high. The work follows Podverse's existing props pattern, so the plans resolve each component's prop shape and leave the implementer nothing to invent.

Split, Review, and Assemble stay on the model the planning template already gives them.
