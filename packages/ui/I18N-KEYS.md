# UI package i18n keys

`@metaboost/ui` does not import `next-intl`. Apps pass strings as props. Keys stay on their
current paths in `apps/web` and `apps/management-web` `i18n/originals`.

Glosses below are the en-US values. When the two apps differ, the row says so. Each `Labels`
type is exported from the component `index.ts` and from `packages/ui/src/index.ts`.

## One string, no labels type

- `LoadingSpinner` `ariaLabel`, and `NavigationProvider` `loadingAriaLabel`:
  `ui.loadingSpinner.ariaLabel` — "Loading". `NavigationLoadingOverlay` takes `ariaLabel` and
  receives `loadingAriaLabel`.
- `Modal` `closeAriaLabel`, required together with `onClose`.
  `modalCloseProps(onClose, closeAriaLabel)` is the helper when `onClose` may be omitted. Key:
  `ui.modal.ariaClose` — "Close".
- `Tabs` `navAriaLabel`: `ui.tabs.navAriaLabel` — "Section navigation". There is no `TabsLabels`
  type. `BucketSettingsTabs` takes the same `navAriaLabel` and passes it to `Tabs`.
- `FormLinks` `separatorLabel`: `ui.formLinks.separator` — " • " (space, bullet, space).

## `labels` objects

- `ThemeSelectorLabels`: `graphite` "Graphite", `graphite-light` "Graphite Light", `dracula`
  "Dracula", `groupAriaLabel` "Theme", from `ui.themeSelector`. Optional `label` is the caller's
  own string (`settings.theme` "Theme" on the settings pages), not a `ui.themeSelector` key.
  `aria-label` is `label ?? labels.groupAriaLabel`.
- `NavBarLabels`: `logout` "Logout" and `logIn` "Log in" from `common`. `userMenuAria` "User menu"
  from `ui.header`. `emptyUserLabel` is `ui.header.emptyUserLabel`. The value is "—" (U+2014 EM
  DASH).
- `RateLimitModalLabels`: `title`, `body`, and `closeAriaLabel`, all plain strings. `title` is
  `ui.rateLimitModal.title` — "Too many attempts". `body` is the finished sentence the caller
  builds from `retryAfterSeconds` with `ui.rateLimitModal.bodyWithTime` ("You can try again in
  {time}."), `bodyFallback` ("You can try again in a few minutes."), `timeMinutes`
  ("{count, plural, one {# minute} other {# minutes}}"), and `timeSeconds`
  ("{count, plural, one {# second} other {# seconds}}"), using `rateLimitRetryDuration` in
  `packages/helpers/src/time/rateLimitRetryDuration.ts`. `closeAriaLabel` is `ui.modal.ariaClose`
  — "Close". The modal does not take `retryAfterSeconds` and does not choose minutes or seconds.
  Web: `apps/web/src/lib/useRateLimitModalLabels.ts` takes `retryAfterSeconds`. Management login
  builds the same three strings on the page.
- `ConfirmDeleteModalLabels`: `message` (the caller already formatted it, including the empty-name
  fallback), `cancel` (`common.cancel` — "Cancel"), `delete` (`common.delete` — "Delete", except
  web user-delete which uses `common.confirmDeleteUser.delete` — "Delete my account"),
  `closeAriaLabel` (`ui.modal.ariaClose` — "Close"). There is no `displayName` and no
  `translationKeyPrefix`. Callers keep the `common.confirmDelete*` prefixes they already use
  (`confirmDeleteUser`, `confirmDeleteBucket`, `confirmDeleteAdmin`, `confirmDeleteTermsVersion`)
  for `message` and the empty-name fallback. Web user-delete screens use
  `apps/web/src/lib/useConfirmDeleteUserLabels.ts`.
- `GoToPageModalLabels`: `title` "Go to page" from `ui.pagination.goToPage`. `pageLabel` "Page",
  `submitLabel` "Go", `closeLabel` "Close", `pagesRange(totalPages)` "Pages 1 to {totalPages}",
  `pagesRangeSingle` "Pages 1 to 1", `pageBetween(totalPages)` "Enter a page between 1 and
  {totalPages}", `placeholder(max)` "1–{max}", from `ui.pagination.goToPageModal`.
  `closeAriaLabel` is `ui.modal.ariaClose` — "Close". `closeLabel` is the visible Close button.
  `closeAriaLabel` is the Modal control.
- `PaginationLabels`: `goToPage` "Go to page", `ariaPagination` "Pagination", `ariaFirstPage`
  "First page", `ariaPreviousPage` "Previous page", `ariaNextPage` "Next page", `ariaLastPage`
  "Last page", `pagesRangeOf(max)` "Pages 1 to {max} of 500+", from `ui.pagination`, plus
  `goToPageModal`. Callers pass `goToPageModal` through. Do not list `previous` or `next` as
  fields. Hooks: `apps/web/src/lib/usePaginationLabels.ts` and
  `apps/management-web/src/lib/client/usePaginationLabels.ts`. Both read `ui.pagination`, not
  `common.pagination`.
- `MessageCardLabels`: `anonymousLabel` (`buckets.anonymous` — "Anonymous"),
  `miniBreadcrumbAriaLabel` (`buckets.messages` — "Messages"), `messageMenuAriaLabel`
  (`buckets.messageMenuAriaLabel` — "Open message actions menu"), `detailsOpenLabel`
  (`buckets.messageDetails.show` — "Show details"), `detailsCloseLabel`
  (`buckets.messageDetails.hide` — "Hide details").
- `BucketMessageListLabels`: `emptyMessage`, `deleteLabel` (`common.delete` — "Delete"),
  `blockSenderLabel` (`buckets.blockSender` — "Block sender"), `card` (`MessageCardLabels`). Both
  apps use `buckets.noMessagesYet` — "No messages yet." Each app builds the object once on the
  bucket detail page (`apps/web/src/app/(main)/bucket/[id]/page.tsx` and
  `apps/management-web/src/app/(main)/bucket/[id]/page.tsx`). There is no hook. Management-web
  also has `buckets.anonymous`, `buckets.messageDetails.show`, `buckets.messageDetails.hide`, and
  `buckets.blockSender`.
- `PasswordStrengthMeterLabels`: `requireLength` "At least {count} characters", `requireMix`
  "Mix of letters, numbers, and symbols", `tooShort` "Too short", `weak` "Weak", `fair` "Fair",
  `good` "Good", `strong` "Strong", from `ui.passwordStrength`. The caller formats
  `requireLength` with `PASSWORD_MIN_LENGTH`. Hooks: `apps/web/src/lib/usePasswordStrengthLabels.ts`
  and `apps/management-web/src/lib/usePasswordStrengthLabels.ts`. `ui.passwordStrength.hint` is
  not a meter field. Web `apps/web/src/lib/useAuthValidation.ts` reads it.
- `LoginFormLabels` plus `separatorLabel`: `title` and `submitLabel` (`common.logIn` — "Log in"),
  `passwordLabel` (`common.password` — "Password"), `passwordPlaceholder`
  (`common.placeholderPassword` — "••••••••"), `signUpLabel` (`common.signUp` — "Sign up"),
  `forgotPasswordLabel` (`ui.auth.login.forgotPassword` — "Forgot password?").
  `identifierLabel` and `identifierPlaceholder` differ by app. Web
  (`apps/web/src/lib/useLoginFormLabels.ts`) uses `ui.auth.login.emailOrUsername` ("Email or
  username") and `placeholderEmailOrUsername` ("you@example.com or username"). Management login
  uses `common.username` ("Username") and `ui.auth.login.placeholderUsername` ("username").
  `LoginIdentifierType` is gone. `separatorLabel` is `ui.formLinks.separator`.
- `SignupFormLabels` plus `separatorLabel` and `passwordStrengthLabels`: `title` and
  `submitLabel` (`common.signUp` — "Sign up"), `emailLabel` (`common.email` — "Email"),
  `emailPlaceholder` (`common.placeholderEmail` — "you@example.com"), `usernameLabel`
  (`common.username` — "Username"), `usernamePlaceholder` (`ui.auth.signup.placeholderUsername`
  — "johndoe"), `displayNameLabel` (`ui.auth.signup.displayName` — "Display name (optional)"),
  `displayNamePlaceholder` (`common.placeholderDisplayName` — "Your name"), `passwordLabel`
  (`common.password` — "Password"), `passwordPlaceholder` (`common.placeholderPassword` —
  "••••••••"), `confirmPasswordLabel` (`ui.auth.signup.confirmPassword` — "Confirm password"),
  `logInLabel` (`common.logIn` — "Log in"), `prefix` (`ui.auth.signup.prefix` — "Already have an
  account? ", trailing space). Web is the app that renders this form.
- `ForgotPasswordFormLabels` plus `separatorLabel`: `title` (`ui.auth.forgotPassword.title` —
  "Forgot password"), `emailLabel` (`common.email` — "Email"), `emailPlaceholder`
  (`common.placeholderEmail` — "you@example.com"), `submitLabel`
  (`ui.auth.forgotPassword.submit` — "Send reset link"), `successTitle`
  (`ui.auth.forgotPassword.successTitle` — "Check your email"), `successMessage`
  (`ui.auth.forgotPassword.successMessage` — "If an account exists for that email, we sent a
  reset link."), `backToLoginLabel` (`common.backToLogin` — "Back to log in").
- `ResetPasswordFormLabels` plus `separatorLabel` and `passwordStrengthLabels`: `title` and
  `submitLabel` (`common.resetPassword` — "Reset password"), `tokenLabel`
  (`ui.auth.resetPassword.token` — "Reset token"), `tokenPlaceholder`
  (`ui.auth.resetPassword.tokenPlaceholder` — "Paste the token from your email"),
  `newPasswordLabel` (`common.newPassword` — "New password"), `passwordPlaceholder`
  (`common.placeholderPassword` — "••••••••"), `confirmPasswordLabel`
  (`common.confirmNewPassword` — "Confirm new password"), `backToLoginLabel`
  (`common.backToLogin` — "Back to log in").
- `TableFilterBarLabels`: `placeholder` "Filter…", `filterColumnsLabel` "Search in columns",
  `funnelButtonLabel` "Choose columns to search", from `ui.tableFilterBar`.
- `TableWithFilterLabels`: `filterBar` (`TableFilterBarLabels`), `emptyCell`
  (`ui.table.emptyCell` — "—", U+2014 EM DASH), `pagination` (`PaginationLabels`, passed
  through). Hooks: `apps/management-web/src/lib/client/useTableWithFilterLabels.ts` and
  `apps/web/src/lib/useTableWithFilterLabels.ts`. Both call `usePaginationLabels()`.
- `ResourceTableWithFilterLabels` extends `TableWithFilterLabels` with `add`, `actions`, optional
  `view`, required `edit` and `delete`, `deleteFailed`, and
  `confirmDelete: (displayName: string) => ConfirmDeleteModalLabels`. `pagination` is always on
  the object. `message` is the finished sentence from the confirm-delete type, including the
  empty-name fallback. Actions, view, edit, and delete are `common.actions`, `common.view`,
  `common.edit`, and `common.delete`. Add stays the resource-specific `common.add*` string each
  wrapper already selects. `deleteFailed` is `errors.deleteFailed` — "Delete failed". There is no
  `translationKeyPrefix`.

## Not a component prop

`ui.validation.*` and `ui.passwordStrength.hint` are read by
`apps/web/src/lib/useAuthValidation.ts`, not by a component in `@metaboost/ui`. The package still
exports `validateEmailWithT`,
`validatePasswordWithT`, and `AuthValidationTranslations`.

- `emailRequired` — "Email is required"
- `invalidEmail` — "Enter a valid email address"
- `fieldRequired` — "{field} is required"
- `defaultPasswordLabel` — `common.password` ("Password")
- `passwordMinLength` — "Password must be at least {count} characters"
- `passwordMaxLength` — "Password must be no more than {count} characters"
- `ui.passwordStrength.hint` — "Use at least {minLength} characters and include a mix of
  letters, numbers, and symbols"

## Keys that stay in the catalogs and are not package props

These stay in the JSON. A later edit should not wire them back in as package props.

- `ui.pagination.previous` — "Previous"
- `ui.pagination.next` — "Next"
- `ui.themeSelector.useThemeAriaLabel` — "Use {theme} theme"
- `common.tableFilter` (management-web only). Live filter keys are `ui.tableFilterBar`. Web does
  not have `common.tableFilter`.
- Management-web keeps unused `ui.auth.signup`, `ui.auth.forgotPassword`, and
  `ui.auth.resetPassword` keys whose paths still match web. Web does not have
  `ui.auth.login.placeholderUsername`.

`FilterTablePageLayout` has no strings of its own. Do not give it a labels type. `title` and
`error` are content the app already produced.
