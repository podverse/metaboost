import { parseListEventsData } from '../parseJson.js';
import type { ApiResponse } from '../request.js';
import { managementAuthOptions, mapOkData, request } from '../request.js';
import type { ListEventsData } from '../types/management-event-types.js';

/** Token optional; omit for cookie auth (credentials: 'include'). */
export async function list(
  baseUrl: string,
  token?: string | null,
  query?: {
    page?: number;
    limit?: number;
    sort?: 'recent' | 'oldest';
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    search?: string;
  },
  cookieHeader?: string
): Promise<ApiResponse<ListEventsData>> {
  const params = new URLSearchParams();
  if (query?.page !== undefined && query.page > 1) params.set('page', String(query.page));
  if (query?.limit !== undefined) params.set('limit', String(query.limit));
  if (query?.sort === 'oldest') params.set('sort', 'oldest');
  if (query?.sortBy !== undefined && query.sortBy.trim() !== '')
    params.set('sortBy', query.sortBy.trim());
  if (query?.sortOrder === 'asc' || query?.sortOrder === 'desc')
    params.set('sortOrder', query.sortOrder);
  if (query?.search !== undefined && query.search !== '') params.set('search', query.search);
  const qs = params.toString();
  const path = qs !== '' ? `/events?${qs}` : '/events';
  return mapOkData(
    await request(baseUrl, path, managementAuthOptions(token, cookieHeader)),
    parseListEventsData
  );
}
