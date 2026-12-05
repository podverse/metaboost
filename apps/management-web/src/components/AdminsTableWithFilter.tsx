'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';

import { logoutThenReplace } from '@metaboost/helpers';
import { managementWebAdmins } from '@metaboost/helpers-requests';
import type {
  FilterableTableRow,
  ResourceTableWithFilterLabels,
  ResourceTableWithFilterPagination,
  TableFilterBarColumn,
} from '@metaboost/ui';
import { ResourceTableWithFilter } from '@metaboost/ui';

import { useAuth } from '../context/AuthContext';
import { fetchAdminsTableFromCookies } from '../lib/client/adminsListClient';
import { useTableWithFilterLabels } from '../lib/client/useTableWithFilterLabels';
import { adminEditRoute, adminViewRoute, ROUTES } from '../lib/routes';

export type { FilterableTableRow };

export type AdminsTableWithFilterProps = {
  tableRows: FilterableTableRow[];
  emptyMessage?: string;
  columns: TableFilterBarColumn[];
  initialFilterColumns: string[];
  initialSearch: string;
  basePath: string;
  currentQueryParams: Record<string, string>;
  currentPage: number;
  totalPages: number;
  limit: number;
  defaultLimit: number;
  maxGoToPage?: number;
  canViewAdmin: boolean;
  canUpdateAdmin: boolean;
  canDeleteAdmin: boolean;
  adminApiBaseUrl: string;
  addAdminHref?: string;
  currentUserId?: string;
  sortPrefsCookieName?: string;
  sortPrefsListKey?: string;
  tableListStateCookieName?: string;
};

export function AdminsTableWithFilter({
  tableRows,
  emptyMessage,
  columns,
  initialFilterColumns,
  initialSearch,
  basePath,
  currentQueryParams,
  currentPage,
  totalPages,
  limit,
  defaultLimit,
  maxGoToPage,
  canViewAdmin,
  canUpdateAdmin,
  canDeleteAdmin,
  adminApiBaseUrl,
  addAdminHref,
  currentUserId,
  sortPrefsCookieName,
  sortPrefsListKey,
  tableListStateCookieName,
}: AdminsTableWithFilterProps) {
  const router = useRouter();
  const { logout } = useAuth();
  const shared = useTableWithFilterLabels();
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');
  const tDelete = useTranslations('common.confirmDeleteAdmin');
  const tModal = useTranslations('ui.modal');

  const labels: ResourceTableWithFilterLabels = {
    ...shared,
    add: tCommon('addAdmin'),
    actions: tCommon('adminsTable.actions'),
    view: tCommon('adminsTable.view'),
    edit: tCommon('adminsTable.edit'),
    delete: tCommon('adminsTable.delete'),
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
  const [pageState, setPageState] = useState(currentPage);
  const [totalPagesState, setTotalPagesState] = useState(totalPages);
  const [initialSearchState, setInitialSearchState] = useState(initialSearch);
  const [initialFilterColsState, setInitialFilterColsState] = useState(initialFilterColumns);

  useEffect(() => {
    setTableRowsState(tableRows);
    setCurrentParamsState(currentQueryParams);
    setPageState(currentPage);
    setTotalPagesState(totalPages);
    setInitialSearchState(initialSearch);
    setInitialFilterColsState(initialFilterColumns);
  }, [tableRows, currentQueryParams, currentPage, totalPages, initialSearch, initialFilterColumns]);

  const cookieListMode =
    tableListStateCookieName !== undefined &&
    tableListStateCookieName.trim() !== '' &&
    sortPrefsCookieName !== undefined &&
    sortPrefsCookieName.trim() !== '' &&
    sortPrefsListKey !== undefined &&
    sortPrefsListKey.trim() !== '';

  const onListMetadataChange = useCallback(async () => {
    if (!cookieListMode) return;
    const snap = await fetchAdminsTableFromCookies({
      sortPrefsCookieName: sortPrefsCookieName ?? '',
      tableListStateCookieName: tableListStateCookieName ?? '',
    });
    if (snap === null) return;
    setTableRowsState(snap.tableRows);
    setCurrentParamsState(snap.currentQueryParams);
    setPageState(snap.currentPage);
    setTotalPagesState(snap.totalPages);
    setInitialSearchState(snap.initialSearch);
    setInitialFilterColsState(snap.initialFilterColumns);
  }, [cookieListMode, sortPrefsCookieName, tableListStateCookieName]);

  const pagination: ResourceTableWithFilterPagination = {
    currentPage: pageState,
    totalPages: totalPagesState,
    limit,
    defaultLimit,
    maxGoToPage,
  };

  const getRowActions = (
    row: FilterableTableRow
  ): { canView: boolean; canUpdate: boolean; canDelete: boolean } => {
    if (row.isSuperAdmin === true) {
      return {
        canView: canViewAdmin,
        canUpdate: currentUserId !== undefined && row.id === currentUserId,
        canDelete: false,
      };
    }
    return {
      canView: canViewAdmin,
      canUpdate: canUpdateAdmin,
      canDelete: canDeleteAdmin,
    };
  };

  return (
    <ResourceTableWithFilter
      tableRows={tableRowsState}
      emptyMessage={emptyMessage}
      columns={columns}
      initialFilterColumns={initialFilterColsState}
      initialSearch={initialSearchState}
      basePath={basePath}
      currentQueryParams={currentParamsState}
      sortPrefsCookieName={sortPrefsCookieName}
      sortPrefsListKey={sortPrefsListKey}
      tableListStateCookieName={tableListStateCookieName}
      onListMetadataChange={cookieListMode ? onListMetadataChange : undefined}
      viewRoute={adminViewRoute}
      canView={canViewAdmin}
      editRoute={adminEditRoute}
      onDelete={(baseUrl, id) => managementWebAdmins.deleteAdmin(baseUrl, id)}
      addHref={addAdminHref}
      canUpdate={canUpdateAdmin}
      canDelete={canDeleteAdmin}
      getRowActions={getRowActions}
      apiBaseUrl={adminApiBaseUrl}
      getDisplayName={(row) => row.cells['displayName'] ?? ''}
      pagination={pagination}
      currentUserId={currentUserId}
      onSelfDelete={async () => {
        await logoutThenReplace(logout, router.replace, ROUTES.LOGIN);
      }}
      searchSyncParams={{ page: '1' }}
      labels={labels}
    />
  );
}
