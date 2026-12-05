'use client';

import { useTranslations } from 'next-intl';

import type { TableWithFilterLabels } from '@metaboost/ui';

import { usePaginationLabels } from './usePaginationLabels';

export function useTableWithFilterLabels(): TableWithFilterLabels {
  const tFilter = useTranslations('ui.tableFilterBar');
  const tTable = useTranslations('ui.table');
  const pagination = usePaginationLabels();
  return {
    filterBar: {
      placeholder: tFilter('placeholder'),
      filterColumnsLabel: tFilter('filterColumnsLabel'),
      funnelButtonLabel: tFilter('funnelButtonLabel'),
    },
    emptyCell: tTable('emptyCell'),
    pagination,
  };
}
