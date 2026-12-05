'use client';

import { useTranslations } from 'next-intl';

import type { PaginationLabels } from '@metaboost/ui';

export function usePaginationLabels(): PaginationLabels {
  const t = useTranslations('ui.pagination');
  const tGoTo = useTranslations('ui.pagination.goToPageModal');
  const tModal = useTranslations('ui.modal');
  return {
    goToPage: t('goToPage'),
    ariaPagination: t('ariaPagination'),
    ariaFirstPage: t('ariaFirstPage'),
    ariaPreviousPage: t('ariaPreviousPage'),
    ariaNextPage: t('ariaNextPage'),
    ariaLastPage: t('ariaLastPage'),
    pagesRangeOf: (max: number) => t('pagesRangeOf', { max }),
    goToPageModal: {
      title: tGoTo('title'),
      pageLabel: tGoTo('pageLabel'),
      submitLabel: tGoTo('submitLabel'),
      closeLabel: tGoTo('closeLabel'),
      closeAriaLabel: tModal('ariaClose'),
      pagesRange: (totalPages: number) => tGoTo('pagesRange', { totalPages }),
      pagesRangeSingle: tGoTo('pagesRangeSingle'),
      pageBetween: (totalPages: number) => tGoTo('pageBetween', { totalPages }),
      placeholder: (max: number) => tGoTo('placeholder', { max }),
    },
  };
}
