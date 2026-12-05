'use client';

import { useTranslations } from 'next-intl';

import type { LoginFormLabels } from '@metaboost/ui';

export function useLoginFormLabels(): { labels: LoginFormLabels; separatorLabel: string } {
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
