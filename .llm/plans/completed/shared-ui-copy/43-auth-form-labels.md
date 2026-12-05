**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R25, R26, R27, R28, R5, R6, R8, R9, R10

## Runs after

42

## Files

- packages/ui/src/components/form/AuthForms/LoginForm/LoginForm.tsx
- packages/ui/src/components/form/AuthForms/LoginForm/LoginForm.stories.tsx
- packages/ui/src/components/form/AuthForms/LoginForm/index.ts
- packages/ui/src/components/form/AuthForms/SignupForm/SignupForm.tsx
- packages/ui/src/components/form/AuthForms/SignupForm/SignupForm.stories.tsx
- packages/ui/src/components/form/AuthForms/SignupForm/index.ts
- packages/ui/src/components/form/AuthForms/ResetPasswordForm/ResetPasswordForm.tsx
- packages/ui/src/components/form/AuthForms/ResetPasswordForm/ResetPasswordForm.stories.tsx
- packages/ui/src/components/form/AuthForms/ResetPasswordForm/index.ts
- packages/ui/src/components/form/AuthForms/ForgotPasswordForm/ForgotPasswordForm.tsx
- packages/ui/src/components/form/AuthForms/ForgotPasswordForm/ForgotPasswordForm.stories.tsx
- packages/ui/src/components/form/AuthForms/ForgotPasswordForm/index.ts
- packages/ui/src/components/form/AuthForms/index.ts
- packages/ui/src/index.ts
- packages/ui/src/components/form/PACKAGES-UI-SRC-COMPONENTS-FORM.md
- apps/web/src/lib/useLoginFormLabels.ts
- apps/web/src/app/(auth)/login/page.tsx
- apps/web/src/app/(auth)/signup/page.tsx
- apps/web/src/app/(auth)/forgot-password/page.tsx
- apps/web/src/app/(auth)/reset-password/page.tsx
- apps/web/src/app/(main)/invite/[token]/InvitePageClient.tsx
- apps/management-web/src/app/(auth)/login/page.tsx

## Tests

none

Visible copy stays on the keys listed below. Existing specs already open these screens: `apps/web/e2e/login-unauthenticated.spec.ts` and its signup-enabled and admin-only-email twins, `apps/web/e2e/signup-unauthenticated.spec.ts` and its twins, `apps/web/e2e/forgot-password-unauthenticated.spec.ts` and its twins, `apps/web/e2e/reset-password-unauthenticated.spec.ts` and its twins, `apps/web/e2e/invite-unauthenticated.spec.ts`, `apps/management-web/e2e/login-unauthenticated.spec.ts`. Do not add a spec and do not change assertion text.

## Release scratchpad

none

## Issue

none

## Steps

Plans 40–42 left `useTranslations` inside the four forms: each form's `ui.auth.*` namespace, plus `ui.formLinks` (plan 40), plus `ui.passwordStrength` inside `SignupForm` and `ResetPasswordForm` (plan 41). Delete every `useTranslations` call and the `next-intl` import from the four form files. Delete the `use client` directive from each form file. They no longer call a hook.

Pass nested copy through. Do not rebuild it:

- `separatorLabel: string` goes to `FormLinks` as `separatorLabel`. `FormLinks` has no labels type.
- `passwordStrengthLabels: PasswordStrengthMeterLabels` goes to `PasswordStrengthMeter` as `labels`. Import the type with `import type` from `../../PasswordStrengthMeter/index`. Signup and Reset only.

`LoginIdentifierType` only chose copy (`emailOrUsername` vs `usernameOnly`). Delete the type, the prop, and its export from `LoginForm.tsx`, `LoginForm/index.ts`, and `AuthForms/index.ts`. Nothing outside `packages/ui` imports it. The root `packages/ui/src/index.ts` does not export it. Callers pass `identifierLabel` and `identifierPlaceholder` already resolved. Web uses `emailOrUsername` / `placeholderEmailOrUsername`. Management login uses `username` / `placeholderUsername`. Those are the keys the form reads today, so the visible strings stay the same.

Link text stays on the labels object. The form still decides whether to render a link from `signupHref` / `forgotPasswordHref` / `loginHref`. The label strings are required even when that page omits the href (management login renders no links). Do not make them optional.

Keys stay on `ui.auth.login`, `ui.auth.signup`, `ui.auth.forgotPassword`, and `ui.auth.resetPassword`. Do not switch a form to the top-level `auth.*` object. Web login's `useTranslations('auth')` stays for `checkEmailVerification` only. Do not edit originals. Do not edit `I18N-KEYS.md` or `PACKAGES-UI.md`.

`packages/ui/src/index.ts` is shared with areas A–E. Add the four labels types to the existing AuthForms type export. Do not remove `PasswordStrengthMeterLabels` or the validation exports.

These pages are shared with area A (`RateLimitModal`, and invite plus the auth pages). `signup`, `forgot-password`, `reset-password`, and the validation import on those pages were updated by plan 42 (`useAuthValidation` from `apps/web/src/lib/useAuthValidation.ts`). Keep that import. Do not import `useAuthValidation` from `@metaboost/ui`. Change only form props, the translations that feed them, and the confirm-password `t(...)` calls noted below.

`set-password/page.tsx` does not render these forms. Do not edit it. It already passes `separatorLabel` and meter `labels`.

### Labels types

Export each type from the component file, the component `index.ts`, `AuthForms/index.ts`, and `packages/ui/src/index.ts`.

```tsx
export type LoginFormLabels = {
  title: string;
  identifierLabel: string;
  identifierPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  submitLabel: string;
  signUpLabel: string;
  forgotPasswordLabel: string;
};

export type SignupFormLabels = {
  title: string;
  emailLabel: string;
  emailPlaceholder: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  displayNameLabel: string;
  displayNamePlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  confirmPasswordLabel: string;
  submitLabel: string;
  logInLabel: string;
  prefix: string;
};

export type ForgotPasswordFormLabels = {
  title: string;
  emailLabel: string;
  emailPlaceholder: string;
  submitLabel: string;
  successTitle: string;
  successMessage: string;
  backToLoginLabel: string;
};

export type ResetPasswordFormLabels = {
  title: string;
  tokenLabel: string;
  tokenPlaceholder: string;
  newPasswordLabel: string;
  passwordPlaceholder: string;
  confirmPasswordLabel: string;
  submitLabel: string;
  backToLoginLabel: string;
};
```

One `passwordPlaceholder` covers both password inputs. Both inputs use `placeholderPassword` today.

Add to props:

- Every form: `labels` of that form's labels type, and `separatorLabel: string`.
- `SignupForm` and `ResetPasswordForm`: `passwordStrengthLabels: PasswordStrengthMeterLabels`.

Wire-up, same structure as now:

- `Form` `title={labels.title}`. Inputs use the matching `*Label` and `*Placeholder`. Submit button text is `labels.submitLabel`.
- `LoginForm` identifier input: `labels.identifierLabel`, `labels.identifierPlaceholder`, `autoComplete="username"`. Password input: `labels.passwordLabel`, `labels.passwordPlaceholder`, `autoComplete="current-password"`. Link items: `labels.signUpLabel` when `signupHref` is set, `labels.forgotPasswordLabel` when `forgotPasswordHref` is set. Pass `separatorLabel` into `FormLinks`.
- `SignupForm` password inputs keep `autoComplete="new-password"`. Both placeholders are `labels.passwordPlaceholder`. `FormLinks` `prefix={labels.prefix}` and the link text is `labels.logInLabel`. Meter `labels={passwordStrengthLabels}`.
- `ResetPasswordForm` token input uses `labels.tokenLabel` and `labels.tokenPlaceholder`. New password uses `labels.newPasswordLabel`. Confirm uses `labels.confirmPasswordLabel`. Both placeholders are `labels.passwordPlaceholder`. Link text is `labels.backToLoginLabel`. Meter `labels={passwordStrengthLabels}`.
- `ForgotPasswordForm` success branch: `SectionWithHeading` title `labels.successTitle`, `Text` `labels.successMessage`, link `labels.backToLoginLabel`. Form branch: email field, submit `labels.submitLabel`, link `labels.backToLoginLabel`. Both `FormLinks` get `separatorLabel`.

Keep `LinkComponent`, href props, error props, `loading`, `isPasswordValid` on the signup and reset submit buttons, and `success` on the forgot form.

### Web login labels hook

`LoginForm` is built with the same web strings in two places (login page and invite). One hook, in `apps/web/src/lib/useLoginFormLabels.ts`:

```tsx
'use client';

import { useTranslations } from 'next-intl';

import type { LoginFormLabels } from '@metaboost/ui';

export function useLoginFormLabels(): {
  labels: LoginFormLabels;
  separatorLabel: string;
} {
  const t = useTranslations('ui.auth.login');
  const tLinks = useTranslations('ui.formLinks');
  return {
    separatorLabel: tLinks('separator'),
    labels: {
      title: t('title'),
      identifierLabel: t('emailOrUsername'),
      identifierPlaceholder: t('placeholderEmailOrUsername'),
      passwordLabel: t('password'),
      passwordPlaceholder: t('placeholderPassword'),
      submitLabel: t('submit'),
      signUpLabel: t('signUp'),
      forgotPasswordLabel: t('forgotPassword'),
    },
  };
}
```

Use it on:

- `apps/web/src/app/(auth)/login/page.tsx` — spread nothing over `RateLimitModal`. Pass `labels` and `separatorLabel` into `LoginForm`. Leave `signupHref` and `forgotPasswordHref` conditional. Leave `tAuth('checkEmailVerification')`.
- `apps/web/src/app/(main)/invite/[token]/InvitePageClient.tsx` — the `LoginForm` in the logged-out branch (`signupHref={ROUTES.SIGNUP}`, `forgotPasswordHref={ROUTES.FORGOT_PASSWORD}`). Leave `RateLimitModal` and the `invite` translations.

### Other pages

Management login is the only management caller, so no hook. `apps/management-web/src/app/(auth)/login/page.tsx`:

```tsx
const tLogin = useTranslations('ui.auth.login');
const tFormLinks = useTranslations('ui.formLinks');
```

Pass `separatorLabel={tFormLinks('separator')}` and `labels` with `identifierLabel: tLogin('username')`, `identifierPlaceholder: tLogin('placeholderUsername')`, and the other fields from `tLogin` using the `LoginFormLabels` map above (`title`, `password`, `placeholderPassword`, `submit`, `signUp`, `forgotPassword`). Delete `identifierType="usernameOnly"`. Leave `RateLimitModal`. Do not pass `signupHref` or `forgotPasswordHref`.

Signup page, `useTranslations('ui.auth.signup')` is already `tSignup`. Add `useTranslations('ui.formLinks')` and `usePasswordStrengthLabels` from `../../../lib/usePasswordStrengthLabels`. Pass `labels` from `tSignup` (`title`, `email`, `placeholderEmail`, `username`, `placeholderUsername`, `displayName`, `placeholderDisplayName`, `password`, `placeholderPassword`, `confirmPassword`, `submit`, `logIn`, `prefix`), `separatorLabel`, and `passwordStrengthLabels`. The confirm-password check currently calls `tUi('auth.signup.confirmPassword')`. Call `tSignup('confirmPassword')` instead. If `tUi` has no other use, delete it. Keep `useAuthValidation` from `../../../lib/useAuthValidation`.

Forgot-password page. Add `useTranslations('ui.auth.forgotPassword')` and `useTranslations('ui.formLinks')`. Pass `labels` (`title`, `email`, `placeholderEmail`, `submit`, `successTitle`, `successMessage`, `backToLogin`) and `separatorLabel`. Keep `useAuthValidation` from the app lib.

Reset-password page. Add `useTranslations('ui.auth.resetPassword')` as `tReset` and `useTranslations('ui.formLinks')`. Pass `labels` (`title`, `token`, `tokenPlaceholder`, `newPassword`, `placeholderPassword`, `confirmPassword`, `submit`, `backToLogin`), `separatorLabel`, and `passwordStrengthLabels` from `usePasswordStrengthLabels`. The confirm check currently calls `tUi('auth.resetPassword.confirmPassword')`. Call `tReset('confirmPassword')` instead and delete `tUi` if it is unused. Keep `useAuthValidation` from the app lib.

`prefix` is the catalog value, including the trailing space in `Already have an account? `. Do not trim it in the component or the page.

### Stories

No `NextIntlClientProvider`. One module-level labels constant and `const separatorLabel = ' • '` per file. Pass them from every story render. English literals are the `en-US` values:

Login (`LoginFormLabels`): title `Log in`, identifierLabel `Email or username`, identifierPlaceholder `you@example.com or username`, passwordLabel `Password`, passwordPlaceholder `••••••••`, submitLabel `Log in`, signUpLabel `Sign up`, forgotPasswordLabel `Forgot password?`.

Signup: title `Sign up`, emailLabel `Email`, emailPlaceholder `you@example.com`, usernameLabel `Username`, usernamePlaceholder `johndoe`, displayNameLabel `Display name (optional)`, displayNamePlaceholder `Your name`, passwordLabel `Password`, passwordPlaceholder `••••••••`, confirmPasswordLabel `Confirm password`, submitLabel `Sign up`, logInLabel `Log in`, prefix `Already have an account? ` (trailing space). `passwordStrengthLabels` is the same object plan 41 put on the meter stories (`requireLength` is `At least 8 characters`).

Forgot: title `Forgot password`, emailLabel `Email`, emailPlaceholder `you@example.com`, submitLabel `Send reset link`, successTitle `Check your email`, successMessage `If an account exists for that email, we sent a reset link.`, backToLoginLabel `Back to log in`.

Reset: title `Reset password`, tokenLabel `Reset token`, tokenPlaceholder `Paste the token from your email`, newPasswordLabel `New password`, passwordPlaceholder `••••••••`, confirmPasswordLabel `Confirm new password`, submitLabel `Reset password`, backToLoginLabel `Back to log in`, plus the same `passwordStrengthLabels` object.

Leave the stories' existing error literals (`Invalid email format`, and the rest) as they are. Those are story fixtures, not catalog keys.

### Form doc

Add this section at the end of `packages/ui/src/components/form/PACKAGES-UI-SRC-COMPONENTS-FORM.md`. This file belongs to area D. Do not edit `packages/ui/PACKAGES-UI.md`.

```markdown
## Copy

Auth forms, FormLinks, and PasswordStrengthMeter take user-visible strings as props. They do not call `useTranslations`.

- **FormLinks** — required `separatorLabel`.
- **PasswordStrengthMeter** — required `labels: PasswordStrengthMeterLabels`. `requireLength` is already formatted.
- **LoginForm** — required `labels: LoginFormLabels` and `separatorLabel`. The caller passes `identifierLabel` and `identifierPlaceholder`.
- **SignupForm** — `labels: SignupFormLabels`, `separatorLabel`, and `passwordStrengthLabels`.
- **ResetPasswordForm** — `labels: ResetPasswordFormLabels`, `separatorLabel`, and `passwordStrengthLabels`.
- **ForgotPasswordForm** — `labels: ForgotPasswordFormLabels` and `separatorLabel`.
```
