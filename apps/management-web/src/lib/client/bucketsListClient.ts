'use client';

import { DEFAULT_PAGE_LIMIT } from '@metaboost/helpers';
import { managementWebBuckets } from '@metaboost/helpers-requests';
import { getSortPrefsFromCookie, getTableListStateEntryFromCookie } from '@metaboost/ui';

import { getManagementApiBaseUrl } from '../../config/env';

export type BucketsTableClientSnapshot = {
  tableRows: Array<{ id: string; cells: Record<string, string> }>;
  currentQueryParams: Record<string, string>;
  initialSearch: string;
};

export async function fetchBucketsTableFromCookies(args: {
  sortPrefsCookieName: string;
  tableListStateCookieName: string;
  visibilityYesLabel: string;
  visibilityNoLabel: string;
}): Promise<BucketsTableClientSnapshot | null> {
  const listState = getTableListStateEntryFromCookie(args.tableListStateCookieName, 'buckets');
  const cookieSort = getSortPrefsFromCookie(args.sortPrefsCookieName, 'buckets');
  const page = Math.max(1, listState?.page ?? 1);
  const limit = DEFAULT_PAGE_LIMIT;
  const search = listState?.search ?? '';
  const sortBy = cookieSort?.sortBy;
  const sortOrder = cookieSort?.sortOrder;

  const baseUrl = getManagementApiBaseUrl();
  const res = await managementWebBuckets.listBuckets(baseUrl, {
    page,
    limit,
    search,
    sortBy,
    sortOrder: sortOrder === 'asc' || sortOrder === 'desc' ? sortOrder : undefined,
  });
  if (!res.ok || res.data === undefined) return null;

  const tableRows = res.data.buckets.map((b) => ({
    id: b.idText,
    cells: {
      name: b.name,
      isPublic: b.isPublic ? args.visibilityYesLabel : args.visibilityNoLabel,
    },
  }));

  const currentQueryParams: Record<string, string> = {};
  if (search !== '') currentQueryParams.search = search;
  if (page > 1) currentQueryParams.page = String(page);
  if (limit !== DEFAULT_PAGE_LIMIT) currentQueryParams.limit = String(limit);
  if (sortBy !== undefined && sortBy !== '') currentQueryParams.sortBy = sortBy;
  if (sortOrder !== undefined) currentQueryParams.sortOrder = sortOrder;

  return {
    tableRows,
    currentQueryParams,
    initialSearch: search,
  };
}
