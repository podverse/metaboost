'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';

import { managementWebUsers } from '@metaboost/helpers-requests';
import type {
  FilterableTableRow,
  ResourceTableWithFilterLabels,
  TableFilterBarColumn,
} from '@metaboost/ui';
import { ResourceTableWithFilter } from '@metaboost/ui';

import { fetchUsersTableFromCookies } from '../lib/client/usersListClient';
import { useTableWithFilterLabels } from '../lib/client/useTableWithFilterLabels';
import { userEditRoute, userViewRoute } from '../lib/routes';

export type { FilterableTableRow };

export type UsersTableWithFilterProps = {
  tableRows: FilterableTableRow[];
  emptyMessage?: string;
  columns: TableFilterBarColumn[];
  initialFilterColumns: string[];
  initialSearch: string;
  basePath: string;
  currentQueryParams: Record<string, string>;
  /** Column IDs that can be selected in the filter dropdown (default: all columns). */
  filterableColumnIds?: string[];
  canViewUser: boolean;
  canUpdateUser: boolean;
  canDeleteUser: boolean;
  userApiBaseUrl: string;
  addUserHref?: string;
  sortPrefsCookieName?: string;
  sortPrefsListKey?: string;
  tableListStateCookieName?: string;
};

export function UsersTableWithFilter({
  tableRows,
  emptyMessage,
  columns,
  initialFilterColumns,
  initialSearch,
  basePath,
  currentQueryParams,
  filterableColumnIds,
  canViewUser,
  canUpdateUser,
  canDeleteUser,
  userApiBaseUrl,
  addUserHref,
  sortPrefsCookieName,
  sortPrefsListKey,
  tableListStateCookieName,
}: UsersTableWithFilterProps) {
  const shared = useTableWithFilterLabels();
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');
  const tDelete = useTranslations('common.confirmDeleteUser');
  const tModal = useTranslations('ui.modal');

  const labels: ResourceTableWithFilterLabels = {
    ...shared,
    add: tCommon('addUser'),
    actions: tCommon('usersTable.actions'),
    view: tCommon('usersTable.view'),
    edit: tCommon('usersTable.edit'),
    delete: tCommon('usersTable.delete'),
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

  const [tableRowsState, setTableRowsState] = useState(tableRows);
  const [currentParamsState, setCurrentParamsState] = useState(currentQueryParams);
  const [initialSearchState, setInitialSearchState] = useState(initialSearch);
  const [initialFilterColsState, setInitialFilterColsState] = useState(initialFilterColumns);

  useEffect(() => {
    setTableRowsState(tableRows);
    setCurrentParamsState(currentQueryParams);
    setInitialSearchState(initialSearch);
    setInitialFilterColsState(initialFilterColumns);
  }, [tableRows, currentQueryParams, initialSearch, initialFilterColumns]);

  const cookieListMode =
    tableListStateCookieName !== undefined &&
    tableListStateCookieName.trim() !== '' &&
    sortPrefsCookieName !== undefined &&
    sortPrefsCookieName.trim() !== '' &&
    sortPrefsListKey !== undefined &&
    sortPrefsListKey.trim() !== '';

  const onListMetadataChange = useCallback(async () => {
    if (!cookieListMode) return;
    const snap = await fetchUsersTableFromCookies({
      sortPrefsCookieName: sortPrefsCookieName ?? '',
      tableListStateCookieName: tableListStateCookieName ?? '',
    });
    if (snap === null) return;
    setTableRowsState(snap.tableRows);
    setCurrentParamsState(snap.currentQueryParams);
    setInitialSearchState(snap.initialSearch);
    setInitialFilterColsState(snap.initialFilterColumns);
  }, [cookieListMode, sortPrefsCookieName, tableListStateCookieName]);

  return (
    <ResourceTableWithFilter
      tableRows={tableRowsState}
      emptyMessage={emptyMessage}
      columns={columns}
      initialFilterColumns={initialFilterColsState}
      initialSearch={initialSearchState}
      basePath={basePath}
      currentQueryParams={currentParamsState}
      filterableColumnIds={filterableColumnIds}
      sortPrefsCookieName={sortPrefsCookieName}
      sortPrefsListKey={sortPrefsListKey}
      tableListStateCookieName={tableListStateCookieName}
      onListMetadataChange={cookieListMode ? onListMetadataChange : undefined}
      viewRoute={userViewRoute}
      canView={canViewUser}
      editRoute={userEditRoute}
      onDelete={(baseUrl, id) => managementWebUsers.deleteUser(baseUrl, id)}
      addHref={addUserHref}
      canUpdate={canUpdateUser}
      canDelete={canDeleteUser}
      apiBaseUrl={userApiBaseUrl}
      getDisplayName={(row) => row.cells['displayName'] ?? row.cells['email'] ?? ''}
      labels={labels}
    />
  );
}
