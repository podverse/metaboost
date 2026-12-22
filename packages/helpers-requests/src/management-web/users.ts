import {
  parseCreateUserResponse,
  parseListUsersData,
  parseUserEnvelope,
  parseVoid,
} from '../parseJson.js';
import type { ApiResponse } from '../request.js';
import { managementAuthOptions, mapOkData, request } from '../request.js';
import type {
  ChangeUserPasswordBody,
  CreateUserBody,
  ListUsersData,
  PublicMainAppUser,
  UpdateUserBody,
} from '../types/management-user-types.js';

/** Token optional; omit for cookie auth (credentials: 'include'). */
export async function list(
  baseUrl: string,
  token?: string | null,
  query?: {
    search?: string;
    filterColumns?: string[];
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  },
  cookieHeader?: string
): Promise<ApiResponse<ListUsersData>> {
  const params = new URLSearchParams();
  if (query?.search !== undefined && query.search.trim() !== '')
    params.set('search', query.search.trim());
  if (
    query?.filterColumns !== undefined &&
    query.filterColumns.length > 0 &&
    query.search !== undefined &&
    query.search.trim() !== ''
  ) {
    params.set('filterColumns', query.filterColumns.join(','));
  }
  if (query?.sortBy !== undefined && query.sortBy.trim() !== '')
    params.set('sortBy', query.sortBy.trim());
  if (query?.sortOrder === 'asc' || query?.sortOrder === 'desc')
    params.set('sortOrder', query.sortOrder);
  const qs = params.toString();
  const path = qs !== '' ? `/users?${qs}` : '/users';
  return mapOkData(
    await request(baseUrl, path, managementAuthOptions(token, cookieHeader)),
    parseListUsersData
  );
}

export async function getUser(
  baseUrl: string,
  id: string,
  token?: string | null,
  cookieHeader?: string
): Promise<ApiResponse<{ user: PublicMainAppUser }>> {
  return mapOkData(
    await request(baseUrl, `/users/${id}`, managementAuthOptions(token, cookieHeader)),
    parseUserEnvelope
  );
}

export type CreateUserResponse = {
  user: PublicMainAppUser;
  /** Present when password was omitted (set-password link flow). */
  setPasswordLink?: string;
};

export async function createUser(
  baseUrl: string,
  body: CreateUserBody,
  token?: string | null
): Promise<ApiResponse<CreateUserResponse>> {
  return mapOkData(
    await request(baseUrl, '/users', {
      method: 'POST',
      body: JSON.stringify(body),
      token: token ?? undefined,
    }),
    parseCreateUserResponse
  );
}

export async function updateUser(
  baseUrl: string,
  id: string,
  body: UpdateUserBody,
  token?: string | null
): Promise<ApiResponse<{ user: PublicMainAppUser }>> {
  return mapOkData(
    await request(baseUrl, `/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      token: token ?? undefined,
    }),
    parseUserEnvelope
  );
}

export async function deleteUser(
  baseUrl: string,
  id: string,
  token?: string | null
): Promise<ApiResponse<void>> {
  return mapOkData(
    await request(baseUrl, `/users/${id}`, {
      method: 'DELETE',
      token: token ?? undefined,
    }),
    parseVoid
  );
}

export async function changeUserPassword(
  baseUrl: string,
  id: string,
  body: ChangeUserPasswordBody,
  token?: string | null
): Promise<ApiResponse<void>> {
  return mapOkData(
    await request(baseUrl, `/users/${id}/change-password`, {
      method: 'POST',
      body: JSON.stringify(body),
      token: token ?? undefined,
    }),
    parseVoid
  );
}
