**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R4, R36, R37

## Runs after

10, 11, 12, 13, 14, 20, 21, 22, 30, 40, 41, 42, 43, 50, 51, 52

## Files

.cursor/skills/i18n/SKILL.md
.cursor/rules/shared-ui-i18n.mdc
packages/ui/I18N-KEYS.md
packages/ui/PACKAGES-UI.md
docs/localization/I18N.md

## Tests

No unit test, no API integration test, no Playwright spec, and no Maestro flow. Guidance only. Screen copy does not change. Do not add or edit a spec. Do not edit locale JSON.

## Release scratchpad

none

## Issue

none

## Podverse

No Podverse edit. Do not add a plan whose files live in `../podverse`. Do not commit there.

Checked against `../podverse`:

- `packages/ui` has no `next-intl` dependency and no `from 'next-intl'` import. `@podverse/ui` is already the pattern this set copies.
- `.cursor/rules/shared-ui-i18n.mdc` already requires props (or `children` / `ReactNode`) and a typed `labels` object, and it points at `packages/i18n-catalog`. This repo keeps keys in each app's `i18n/originals`. Do not port the catalog package. Do not make `@podverse/ui` call `next-intl`.
- Podverse has no `.cursor/skills/i18n/SKILL.md`. `.cursor/rules/i18n-user-facing-strings.mdc` already says `@podverse/ui` stays string-free. There is no skill there that contradicts the rule.
- The function fields on MetaBoost label types (`pagesRange`, `placeholder`, `confirmDelete`) keep ICU in the app. Podverse's rule already says ICU stays in `t(...)`. That is not a missing practice.

R4 is this finding.

## Rule

`.cursor/rules/shared-ui-i18n.mdc` is a normal file in this repo, not an `llm-guidance` symlink. Edit it here. Do not edit `llm-guidance/` or `.llm/plans/active/metaboost-refresh/`.

The rule already forbids importing `next-intl` inside `@metaboost/ui`. Add the labels sentence Podverse has, using this repo's names, and keep app originals. In the Do list, after the "pass all user-visible strings" bullet, add:

- For one string, a required prop whose name ends in `Label` (for example `Tabs` `navAriaLabel`). For several strings, one required `labels` prop of an exported `<Component>Labels` type (for example `Pagination` `labels: PaginationLabels`).
- The pass-all-strings bullet also allows `children` or `ReactNode` the app already produced.
- New copy-bearing props still get keys in `apps/web` and `apps/management-web` `i18n/originals`. Also record the prop in `packages/ui/I18N-KEYS.md`.

In Do not, add: an internal `throw new Error(...)` for developer misuse is fine.

In the review checklist, add: layout primitives follow the same rule. No baked-in copy. Apps pass localized strings.

Do not mention `packages/i18n-catalog`, `CursorPagination`, or `CopyToClipboardButton`.

## Skill

`.cursor/skills/i18n/SKILL.md` is repo-only. Edit it in this repo. Leave the three-tier layout, the commands, the locale table, and the workflow section as they are.

Replace step 4 under "Adding or changing keys" with: in app code, `useTranslations('auth')` then `t('login.title')`. When `@metaboost/ui` shows the string, the app calls `useTranslations` or `getTranslations` and passes the string as a prop. The package does not call `useTranslations`.

Replace the UI package bullet under "Key conventions" with: `@metaboost/ui` does not import `next-intl`. Apps pass every user-visible string as props. One string is a `Label` prop. Several strings are one `labels` object. Keys stay in each app's `i18n/originals` (`ui.*`, `buckets.*`, `common.*`, `errors.*`). The prop-to-key map is `packages/ui/I18N-KEYS.md`. A new shared string is a key in each app that renders it, plus a line in that file. Do not add `packages/i18n-catalog`.

Checklist:

- The `@metaboost/ui` item: add the key to each app that renders the string, and record the prop in `packages/ui/I18N-KEYS.md`.
- The `useTranslations` item: apps call `useTranslations`. Shared components receive the result as props. Do not import `next-intl` from `packages/ui`.

## Full doc

`docs/localization/I18N.md` repeats the old skill sentences. The skill's "Full doc" row points here, so those two sentences change with the skill.

- The numbered step that says `useTranslations('ui')` then `t('auth.login.email')` for UI package keys: same replacement as skill step 4. Do not keep `auth.login.email` as the example of a package call.
- The "UI package" bullet: same replacement as the skill's UI package bullet. Keep the link to `packages/ui/I18N-KEYS.md`.

Under Storybook, replace the sentence about hardcoded or default text with: stories pass English literals and do not mount a translation provider.

Leave the rest of `I18N.md` (commands, locale detection, backend, generating translations).

## Package overview

`packages/ui/PACKAGES-UI.md`, Hooks section: delete the `useAuthValidation` bullet. Leave `useDeleteModal` and `useTableFilterState`. Do not put `useAuthValidation` back on the export list. Plan 42 already removed it from `AGENTS.md`. Do not edit `AGENTS.md`.

Add this section after the Hooks section:

```markdown
## Copy

Shared components do not import `next-intl`. Apps and Storybook pass user-visible strings as props. Prop names and catalog keys are in `I18N-KEYS.md`. The rule is `.cursor/rules/shared-ui-i18n.mdc`.

`validateEmailWithT`, `validatePasswordWithT`, and `AuthValidationTranslations` stay exported from `@metaboost/ui`. They do not read a catalog. Web calls them from `apps/web/src/lib/useAuthValidation.ts`.
```

Do not edit `packages/ui/src/components/form/PACKAGES-UI-SRC-COMPONENTS-FORM.md`. Plan 43 owns that file.

## I18N-KEYS.md

Rewrite `packages/ui/I18N-KEYS.md`. The opening must not say components call `useTranslations('ui')`.

Paste this opening:

`@metaboost/ui` does not import `next-intl`. Apps pass strings as props. Keys stay on their current paths in `apps/web` and `apps/management-web` `i18n/originals`.

When you fill a gloss, copy the en-US value from `apps/web/i18n/originals/en-US.json`. Do not retype a gloss from memory. Do not rename a key. Do not delete a key from JSON because this file stops treating it as a package prop. Do not put those instructions into the doc.

For each row, name the prop field and the key. Copy the en-US value as the gloss. Where the two apps differ, say so.

One string, no labels type:

- `LoadingSpinner` `ariaLabel`, and `NavigationProvider` `loadingAriaLabel`: `ui.loadingSpinner.ariaLabel`.
- `Modal` `closeAriaLabel`, required together with `onClose`. `modalCloseProps(onClose, closeAriaLabel)` is the helper when `onClose` may be omitted. Key: `ui.modal.ariaClose`.
- `Tabs` `navAriaLabel`: `ui.tabs.navAriaLabel`. There is no `TabsLabels` type.
- `FormLinks` `separatorLabel`: `ui.formLinks.separator`.

`labels` objects, exported from the component `index.ts` and from `packages/ui/src/index.ts`:

- `ThemeSelectorLabels`: `light`, `dark`, `dracula`, `groupAriaLabel` from `ui.themeSelector`. Optional `label` is the caller's own string (`settings.theme` on the settings pages), not a `ui.themeSelector` key. `aria-label` is `label ?? labels.groupAriaLabel`.
- `NavBarLabels`: `logout`, `logIn`, `userMenuAria` from `ui.header`. `emptyUserLabel` is `ui.header.emptyUserLabel`. Plan 22 adds that key in both apps and both locales. The value is U+2014 EM DASH.
- `RateLimitModalLabels`: `title`, `body`, and `closeAriaLabel`, all plain strings. `title` is `ui.rateLimitModal.title`. `body` is the finished sentence the caller builds from `retryAfterSeconds` with `ui.rateLimitModal.bodyWithTime`, `bodyFallback`, `timeMinutes`, and `timeSeconds`, using `rateLimitRetryDuration` in `packages/helpers/src/time/rateLimitRetryDuration.ts`. `closeAriaLabel` is `ui.modal.ariaClose`. The modal does not take `retryAfterSeconds` and does not choose minutes or seconds. Web: `apps/web/src/lib/useRateLimitModalLabels.ts` takes `retryAfterSeconds`. Management login builds the same three strings on the page.
- `ConfirmDeleteModalLabels`: `message` (the caller already formatted it, including the empty-name fallback), `cancel`, `delete`, `closeAriaLabel` (`ui.modal.ariaClose`). There is no `displayName` and no `translationKeyPrefix`. Callers keep the `common.confirmDelete*` prefixes they already use. Web user-delete screens use `apps/web/src/lib/useConfirmDeleteUserLabels.ts`.
- `GoToPageModalLabels`: `title`, `pageLabel`, `submitLabel`, `closeLabel`, `pagesRange(totalPages)`, `pagesRangeSingle`, `pageBetween(totalPages)`, `placeholder(max)` from `ui.pagination.goToPageModal`. `closeAriaLabel` is `ui.modal.ariaClose`. `closeLabel` is the visible Close button. `closeAriaLabel` is the Modal control.
- `PaginationLabels`: `goToPage`, `ariaPagination`, `ariaFirstPage`, `ariaPreviousPage`, `ariaNextPage`, `ariaLastPage`, `pagesRangeOf(max)` from `ui.pagination`, plus `goToPageModal`. Callers pass `goToPageModal` through. Do not list `previous` or `next` as fields. Hooks: `apps/web/src/lib/usePaginationLabels.ts` and `apps/management-web/src/lib/client/usePaginationLabels.ts`. Both read `ui.pagination`, not `common.pagination`.
- `MessageCardLabels`: `anonymousLabel` (`buckets.anonymous`), `miniBreadcrumbAriaLabel` (`buckets.messages`), `messageMenuAriaLabel` (`buckets.messageMenuAriaLabel`), `detailsOpenLabel` (`buckets.messageDetails.show`), `detailsCloseLabel` (`buckets.messageDetails.hide`).
- `BucketMessageListLabels`: `emptyMessage`, `deleteLabel` (`buckets.delete`), `blockSenderLabel` (`buckets.blockSender`), `card` (`MessageCardLabels`). Web empty sentence is `buckets.noMessagesYet`. Management empty sentence is `common.bucketDetail.noMessagesYet`. Each app builds the object once in `BucketDetailPage`. There is no hook. Plan 30 adds `buckets.anonymous`, `buckets.messageDetails.show`, `buckets.messageDetails.hide`, and `buckets.blockSender` to management-web only.
- `PasswordStrengthMeterLabels`: `requireLength`, `requireMix`, `tooShort`, `weak`, `fair`, `good`, `strong` from `ui.passwordStrength`. The caller formats `requireLength` with `PASSWORD_MIN_LENGTH`. Hooks: `apps/web/src/lib/usePasswordStrengthLabels.ts` and `apps/management-web/src/lib/usePasswordStrengthLabels.ts`. `ui.passwordStrength.hint` is not a meter field. Web `apps/web/src/lib/useAuthValidation.ts` reads it.
- `LoginFormLabels` plus `separatorLabel`: `title`, `password`, `placeholderPassword`, `submit`, `signUp`, `forgotPassword` from `ui.auth.login`. `identifierLabel` and `identifierPlaceholder` differ by app. Web (`apps/web/src/lib/useLoginFormLabels.ts`) uses `emailOrUsername` and `placeholderEmailOrUsername`. Management login uses `username` and `placeholderUsername`. `LoginIdentifierType` is gone.
- `SignupFormLabels` plus `separatorLabel` and `passwordStrengthLabels`: `title`, `email`, `placeholderEmail`, `username`, `placeholderUsername`, `displayName`, `placeholderDisplayName`, `password`, `placeholderPassword`, `confirmPassword`, `submit`, `logIn`, `prefix` from `ui.auth.signup`.
- `ForgotPasswordFormLabels` plus `separatorLabel`: `title`, `email`, `placeholderEmail`, `submit`, `successTitle`, `successMessage`, `backToLogin` from `ui.auth.forgotPassword`.
- `ResetPasswordFormLabels` plus `separatorLabel` and `passwordStrengthLabels`: `title`, `token`, `tokenPlaceholder`, `newPassword`, `placeholderPassword`, `confirmPassword`, `submit`, `backToLogin` from `ui.auth.resetPassword`.
- `TableFilterBarLabels`: `placeholder`, `filterColumnsLabel`, `funnelButtonLabel` from `ui.tableFilterBar`.
- `TableWithFilterLabels`: `filterBar` (`TableFilterBarLabels`), `emptyCell` (`ui.table.emptyCell`, U+2014, added by plan 51 in both apps and both locales), `pagination` (`PaginationLabels`, passed through). Hooks: `apps/management-web/src/lib/client/useTableWithFilterLabels.ts` (plan 51) and `apps/web/src/lib/useTableWithFilterLabels.ts` (plan 52). Both call `usePaginationLabels()`.
- `ResourceTableWithFilterLabels` extends `TableWithFilterLabels` with `add`, `actions`, optional `view`, `edit`, `delete`, `deleteFailed`, and `confirmDelete: (displayName: string) => ConfirmDeleteModalLabels`. `pagination` is always on the object. `message` is the finished sentence from the confirm-delete type, including the empty-name fallback. Add, actions, view, edit, and delete stay the `common.*Table` strings each wrapper already selects. `deleteFailed` is `errors.deleteFailed`. There is no `translationKeyPrefix`.

`ui.validation.*` (`emailRequired`, `invalidEmail`, `fieldRequired`, `defaultPasswordLabel`, `passwordMinLength`, `passwordMaxLength`) and `ui.passwordStrength.hint` are read by `apps/web/src/lib/useAuthValidation.ts`, not by a component in `@metaboost/ui`. Say that. The package still exports `validateEmailWithT`, `validatePasswordWithT`, and `AuthValidationTranslations`.

Keys that stay in the catalogs and are not package props. List them so a later edit does not wire them back in. Do not delete them from JSON.

- `ui.auth.login.email`, `ui.auth.login.placeholderEmail`
- `ui.pagination.previous`, `ui.pagination.next`
- `ui.themeSelector.useThemeAriaLabel`
- `common.tableFilter` (live filter keys are `ui.tableFilterBar`)

`FilterTablePageLayout` has no strings of its own. Do not give it a labels type.

## Leave alone

Do not edit `packages/ui/package.json` or `package-lock.json`. Plan 60 does that, and the two plans share no files. Do not edit `../podverse`. Do not edit `.llm/plans/active/metaboost-refresh/`.
