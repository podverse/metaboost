'use client';

import { DEFAULT_PAGE_LIMIT } from '@metaboost/helpers';
import { formatDateTimeReadable } from '@metaboost/helpers-i18n/client';
import { managementWebEvents } from '@metaboost/helpers-requests';
import type { FilterableTableRow } from '@metaboost/ui';
import { getSortPrefsFromCookie, getTableListStateEntryFromCookie } from '@metaboost/ui';

import { getManagementApiBaseUrl } from '../../config/env';

export type EventsTableClientSnapshot = {
  tableRows: FilterableTableRow[];
  currentQueryParams: Record<string, string>;
  initialSearch: string;
  initialFilterColumns: string[];
  sort: string;
  currentPage: number;
  totalPages: number;
};

export async function fetchEventsTableFromCookies(args: {
  sortPrefsCookieName: string;
  tableListStateCookieName: string;
  locale: string;
}): Promise<EventsTableClientSnapshot | null> {
  const listState = getTableListStateEntryFromCookie(args.tableListStateCookieName, 'events');
  const cookieSort = getSortPrefsFromCookie(args.sortPrefsCookieName, 'events');
  const page = Math.max(1, listState?.page ?? 1);
  const limit = DEFAULT_PAGE_LIMIT;
  const sort = listState?.timelineSort === 'oldest' ? 'oldest' : 'recent';
  const sortBy = cookieSort?.sortBy;
  const sortOrder = cookieSort?.sortOrder;
  const filterColumnsRaw = listState?.filterColumns ?? '';
  const eventColumnIds = ['actor', 'action', 'target', 'details'];
  const initialFilterColumns =
    filterColumnsRaw.trim() === ''
      ? eventColumnIds
      : filterColumnsRaw
          .split(',')
          .map((s) => s.trim())
          .filter((id) => eventColumnIds.includes(id));
  const effectiveFilterColumns =
    initialFilterColumns.length > 0 ? initialFilterColumns : eventColumnIds;
  const search = listState?.search ?? '';

  const baseUrl = getManagementApiBaseUrl();
  const res = await managementWebEvents.list(baseUrl, undefined, {
    page,
    limit,
    sort: sort === 'oldest' ? 'oldest' : 'recent',
    sortBy,
    sortOrder: sortOrder === 'asc' || sortOrder === 'desc' ? sortOrder : undefined,
    search: search.trim() !== '' ? search.trim() : undefined,
  });
  if (!res.ok || res.data === undefined) return null;
  const data = res.data;

  const tableRows = data.events.map((e) => {
    const actorName =
      e.actorDisplayName !== undefined && e.actorDisplayName !== null && e.actorDisplayName !== ''
        ? `${e.actorDisplayName} (${e.actorType})`
        : `${e.actorId} (${e.actorType})`;
    return {
      id: e.id,
      cells: {
        timestamp: formatDateTimeReadable(args.locale, e.timestamp),
        actor: actorName,
        action: e.action,
        target:
          [e.targetType, e.targetId]
            .filter((x) => x !== null && x !== undefined && x !== '')
            .join(' — ') || '—',
        details: e.details !== null && e.details !== '' ? e.details : '—',
      },
    };
  });

  const currentQueryParams: Record<string, string> = {};
  if (page > 1) currentQueryParams.page = String(page);
  if (sort === 'oldest') currentQueryParams.sort = 'oldest';
  if (sortBy !== undefined && sortBy !== '') currentQueryParams.sortBy = sortBy;
  if (sortOrder !== undefined) currentQueryParams.sortOrder = sortOrder;
  if (filterColumnsRaw.trim() !== '') currentQueryParams.filterColumns = filterColumnsRaw;
  if (search !== '') currentQueryParams.search = search;

  return {
    tableRows,
    currentQueryParams,
    initialSearch: search,
    initialFilterColumns: effectiveFilterColumns,
    sort,
    currentPage: data.page,
    totalPages: data.totalPages,
  };
}
