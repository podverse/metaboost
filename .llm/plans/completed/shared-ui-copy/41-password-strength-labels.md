**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R29, R30, R5, R6, R8, R9, R10

## Runs after

40

## Files

- packages/ui/src/components/form/PasswordStrengthMeter/PasswordStrengthMeter.tsx
- packages/ui/src/components/form/PasswordStrengthMeter/PasswordStrengthMeter.stories.tsx
- packages/ui/src/components/form/PasswordStrengthMeter/index.ts
- packages/ui/src/index.ts
- packages/ui/src/components/form/AuthForms/SignupForm/SignupForm.tsx
- packages/ui/src/components/form/AuthForms/ResetPasswordForm/ResetPasswordForm.tsx
- apps/web/src/lib/usePasswordStrengthLabels.ts
- apps/management-web/src/lib/usePasswordStrengthLabels.ts
- apps/web/src/app/auth/set-password/page.tsx
- apps/web/src/app/(main)/settings/SettingsPageContent.tsx
- apps/management-web/src/app/(main)/settings/SettingsContent.tsx
- apps/management-web/src/components/users/UserForm.tsx
- apps/management-web/src/components/admins/AdminForm.tsx

## Tests

none

`getPasswordStrength` stays covered by `packages/helpers/src/credentials/password.test.ts`. This plan does not change that helper. Do not add a component test. Existing settings and auth Playwright specs already show the meter. Do not add a spec and do not change assertion text.

## Release scratchpad

none

## Issue

none

## Steps

Plan 40 already required `separatorLabel` on `FormLinks` and taught `SignupForm`, `ResetPasswordForm`, and `set-password/page.tsx` to pass it. Keep that prop and that `useTranslations('ui.formLinks')` call. Do not remove them here.

The meter has seven strings, so it takes one required `labels` prop. Export `PasswordStrengthMeterLabels` from `PasswordStrengthMeter.tsx`, from `PasswordStrengthMeter/index.ts`, and from `packages/ui/src/index.ts` (add it to the existing `PasswordStrengthMeterProps` type export). `packages/ui/src/index.ts` is also edited by areas A–E. Add only this type. Do not remove `useAuthValidation` (plan 42 does that).

Keys stay under `ui.passwordStrength` in both apps. Do not edit originals. Do not put `hint` on the meter. `hint` is the validation message plan 42 still reads. The meter does not render it today.

`requireLength` interpolates `{count}`. The caller knows `PASSWORD_MIN_LENGTH` from `@metaboost/helpers` (8), so the caller formats it and passes a finished string. The five strength words do not interpolate. They are string fields, and the meter picks one. Do not use a function field for them.

Shared files, change only the meter:

- `set-password/page.tsx` also has `RateLimitModal` (area A) and `FormLinks` (plan 40). Leave those props.
- `SettingsPageContent.tsx` is shared with areas A and B (nav and modal). The meter is the one inside `activeTab === 'password'`, after the new-password `Input`.
- `SettingsContent.tsx` is shared with area B. Same password-tab meter.
- `UserForm.tsx` has three meters: after `t('passwordOptional')`, after `t('newPassword')` in the password tab, and inside the `t('changePassword')` section. One hook call, the same `labels` object on all three.
- `AdminForm.tsx` has one meter, after the password `Input` (`t('password')` / `t('passwordEditHint')`).

Do not change password validation in `UserForm` or `AdminForm`. They call `validatePassword` from `@metaboost/helpers` with `common.userForm` / `common.adminForm` messages. That is a different catalog from `ui.passwordStrength`.

### Meter

```tsx
export type PasswordStrengthMeterLabels = {
  requireLength: string;
  requireMix: string;
  tooShort: string;
  weak: string;
  fair: string;
  good: string;
  strong: string;
};

export type PasswordStrengthMeterProps = {
  password: string;
  labels: PasswordStrengthMeterLabels;
};

type StrengthLabelKey = 'tooShort' | 'weak' | 'fair' | 'good' | 'strong';
```

`StrengthMeta.labelKey` becomes `StrengthLabelKey` with the same keys it uses now (`tooShort`, `weak`, `fair`, `good`, `strong`). Delete the `use client` directive and the `next-intl` import. Render `labels.requireLength`, `labels.requireMix`, and `labels[meta.labelKey]`. Keep `role="status"`, `aria-live="polite"`, `aria-hidden` on the bar, `SEGMENTS`, and the color classes. `labels` is required. No default object.

### App hook (both apps, same source)

Neither app has a `src/hooks/` directory. Both already use `src/lib/`. Create both files:

- `apps/web/src/lib/usePasswordStrengthLabels.ts`
- `apps/management-web/src/lib/usePasswordStrengthLabels.ts`

```tsx
'use client';

import { useTranslations } from 'next-intl';

import { PASSWORD_MIN_LENGTH } from '@metaboost/helpers';
import type { PasswordStrengthMeterLabels } from '@metaboost/ui';

export function usePasswordStrengthLabels(): PasswordStrengthMeterLabels {
  const t = useTranslations('ui.passwordStrength');
  return {
    requireLength: t('requireLength', { count: PASSWORD_MIN_LENGTH }),
    requireMix: t('requireMix'),
    tooShort: t('tooShort'),
    weak: t('weak'),
    fair: t('fair'),
    good: t('good'),
    strong: t('strong'),
  };
}
```

Call it once in each app caller listed above and pass `labels={passwordStrengthLabels}`. `SignupForm` and `ResetPasswordForm` live in `packages/ui` and cannot import an app hook. In those two files only, build the same object with `useTranslations('ui.passwordStrength')` and `PASSWORD_MIN_LENGTH` (already available from `@metaboost/helpers` next to `isPasswordValid`) and pass it to `PasswordStrengthMeter`. Keep their existing `useTranslations('ui.auth.signup')` / `useTranslations('ui.auth.resetPassword')` calls. Plan 43 deletes the in-form copies and passes the app hook result in instead.

### Stories

Delete `NextIntlClientProvider`, the `messages` object, and the `next-intl` import from `PasswordStrengthMeter.stories.tsx`. Put this on `meta.args` so every story inherits it. The `requireLength` literal is the `en-US` string with `count` already replaced. `PASSWORD_MIN_LENGTH` is 8.

```tsx
labels: {
  requireLength: 'At least 8 characters',
  requireMix: 'Mix of letters, numbers, and symbols',
  tooShort: 'Too short',
  weak: 'Weak',
  fair: 'Fair',
  good: 'Good',
  strong: 'Strong',
},
```

Leave each story's `password` value as it is (`''`, `'ab'`, `'password'`, `'Password1'`, `'Password1!'`, `'Str0ng!P@ssw0rd'`).
