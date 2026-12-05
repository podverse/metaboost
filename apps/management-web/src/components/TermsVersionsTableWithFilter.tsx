'use client';

import { useTranslations } from 'next-intl';

import type {
  FilterableTableRow,
  ResourceTableWithFilterLabels,
  TableFilterBarColumn,
} from '@metaboost/ui';
import { ResourceTableWithFilter } from '@metaboost/ui';

import { useTableWithFilterLabels } from '../lib/client/useTableWithFilterLabels';
import { termsVersionEditRoute } from '../lib/routes';

export type { FilterableTableRow };

export type TermsVersionsTableWithFilterProps = {
  tableRows: FilterableTableRow[];
  emptyMessage?: string;
  columns: TableFilterBarColumn[];
  initialFilterColumns: string[];
  initialSearch: string;
  basePath: string;
  currentQueryParams: Record<string, string>;
  canUpdateTermsVersion: boolean;
  termsApiBaseUrl: string;
  addTermsVersionHref?: string;
};

const MUTABLE_STATUSES = new Set(['draft', 'upcoming']);

export function TermsVersionsTableWithFilter({
  tableRows,
  emptyMessage,
  columns,
  initialFilterColumns,
  initialSearch,
  basePath,
  currentQueryParams,
  canUpdateTermsVersion,
  termsApiBaseUrl,
  addTermsVersionHref,
}: TermsVersionsTableWithFilterProps) {
  const shared = useTableWithFilterLabels();
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');
  const tDelete = useTranslations('common.confirmDeleteTermsVersion');
  const tModal = useTranslations('ui.modal');

  const labels: ResourceTableWithFilterLabels = {
    ...shared,
    add: tCommon('addTermsVersion'),
    actions: tCommon('termsVersionsTable.actions'),
    edit: tCommon('termsVersionsTable.edit'),
    delete: tCommon('termsVersionsTable.delete'),
    deleteFailed: tErrors('deleteFailed'),
    confirmDelete: (displayName: string) => {
      const shownName = displayName !== '' ? displayName : tDelete('fallbackName');
      return {
        message: tDelete('message', { name: shownName }),
        cancel: tDelete('cancel'),
        delete: tDelete('delete'),
        closeAriaLabel: tModal('ariaClose'),
      };
    },
  };

  return (
    <ResourceTableWithFilter
      tableRows={tableRows}
      emptyMessage={emptyMessage}
      columns={columns}
      initialFilterColumns={initialFilterColumns}
      initialSearch={initialSearch}
      basePath={basePath}
      currentQueryParams={currentQueryParams}
      filterableColumnIds={['versionKey', 'title', 'status', 'contentHash']}
      sortableColumnIds={[
        'versionKey',
        'title',
        'status',
        'enforcementStartsAt',
        'announcementStartsAt',
      ]}
      rowLinkRoute={termsVersionEditRoute}
      editRoute={termsVersionEditRoute}
      onDelete={async () => ({ ok: false, error: { message: 'Delete is not supported.' } })}
      addHref={addTermsVersionHref}
      canUpdate={canUpdateTermsVersion}
      canDelete={false}
      getRowActions={(row) => {
        const rawStatus = row.cells['statusRaw'] ?? '';
        return {
          canView: false,
          canUpdate: canUpdateTermsVersion && MUTABLE_STATUSES.has(rawStatus),
          canDelete: false,
        };
      }}
      apiBaseUrl={termsApiBaseUrl}
      getDisplayName={(row) => row.cells['title'] ?? row.cells['versionKey'] ?? ''}
      searchSyncParams={{}}
      labels={labels}
    />
  );
}
