'use client';

import { useTranslations } from 'next-intl';

import type { LoginFormLabels } from '@metaboost/ui';

export function useLoginFormLabels(): { labels: LoginFormLabels; separatorLabel: string } {
  const t = useTranslations('ui.auth.login');
  const tCommon = useTranslations('common');
  const tLinks = useTranslations('ui.formLinks');
  return {
    separatorLabel: tLinks('separator'),
    labels: {
      title: tCommon('logIn'),
      identifierLabel: t('emailOrUsername'),
      identifierPlaceholder: t('placeholderEmailOrUsername'),
      passwordLabel: tCommon('password'),
      passwordPlaceholder: tCommon('placeholderPassword'),
      submitLabel: tCommon('logIn'),
      signUpLabel: tCommon('signUp'),
      forgotPasswordLabel: t('forgotPassword'),
    },
  };
}
