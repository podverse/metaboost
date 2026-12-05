# Shared UI copy — execution order

Models and paste prompts: [COPY-PASTA.md](COPY-PASTA.md). Scope and ledger:
[00-SUMMARY.md](00-SUMMARY.md).

Phases run in order. Prompts under one phase run at the same time and edit disjoint files. A
phase starts only when every prompt in the phase before it is done.

## Precondition (R11)

The set waits for `.llm/plans/active/metaboost-refresh/` plan 05 (i18n workflow) and plan 15
(import sort) to reach `develop`. Both are already in this branch's history:
`chore/refresh-github-workflows` (PR #62) and `chore/refresh-import-sort` (PR #71). Nothing to
wait for.

## Why most phases hold one prompt

Thirteen plans add exported `Labels` types to `packages/ui/src/index.ts`, which uses explicit
named exports: 11, 12, 13, 14, 21, 22, 30, 41, 42, 43, 50, 51, 52. No two of them share a phase.
Plans 10, 20, and 40 do not edit that file, so they join phases 1 and 2. Plans 10 and 40 both
edit `apps/web/src/app/auth/verify-email/page.tsx` and `confirm-email-change/page.tsx`, so they
sit in different phases. Plans 60 and 61 run after every plan from 10 to 52. Plan 61 runs last,
alone, and closes the set.

## Phases

| Phase | Plans | Runs after |
| --- | --- | --- |
| 1 | 10, 20, 30 (parallel) | none |
| 2 | 11, 40 (parallel) | 10 |
| 3 | 12 | 10, 11 |
| 4 | 13 | 11, 12 |
| 5 | 14 | 11, 13 |
| 6 | 21 | 20 |
| 7 | 22 | 21 |
| 8 | 41 | 40 |
| 9 | 42 | 41 |
| 10 | 43 | 42 |
| 11 | 50 | none |
| 12 | 51 | 14, 50 |
| 13 | 52 | 13, 14, 50, 51 |
| 14 | 60 | 10–52 |
| 15 | 61, then archive the set | 10–52 |

### Phase 1 file ownership

- **10** ([10-loading-spinner.md](10-loading-spinner.md)):
  `packages/ui/src/components/feedback/LoadingSpinner/LoadingSpinner.tsx` and
  `LoadingSpinner.stories.tsx`; `packages/ui/src/components/modal/Modal/NavigationLoadingOverlay.tsx`,
  `Modal/index.ts`, `Modal/Modal.stories.tsx`; `packages/ui/src/contexts/NavigationContext.tsx`;
  `apps/web/src/app/layout.tsx`; `apps/management-web/src/app/layout.tsx`;
  `apps/web/src/app/(main)/bucket/[id]/loading.tsx`;
  `apps/management-web/src/app/(main)/bucket/[id]/loading.tsx`;
  `apps/web/src/app/auth/verify-email/page.tsx`; `apps/web/src/app/auth/confirm-email-change/page.tsx`.
- **20** ([20-tabs-nav-label.md](20-tabs-nav-label.md)):
  `packages/ui/src/components/navigation/Tabs/Tabs.tsx` and `Tabs.stories.tsx`;
  `packages/ui/src/components/bucket/BucketSettingsTabs/BucketSettingsTabs.tsx`;
  `apps/web/src/components/NavTabs.tsx`; `apps/management-web/src/components/NavTabs.tsx`;
  `apps/web/src/app/(main)/settings/SettingsPageContent.tsx`;
  `apps/management-web/src/app/(main)/settings/SettingsContent.tsx`;
  `apps/web/src/app/(main)/bucket/[id]/BucketDetailTabsClient.tsx`;
  `apps/management-web/src/app/(main)/bucket/[id]/BucketDetailTabsClient.tsx`;
  `apps/management-web/src/app/(main)/user/[id]/edit/EditUserTabs.tsx`;
  `apps/web/src/app/(main)/bucket/[id]/settings/BucketSettingsContent.tsx`;
  `apps/management-web/src/app/(main)/bucket/[id]/settings/page.tsx`;
  `apps/management-web/src/app/(main)/bucket/[id]/settings/BucketSettingsTabsSlotMount.tsx`.
- **30** ([30-bucket-message-labels.md](30-bucket-message-labels.md)):
  `packages/ui/src/components/bucket/MessageCard/` (`MessageCard.tsx`, `index.ts`,
  `MessageCard.stories.tsx`); `packages/ui/src/components/bucket/BucketMessageList/`
  (`BucketMessageList.tsx`, `index.ts`, `BucketMessageList.stories.tsx`, new
  `BucketMessageList.test.tsx`);
  `packages/ui/src/components/bucket/BucketMessagesPageContent/BucketMessagesPageContent.tsx`;
  `packages/ui/src/index.ts`; in both apps `src/app/(main)/bucket/[id]/page.tsx`,
  `BucketMessagesPanel.tsx`, `messages/BucketMessagesPageClient.tsx`; web
  `BucketMessagesTabClient.tsx`; management `BucketMessagesSectionClient.tsx`;
  `apps/management-web/i18n/originals/en-US.json` and `es.json`.

### Phase 2 file ownership

- **11** ([11-modal-close-label.md](11-modal-close-label.md)):
  `packages/ui/src/components/modal/Modal/Modal.tsx`, `Modal/index.ts`, `Modal/Modal.stories.tsx`,
  `Modal/RateLimitModal.tsx`; `packages/ui/src/components/modal/ConfirmDeleteModal/ConfirmDeleteModal.tsx`;
  `packages/ui/src/components/navigation/Pagination/GoToPageModal.tsx`; `packages/ui/src/index.ts`;
  `apps/web/src/components/useApplyToDescendantsModal.tsx`;
  `apps/web/src/app/(main)/buckets/BucketForm.tsx`;
  `apps/management-web/src/components/buckets/BucketForm.tsx`.
- **40** ([40-form-links-separator.md](40-form-links-separator.md)):
  `packages/ui/src/components/form/Form/FormLinks/FormLinks.tsx` and `FormLinks.stories.tsx`;
  `packages/ui/src/components/form/AuthForms/` `LoginForm.tsx`, `SignupForm.tsx`,
  `ResetPasswordForm.tsx`, `ForgotPasswordForm.tsx`; `apps/web/src/app/auth/set-password/page.tsx`,
  `verify-email/page.tsx`, `confirm-email-change/page.tsx`.

## Plans

- [10-loading-spinner.md](10-loading-spinner.md) — `LoadingSpinner` `ariaLabel`;
  `NavigationProvider` `loadingAriaLabel`.
- [11-modal-close-label.md](11-modal-close-label.md) — `Modal` `closeAriaLabel` with `onClose`.
- [12-rate-limit-modal.md](12-rate-limit-modal.md) — `RateLimitModalLabels` plain strings; the
  helper `rateLimitRetryDuration` in `packages/helpers`; web `useRateLimitModalLabels`.
- [13-confirm-delete-modal.md](13-confirm-delete-modal.md) — `ConfirmDeleteModalLabels`.
- [14-pagination-labels.md](14-pagination-labels.md) — `PaginationLabels`, `GoToPageModalLabels`,
  `usePaginationLabels` in both apps.
- [20-tabs-nav-label.md](20-tabs-nav-label.md) — `Tabs` `navAriaLabel`.
- [21-theme-selector-labels.md](21-theme-selector-labels.md) — `ThemeSelectorLabels`.
- [22-navbar-labels.md](22-navbar-labels.md) — `NavBarLabels`; key `ui.header.emptyUserLabel`.
- [30-bucket-message-labels.md](30-bucket-message-labels.md) — `MessageCardLabels`,
  `BucketMessageListLabels`; four management `buckets` keys.
- [40-form-links-separator.md](40-form-links-separator.md) — `FormLinks` `separatorLabel`.
- [41-password-strength-labels.md](41-password-strength-labels.md) —
  `PasswordStrengthMeterLabels`; `usePasswordStrengthLabels` in both apps.
- [42-auth-validation-hook.md](42-auth-validation-hook.md) — `useAuthValidation` moves to
  `apps/web/src/lib/`.
- [43-auth-form-labels.md](43-auth-form-labels.md) — the four auth form `Labels` types;
  `LoginIdentifierType` removed.
- [50-table-filter-bar-labels.md](50-table-filter-bar-labels.md) — `TableFilterBarLabels`.
- [51-table-with-filter-labels.md](51-table-with-filter-labels.md) — `TableWithFilterLabels`;
  key `ui.table.emptyCell`.
- [52-resource-table-labels.md](52-resource-table-labels.md) — `ResourceTableWithFilterLabels`.
- [60-remove-next-intl-dependency.md](60-remove-next-intl-dependency.md) — drop `next-intl` from
  `packages/ui/package.json` and its lockfile node.
- [61-shared-ui-copy-guidance.md](61-shared-ui-copy-guidance.md) — i18n skill, shared-ui-i18n
  rule, `I18N-KEYS.md`, `PACKAGES-UI.md`, `docs/localization/I18N.md`; no Podverse plan.

## Podverse

No Podverse plan (R4, plan 61). `@podverse/ui` already takes every string as props, so nothing
in this set edits `../podverse`.
