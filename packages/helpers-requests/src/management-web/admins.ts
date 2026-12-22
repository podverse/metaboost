import { parseAdminEnvelope, parseListAdminsData, parseVoid } from '../parseJson.js';
import type { ApiResponse } from '../request.js';
import { managementAuthOptions, mapOkData, request } from '../request.js';
import type {
  CreateAdminBody,
  ListAdminsData,
  PublicManagementUser,
  UpdateAdminBody,
} from '../types/management-admin-types.js';

/** Token optional; omit for cookie auth (credentials: 'include'). */
export async function list(
  baseUrl: string,
  token?: string | null,
  query?: {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  },
  cookieHeader?: string
): Promise<ApiResponse<ListAdminsData>> {
  const params = new URLSearchParams();
  if (query?.page !== undefined && query.page > 1) params.set('page', String(query.page));
  if (query?.limit !== undefined) params.set('limit', String(query.limit));
  if (query?.search !== undefined && query.search.trim() !== '')
    params.set('search', query.search.trim());
  if (query?.sortBy !== undefined && query.sortBy.trim() !== '')
    params.set('sortBy', query.sortBy.trim());
  if (query?.sortOrder === 'asc' || query?.sortOrder === 'desc')
    params.set('sortOrder', query.sortOrder);
  const qs = params.toString();
  const path = qs !== '' ? `/admins?${qs}` : '/admins';
  return mapOkData(
    await request(baseUrl, path, managementAuthOptions(token, cookieHeader)),
    parseListAdminsData
  );
}

export async function getAdmin(
  baseUrl: string,
  id: string,
  token?: string | null,
  cookieHeader?: string
): Promise<ApiResponse<{ admin: PublicManagementUser }>> {
  return mapOkData(
    await request(baseUrl, `/admins/${id}`, managementAuthOptions(token, cookieHeader)),
    parseAdminEnvelope
  );
}

export async function createAdmin(
  baseUrl: string,
  body: CreateAdminBody,
  token?: string | null
): Promise<ApiResponse<{ admin: PublicManagementUser }>> {
  return mapOkData(
    await request(baseUrl, '/admins', {
      method: 'POST',
      body: JSON.stringify(body),
      token: token ?? undefined,
    }),
    parseAdminEnvelope
  );
}

export async function updateAdmin(
  baseUrl: string,
  id: string,
  body: UpdateAdminBody,
  token?: string | null
): Promise<ApiResponse<{ admin: PublicManagementUser }>> {
  return mapOkData(
    await request(baseUrl, `/admins/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      token: token ?? undefined,
    }),
    parseAdminEnvelope
  );
}

export async function deleteAdmin(
  baseUrl: string,
  id: string,
  token?: string | null
): Promise<ApiResponse<void>> {
  return mapOkData(
    await request(baseUrl, `/admins/${id}`, {
      method: 'DELETE',
      token: token ?? undefined,
    }),
    parseVoid
  );
}
