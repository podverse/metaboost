# Shared UI copy — summary

`@metaboost/ui` stops importing `next-intl`. Every user-visible string, `aria-label`, and loading
text reaches a shared component through props from `apps/web`, `apps/management-web`, or a
Storybook story. Screen copy does not change. Podverse `@podverse/ui` and its
`.cursor/rules/shared-ui-i18n.mdc` are the pattern.

Request: [00-REQUEST.md](00-REQUEST.md). Models and run order: see `COPY-PASTA.md` once Close
writes it.

## Requirement ledger

Close fills each Plan entry from the plans' `## Rows`.

Set-wide rows:

- **R1** (set-wide) "create plans that will do a deep dive using Grok 4.7" — Plan: every plan's model line, 10–14, 20–22, 30, 40–43, 50–52, 60, 61 (Cursor Grok 4.7 · high)
- **R2** (set-wide) "see if there are any areas that you would highly recommend we align further between these two repos and our standards" — Plan: answered in 00-REQUEST § Operator answers; the shared-UI copy change (plans 10–61) is the one recommended alignment
- **R3** (set-wide) "Podverse is generally the authority since it has been worked on the most actively the most recently" — Plan: 10, 11, 12, 13, 14, 20, 21, 22, 30, 40, 41, 42, 43, 50, 51, 52 (each names its Podverse parity source); 61 aligns the guidance with Podverse `shared-ui-i18n.mdc`
- **R4** (area F) "if you think Podverse also needs changes, include it within this plan process that we will do" — Plan: 61 (answer: no Podverse edit; `@podverse/ui` already takes strings as props, so the set has no Podverse plan)
- **R5** (areas A–E) "Visible copy stays the same." — Plan: 10, 11, 12, 13, 14, 20, 21, 22, 30, 40, 41, 42, 43, 50, 51, 52
- **R6** (areas A–E) "Components receive strings through props." — Plan: 10, 11, 12, 13, 14, 20, 21, 22, 30, 40, 41, 42, 43, 50, 51, 52
- **R7** (areas A–E) "`packages/ui/src/components/navigation/Breadcrumbs/Breadcrumbs.tsx` takes its landmark label from the app. Copy that props shape." — Plan: 10, 11, 12, 13, 14, 20, 30, 40, 50, 51, 52
- **R8** (areas A–E) "For a control with several strings, prefer a typed `labels` object" — Plan: 10, 11, 12, 13, 14, 21, 22, 30, 41, 43, 50, 51, 52
- **R9** (areas A–E) "Callers in `apps/web` and `apps/management-web` pass the strings." — Plan: 10, 11, 12, 13, 14, 20, 21, 22, 30, 40, 41, 42, 43, 50, 51, 52
- **R10** (areas A–E) "Storybook stories pass them too." — Plan: 10, 11, 12, 13, 14, 20, 21, 22, 30, 40, 41, 43, 50, 51, 52
- **R11** (set-wide) "This set's implementation waits until those branches are on `develop`, or the operator rebases." — Plan: none needed; precondition line under "How to use" in `COPY-PASTA.md`. Already met: `chore/refresh-github-workflows` (plan 05, PR #62) and `chore/refresh-import-sort` (plan 15, PR #71) are merged into this branch's history

Component rows (the Orientation file list):

- **R12** (area A) "`packages/ui/src/components/feedback/LoadingSpinner/LoadingSpinner.tsx`" — Plan: 10
- **R13** (area A) "`packages/ui/src/components/modal/Modal/Modal.tsx`" — Plan: 11
- **R14** (area A) "`packages/ui/src/components/modal/Modal/RateLimitModal.tsx`" — Plan: 12
- **R15** (area A) "`packages/ui/src/components/modal/ConfirmDeleteModal/ConfirmDeleteModal.tsx`" — Plan: 13
- **R16** (area A) "`packages/ui/src/components/modal/ConfirmDeleteModal/ConfirmDeleteModal.stories.tsx`" — Plan: 13
- **R17** (area A) "`packages/ui/src/components/navigation/Pagination/Pagination.tsx`" — Plan: 14
- **R18** (area A) "`packages/ui/src/components/navigation/Pagination/GoToPageModal.tsx`" — Plan: 14
- **R19** (area B) "`packages/ui/src/components/navigation/Tabs/Tabs.tsx`" — Plan: 20
- **R20** (area B) "`packages/ui/src/components/navigation/ThemeSelector/ThemeSelector.tsx`" — Plan: 21
- **R21** (area B) "`packages/ui/src/components/navigation/NavBar/NavBar.tsx`" — Plan: 22
- **R22** (area C) "`packages/ui/src/components/bucket/MessageCard/MessageCard.tsx`" — Plan: 30
- **R23** (area C) "`packages/ui/src/components/bucket/BucketMessageList/BucketMessageList.tsx`" — Plan: 30
- **R24** (area D) "`packages/ui/src/components/form/Form/FormLinks/FormLinks.tsx`" — Plan: 40
- **R25** (area D) "`packages/ui/src/components/form/AuthForms/LoginForm/LoginForm.tsx`" — Plan: 43
- **R26** (area D) "`packages/ui/src/components/form/AuthForms/SignupForm/SignupForm.tsx`" — Plan: 43
- **R27** (area D) "`packages/ui/src/components/form/AuthForms/ResetPasswordForm/ResetPasswordForm.tsx`" — Plan: 43
- **R28** (area D) "`packages/ui/src/components/form/AuthForms/ForgotPasswordForm/ForgotPasswordForm.tsx`" — Plan: 43
- **R29** (area D) "`packages/ui/src/components/form/PasswordStrengthMeter/PasswordStrengthMeter.tsx`" — Plan: 41
- **R30** (area D) "`packages/ui/src/components/form/PasswordStrengthMeter/PasswordStrengthMeter.stories.tsx`" — Plan: 41
- **R31** (area D) "`packages/ui/src/hooks/useAuthValidation.ts`" — Plan: 42
- **R32** (area E) "`packages/ui/src/components/table/TableFilterBar/TableFilterBar.tsx`" — Plan: 50
- **R33** (area E) "`packages/ui/src/components/table/TableWithFilter/TableWithFilter.tsx`" — Plan: 51
- **R34** (area E) "`packages/ui/src/components/table/ResourceTableWithFilter/ResourceTableWithFilter.tsx`" — Plan: 52

Package and guidance rows:

- **R35** (area F) "MetaBoost `packages/ui/package.json` depends on `next-intl`." — Plan: 60
- **R36** (area F) "Update that skill so it matches the rule." (`.cursor/skills/i18n/SKILL.md`) — Plan: 61
- **R37** (area F) "`@metaboost/ui` does not import `next-intl` and receives every user-visible string as props." — Plan: 61 (60 removes the dependency once 10–52 remove every import)

First-review rows (00-REQUEST § Review of the first planning pass):

- **R38** (areas A and F, planning step 08) "The modal receives plain strings only: title, body, and closeAriaLabel. The app builds one finished body from retryAfterSeconds, using the existing ui.rateLimitModal keys and the current minutes-versus-seconds branch, so the sentence on screen stays the same." — Plan: 12 (61 documents the `RateLimitModalLabels` shape)
- **R39** (areas A and F, planning step 08) "The modal does not take function fields and does not choose minutes or seconds. Do not change Podverse. Do not switch MetaBoost to minutes only." — Plan: 12 (61 documents the `RateLimitModalLabels` shape)

How Close fills the set-wide rows: R1 is every plan's model line (Cursor Grok 4.7, reasoning
high, per 00-REQUEST § Model). R2 was answered in the invoking chat (00-REQUEST § Operator
answers): the shared-UI copy change is the one recommended alignment, and this set is limited to
it. R3 is the parity source every A–E plan names. R11 is a precondition line under "How to use" in
the implementation `COPY-PASTA.md`, naming `.llm/plans/active/metaboost-refresh/` plans 05 and 15.

## Constraints for every area

From 00-REQUEST § Operator answers and § Orientation. Area plans do not reopen these.

- Do not plan a second general alignment sweep.
- Do not add `packages/i18n-catalog`. Keys stay in each app's `i18n/originals`.
- Do not edit `.llm/plans/active/metaboost-refresh/`. Do not redo
  `.llm/plans/completed/metaboost-podverse-alignment/`, `metaboost-podverse-parity-gaps/`, or
  `metaboost-abcmemory-align/`. Do not start the Podverse `metaboost-practice-sweep`.
- Do not plan a Podverse change that makes `@podverse/ui` call `next-intl`.
- Do not file a GitHub issue. Every plan's `## Issue` is `none`.
- `## Release scratchpad` is `none` in every plan (abcplan § metaboost).

## Prop conventions for every area

Areas A–E plan at the same time, so they share these rules instead of choosing their own. Each
follows Podverse `shared-ui-i18n.mdc`, `Breadcrumbs.tsx` (`navAriaLabel: string`), and
`CursorPagination.tsx` (`prevLabel`, `nextLabel`, `pageLabel`).

- **Required, no English defaults.** New label props are required. Remove every `t(...)` fallback,
  including the `labels.x ?? t('x')` fallbacks in `GoToPageModal.tsx`.
- **One string:** a named required prop ending in `Label` (for example `closeAriaLabel`).
- **Several strings:** one required `labels` prop of an exported type named
  `<Component>Labels`, exported from the component's `index.ts` and from
  `packages/ui/src/index.ts`.
- **Interpolated text:** when the caller knows the value (a display name, a total page count), the
  caller formats with its own `t('key', { … })` and passes a string. When only the component knows
  the value at render time (for example a countdown or a typed page number), the `labels` field is
  a function returning a string, such as `formatTime: (seconds: number) => string`. ICU stays in
  the app's messages.
- **Nested components:** a shared component that renders another copy-bearing shared component
  takes the nested component's exported `Labels` type as a field or prop and passes it down. It
  does not rebuild those strings.
- **Keys keep their paths.** Callers read the keys that exist today (`ui.*`, `buckets.*`,
  `common.*`, `errors.*`) with `useTranslations`. No key renames, no moved namespaces, no new
  locales. Add a key only when a string has no key today, and then add it to `en-US.json` and
  `es.json` of every app that renders it.
- **Repeated label objects:** when one app builds the same `labels` object at several call sites,
  the plan names one app-side hook for it (under that app's `src/lib/` or `src/hooks/`, whichever
  the app already uses) and the exact file.
- **Stories** pass English literals and drop `NextIntlClientProvider`.

## Areas

Plan numbers follow each area's block so steps in one wave never write the same file name.

### Area A — modal, feedback, and pagination

- **Rows:** R12–R18, plus R5–R10 for these components.
- **Plan block:** 10–19.
- **Starts from:** `packages/ui/src/components/modal/Modal/` (`Modal.tsx` translates only the
  close button's `aria-label`; `RateLimitModal.tsx`; `NavigationLoadingOverlay.tsx`),
  `packages/ui/src/contexts/NavigationContext.tsx` (renders the overlay, so the spinner label
  threads through `NavigationProvider` in `apps/web/src/app/layout.tsx` and
  `apps/management-web/src/app/layout.tsx`), `packages/ui/src/components/feedback/LoadingSpinner/`,
  `packages/ui/src/components/modal/ConfirmDeleteModal/`,
  `packages/ui/src/components/navigation/Pagination/` (`Pagination.tsx` renders
  `GoToPageModal.tsx`, which renders `Modal`). `RateLimitModal` callers are eight `apps/web` files
  (auth pages, `invite/[token]/InvitePageClient.tsx`) and
  `apps/management-web/src/app/(auth)/login/page.tsx`.
- **Depends on:** no other area.
- **Area E builds on it:** it must export `ConfirmDeleteModalLabels`, `PaginationLabels`, and
  `GoToPageModalLabels` (or the single-prop names it picks), stated in its plans.

### Area B — navigation chrome

- **Rows:** R19–R21, plus R5–R10 for these components.
- **Plan block:** 20–29.
- **Starts from:** `packages/ui/src/components/navigation/Tabs/`, `ThemeSelector/`, `NavBar/`;
  `packages/ui/src/components/bucket/BucketSettingsTabs/BucketSettingsTabs.tsx` renders `Tabs`;
  app wrappers `apps/web/src/components/NavBar.tsx`, `NavTabs.tsx`, and the same two files in
  `apps/management-web/src/components/`.
- **Depends on:** no other area.

### Area C — bucket messages

- **Rows:** R22–R23, plus R5–R10 for these components.
- **Plan block:** 30–39.
- **Starts from:** `packages/ui/src/components/bucket/MessageCard/` and `BucketMessageList/`
  (both read the `buckets` namespace, not `ui`);
  `packages/ui/src/components/bucket/BucketMessagesPageContent/BucketMessagesPageContent.tsx`
  renders the list; callers `apps/*/src/app/(main)/bucket/[id]/BucketMessagesPanel.tsx`.
- **Depends on:** no other area.

### Area D — auth forms and password strength

- **Rows:** R24–R31, plus R5–R10 for these components.
- **Plan block:** 40–49.
- **Starts from:** `packages/ui/src/components/form/AuthForms/` (four forms, each renders
  `FormLinks`; Signup and ResetPassword render `PasswordStrengthMeter`),
  `packages/ui/src/components/form/Form/FormLinks/`,
  `packages/ui/src/components/form/PasswordStrengthMeter/`,
  `packages/ui/src/hooks/useAuthValidation.ts` (used by four `apps/web` files; also referenced in
  `packages/ui/src/lib/validation.ts`). Several web auth pages already call
  `useTranslations('ui')` or `'ui.auth.*'`.
- **Depends on:** no other area.

### Area E — filter tables

- **Rows:** R32–R34, plus R5–R10 for these components.
- **Plan block:** 50–59.
- **Starts from:** `packages/ui/src/components/table/TableFilterBar/`, `TableWithFilter/`,
  `ResourceTableWithFilter/` (reads `ui.tableFilterBar`, `ui.pagination`,
  `ui.pagination.goToPageModal`, `common`, `errors`; renders `Pagination` and
  `ConfirmDeleteModal`), `packages/ui/src/components/layout/FilterTablePageLayout/`; callers are
  the `*TableWithFilter.tsx` wrappers in `apps/management-web/src/components/` and
  `apps/web/src/components/BucketsTableWithFilter.tsx`.
- **Depends on:** area A (step 02, plans 10–19). The tables pass labels into `Pagination`,
  `GoToPageModal`, and `ConfirmDeleteModal`, so they use area A's exported label types and prop
  names.

### Area F — package dependency, docs, guidance, and the Podverse check

- **Rows:** R4, R35–R37.
- **Plan block:** 60–69.
- **Starts from:** `packages/ui/package.json` (`next-intl` under `dependencies` and
  `peerDependencies`), root `package-lock.json`, `packages/ui/I18N-KEYS.md` (says components call
  `useTranslations('ui')`), `packages/ui/PACKAGES-UI.md`,
  `packages/ui/src/components/form/PACKAGES-UI-SRC-COMPONENTS-FORM.md`,
  `.cursor/skills/i18n/SKILL.md` (a repo-only file, not an `llm-guidance` symlink; lines 27–30 and
  99 describe the old pattern), `.cursor/rules/shared-ui-i18n.mdc`, and Podverse
  `../podverse/.cursor/rules/shared-ui-i18n.mdc` for comparison. Comments that only mention
  `next-intl` (`packages/ui/src/lib/errorBoundaryStrings.ts`, `BucketSummary.tsx`,
  `BucketAdminsView.tsx`, `AppErrorBoundary.stories.tsx`) are in scope for a final
  `rg next-intl packages/ui` check.
- **Depends on:** areas A–E (steps 02–06, plans 10–59). The dependency removal runs after every
  import is gone, and the docs describe the prop names those plans chose.
- **Podverse:** R4 is answered here. Write a Podverse plan only when research finds a practice
  both repos should share that Podverse lacks; otherwise state that no Podverse edit is needed.

## Files shared between areas

Planning does not wait on these; Close puts plans that touch the same file in different phases.

- A and D: `apps/web/src/app/(auth)/login/page.tsx`, `signup/page.tsx`,
  `forgot-password/page.tsx`, `reset-password/page.tsx`, `apps/web/src/app/auth/set-password/page.tsx`,
  `confirm-email-change/page.tsx`, `verify-email/page.tsx`,
  `apps/management-web/src/app/(auth)/login/page.tsx` (each renders `RateLimitModal` and an auth
  form or `ui.auth.*` copy).
- A, B, and D: `apps/web/src/app/(main)/settings/SettingsPageContent.tsx`.
- B and D: `apps/management-web/src/app/(main)/settings/SettingsContent.tsx`.
- A and C: `apps/web/src/app/(main)/bucket/[id]/BucketMessagesPanel.tsx`,
  `apps/management-web/src/app/(main)/bucket/[id]/BucketMessagesPanel.tsx`.
- All of A–E: `packages/ui/src/index.ts` (new `Labels` type exports).
- Any area that adds a key: `apps/*/i18n/originals/en-US.json` and `es.json`.
- Area-local docs (`packages/ui/src/components/**/PACKAGES-UI-*.md`) belong to the area that owns
  the component; `packages/ui/PACKAGES-UI.md` and `packages/ui/I18N-KEYS.md` belong to area F.

## Waves

- **Wave 1:** A (step 02), B (step 03), C (step 04), D (step 05).
- **Wave 2:** E (step 06), after A.
- **Wave 3:** F (step 07), after A–E.

## Order

Implementation waits for `.llm/plans/active/metaboost-refresh/` plans 05 (i18n workflow) and 15
(TypeScript import order) to reach `develop`, or for the operator to rebase (R11). Plan 15
rewrites import order in the same `.tsx` files this set edits. Close found both already merged
into this branch (PRs #62 and #71).

Close assembled 18 prompts in 15 phases: [00-EXECUTION-ORDER.md](00-EXECUTION-ORDER.md). Thirteen
plans edit `packages/ui/src/index.ts`, so each gets its own phase.

Second pass after the first review: the operator kept D1 and D3–D11 and revised D2. Planning
step 08 rewrites plan 12 so `RateLimitModal` takes plain `title`, `body`, and `closeAriaLabel`
strings and the apps build the body, and updates the `RateLimitModalLabels` line in plan 61
(R38, R39). No other plan changes.

## Decisions to review

Product choices the area steps made that the request did not settle. Each names its step and
plan, the choice, and the main alternative. Step 07 (area F) reported none. The operator's
answers are in 00-REQUEST § Review of the first planning pass: D2 is revised, the rest are kept.

- **D1** (step 02, plan 11 `11-modal-close-label.md`) The close label is required only when the
  close button exists: `closeAriaLabel` is required together with `onClose`. The navigation
  overlay has no close button and takes no close string. Alternative: require the label on every
  `Modal`.
- **D2** (step 02, plan 12 `12-rate-limit-modal.md`) The rate-limit modal still chooses minutes or
  seconds. `timeMinutes`, `timeSeconds`, and `bodyWithTime` are function fields on its labels.
  Alternative: each caller passes one finished body string.
- **D3** (step 03, plan 21 `21-theme-selector-labels.md`) The theme selector's visible `label`
  stays optional. When passed (settings passes `settings.theme`), it is the accessible name; when
  omitted (the Storybook story), the accessible name is `labels.groupAriaLabel`. Alternative:
  require `label` and drop `groupAriaLabel`, which puts a visible "Theme" label on the story.
- **D4** (step 04, plan 30 `30-bucket-message-labels.md`) The message overflow menu's `confirm`
  dialog is removed. It never ran: the menu renders only when `onDelete` is set, and that path
  returned before `confirm`. Alternative: add a catalog string for a dialog no screen shows.
- **D5** (step 04, plan 30) `anonymousLabel`, `detailsOpenLabel`, and `detailsCloseLabel` leave
  `MessageCard` and `BucketMessageListItem` as per-item props. No caller set them. They live only
  on the required `labels.card` object. Alternative: keep the unused per-item overrides.
- **D6** (step 04, plan 30) `variant` no longer picks the empty-list sentence;
  `labels.emptyMessage` is the only empty copy. The public literal "No public messages yet." had
  no caller (`variant="public"` is unused). Alternative: two required empty strings chosen by
  `variant`.
- **D7** (step 04, plan 30) Management-web gains `buckets.anonymous`, `buckets.messageDetails.show`,
  `buckets.messageDetails.hide`, and `buckets.blockSender` (copied from web, en-US and es) because
  the labels object is required. No current management screen shows them. The empty sentence
  stays `common.bucketDetail.noMessagesYet`. The step named no alternative; the one available is
  making those fields optional, which departs from "Required, no English defaults" above.
- **D8** (step 05, plan 41 `41-password-strength-labels.md`) Password strength copy is seven
  plain strings, not a formatter. The caller formats `requireLength` with `PASSWORD_MIN_LENGTH`;
  the five strength words are fields the meter selects. Alternative: a function field.
- **D9** (step 05, plan 43 `43-auth-form-labels.md`) `LoginIdentifierType` is removed; it only
  picked copy. Web passes the email-or-username keys, management login passes the username keys.
  Alternative: keep the switch inside `LoginForm`.
- **D10** (step 05, plan 42 `42-auth-validation-hook.md`) `useAuthValidation` leaves
  `@metaboost/ui` and moves to `apps/web/src/lib/useAuthValidation.ts`, shared by four web pages.
  Management-web never called it. Alternative: keep a package function that receives the message
  object and does not call `next-intl`.
- **D11** (step 06, plan 50 `50-table-filter-bar-labels.md`) The filter bar keeps its three current
  field names (`placeholder`, `filterColumnsLabel`, `funnelButtonLabel`) on
  `TableFilterBarLabels`. Podverse's `TableFilterBar` uses separate props (`searchPlaceholder`,
  `funnelAriaLabel`, `clearFilterAriaLabel`). MetaBoost does not gain a clear control.
  Alternative: adopt the Podverse prop names.
