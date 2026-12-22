'use client';

import { useTranslations } from 'next-intl';

import { PASSWORD_MIN_LENGTH } from '@metaboost/helpers';
import type { AuthValidationTranslations } from '@metaboost/ui';
import { validateEmailWithT, validatePasswordWithT } from '@metaboost/ui';

/**
 * Email and password checks for the web auth pages.
 * Messages come from the ui.validation and ui.passwordStrength.hint keys.
 */
export function useAuthValidation(): {
  validateEmail: (value: string) => string | null;
  validatePassword: (value: string, fieldLabel?: string) => string | null;
} {
  const t = useTranslations('ui');
  const tCommon = useTranslations('common');

  const authT: AuthValidationTranslations = {
    emailRequired: t('validation.emailRequired'),
    invalidEmail: t('validation.invalidEmail'),
    fieldRequired: (params: { field: string }) =>
      t('validation.fieldRequired', { field: params.field }),
    defaultPasswordLabel: tCommon('password'),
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
