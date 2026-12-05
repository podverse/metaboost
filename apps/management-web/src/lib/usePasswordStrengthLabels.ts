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
