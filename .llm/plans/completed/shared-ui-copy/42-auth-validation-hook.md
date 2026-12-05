**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R31, R5, R6, R9

## Runs after

41

## Files

- packages/ui/src/hooks/useAuthValidation.ts
- packages/ui/src/index.ts
- packages/ui/src/lib/validation.ts
- apps/web/src/lib/useAuthValidation.ts
- apps/web/src/app/(auth)/signup/page.tsx
- apps/web/src/app/(auth)/forgot-password/page.tsx
- apps/web/src/app/(auth)/reset-password/page.tsx
- apps/web/src/app/auth/set-password/page.tsx
- AGENTS.md

## Tests

none

Validation behavior does not change. Do not add a unit test. The four pages below already have Playwright specs (`signup-unauthenticated*.spec.ts`, `forgot-password-unauthenticated*.spec.ts`, `reset-password-unauthenticated*.spec.ts`, `set-password-unauthenticated*.spec.ts`). Do not edit them.

## Release scratchpad

none

## Issue

none

## Steps

`useAuthValidation` is the only `next-intl` call in `packages/ui/src/hooks/`. Its body only fills `AuthValidationTranslations` and forwards to `validateEmailWithT` / `validatePasswordWithT`. Those two functions and the `AuthValidationTranslations` type stay in `packages/ui/src/lib/validation.ts` and stay exported from `packages/ui/src/index.ts`. Management-web never calls the hook. It validates with `validatePassword` from `@metaboost/helpers` and `common.userForm` / `common.adminForm`. Do not change `UserForm` or `AdminForm` in this plan.

Four `apps/web` pages build the same message object. The app already uses `src/lib/` and has no `src/hooks/` directory. Move the hook to `apps/web/src/lib/useAuthValidation.ts`. Do not add a management-web copy.

`minLength`, `maxLength`, and `fieldRequired` stay functions. The length and the field name are known when validation runs, inside `@metaboost/helpers` and `validatePasswordWithT`, not when the page renders. Do not flatten them to strings.

### Delete the package hook

Delete `packages/ui/src/hooks/useAuthValidation.ts`. Leave the other files in `packages/ui/src/hooks/`.

In `packages/ui/src/index.ts`, delete this line only:

```ts
export { useAuthValidation } from './hooks/useAuthValidation';
```

Keep the `AuthValidationTranslations` type export and the `validateEmailWithT` / `validatePasswordWithT` value export. The file is shared with every other area. Do not touch their exports. Plan 41 added `PasswordStrengthMeterLabels` on the meter type export. Leave it.

In `packages/ui/src/lib/validation.ts`, replace the file comment. Do not change `validateEmailWithT`, `validatePasswordWithT`, or `AuthValidationTranslations`.

```ts
/**
 * Email and password checks for auth forms.
 * Callers pass AuthValidationTranslations. This module does not import a message catalog.
 */
```

`packages/ui/PACKAGES-UI.md` and `packages/ui/I18N-KEYS.md` still describe the old hook. Area F owns both files. Do not edit them.

### App hook

`apps/web/src/lib/useAuthValidation.ts` is the current hook body, with imports pointed at the package:

```tsx
'use client';

import { useTranslations } from 'next-intl';

import { PASSWORD_MIN_LENGTH } from '@metaboost/helpers';
import { validateEmailWithT, validatePasswordWithT } from '@metaboost/ui';
import type { AuthValidationTranslations } from '@metaboost/ui';

/**
 * Email and password checks for the web auth pages.
 * Messages come from the ui.validation and ui.passwordStrength.hint keys.
 */
export function useAuthValidation(): {
  validateEmail: (value: string) => string | null;
  validatePassword: (value: string, fieldLabel?: string) => string | null;
} {
  const t = useTranslations('ui');

  const authT: AuthValidationTranslations = {
    emailRequired: t('validation.emailRequired'),
    invalidEmail: t('validation.invalidEmail'),
    fieldRequired: (params: { field: string }) =>
      t('validation.fieldRequired', { field: params.field }),
    defaultPasswordLabel: t('validation.defaultPasswordLabel'),
    passwordValidationMessages: (fieldLabel: string) => ({
      required: t('validation.fieldRequired', { field: fieldLabel }),
      minLength: (min: number) => t('validation.passwordMinLength', { count: min }),
      maxLength: (max: number) => t('validation.passwordMaxLength', { count: max }),
      requirements: t('passwordStrength.hint', { minLength: PASSWORD_MIN_LENGTH }),
    }),
  };

  return {
    validateEmail: (value: string) => validateEmailWithT(value, authT),
    validatePassword: (value: string, fieldLabel?: string) =>
      validatePasswordWithT(value, authT, fieldLabel),
  };
}
```

### Pages

On each page, remove `useAuthValidation` from the `@metaboost/ui` import. Add `import { useAuthValidation } from '../../../lib/useAuthValidation';`. The call `useAuthValidation()` and every `validateEmail` / `validatePassword` call stay as they are, including the confirm-password field label:

- `signup/page.tsx` — `tUi('auth.signup.confirmPassword')`. Leave `tUi`. Plan 43 may switch that call to `tSignup`.
- `reset-password/page.tsx` — `tUi('auth.resetPassword.confirmPassword')`.
- `forgot-password/page.tsx` — `validateEmail` only.
- `set-password/page.tsx` — `tUi('auth.signup.confirmPassword')`. This page also has `separatorLabel` (plan 40), `labels` on `PasswordStrengthMeter` (plan 41), and `RateLimitModal` (area A). Do not change those.

These four pages are shared with area A because each renders `RateLimitModal`. Change only the `useAuthValidation` import.

### AGENTS.md

In the `packages/ui` bullet under `## Structure`, the parenthetical lists `useDeleteModal`, `useTableFilterState`, and `useAuthValidation`. Remove `useAuthValidation` from that list. Leave the rest of the sentence, including the link to `packages/ui/PACKAGES-UI.md`.
