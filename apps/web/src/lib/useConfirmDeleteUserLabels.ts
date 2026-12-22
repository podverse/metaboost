'use client';

import { useTranslations } from 'next-intl';

import type { ConfirmDeleteModalLabels } from '@metaboost/ui';

export function useConfirmDeleteUserLabels(name: string): ConfirmDeleteModalLabels {
  const t = useTranslations('common.confirmDeleteUser');
  const tCommon = useTranslations('common');
  const tModal = useTranslations('ui.modal');
  const shownName = name !== '' ? name : t('fallbackName');
  return {
    message: t('message', { name: shownName }),
    cancel: tCommon('cancel'),
    delete: t('delete'),
    closeAriaLabel: tModal('ariaClose'),
  };
}
