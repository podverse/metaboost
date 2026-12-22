import {
  parseBucketRolesEnvelope,
  parseCustomBucketRoleEnvelope,
  parseVoid,
} from '../parseJson.js';
import type { ApiResponse } from '../request.js';
import { managementAuthOptions, mapOkData, request } from '../request.js';

/** Predefined role item (id is everything|bucket_full|read_everything|bucket_read). */
export type PredefinedBucketRoleItem = {
  id: string;
  nameKey: string;
  bucketCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud: number;
  isPredefined: true;
  createdAt: null;
};

/** Custom role item (id is UUID). */
export type CustomBucketRoleItem = {
  id: string;
  name: string;
  bucketCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud: number;
  isPredefined: false;
  createdAt: string;
};

/** Role item from GET /buckets/:id/roles (predefined or custom). */
export type BucketRoleItem = PredefinedBucketRoleItem | CustomBucketRoleItem;

export function isPredefinedRole(role: BucketRoleItem): role is PredefinedBucketRoleItem {
  return role.isPredefined === true;
}

export type CreateBucketRoleBody = {
  name: string;
  bucketCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud: number;
};

export type UpdateBucketRoleBody = {
  name?: string;
  bucketCrud?: number;
  bucketMessagesCrud?: number;
  bucketAdminsCrud?: number;
};

export async function listBucketRoles(
  baseUrl: string,
  bucketId: string,
  token?: string | null,
  cookieHeader?: string
): Promise<ApiResponse<{ roles: BucketRoleItem[] }>> {
  return mapOkData(
    await request(
      baseUrl,
      `/buckets/${bucketId}/roles`,
      managementAuthOptions(token, cookieHeader)
    ),
    parseBucketRolesEnvelope
  );
}

export async function createBucketRole(
  baseUrl: string,
  bucketId: string,
  body: CreateBucketRoleBody,
  token?: string | null,
  cookieHeader?: string
): Promise<ApiResponse<{ role: CustomBucketRoleItem }>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/roles`, {
      method: 'POST',
      body: JSON.stringify(body),
      ...managementAuthOptions(token, cookieHeader),
    }),
    parseCustomBucketRoleEnvelope
  );
}

export async function updateBucketRole(
  baseUrl: string,
  bucketId: string,
  roleId: string,
  body: UpdateBucketRoleBody,
  token?: string | null,
  cookieHeader?: string
): Promise<ApiResponse<{ role: CustomBucketRoleItem }>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/roles/${roleId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      ...managementAuthOptions(token, cookieHeader),
    }),
    parseCustomBucketRoleEnvelope
  );
}

export async function deleteBucketRole(
  baseUrl: string,
  bucketId: string,
  roleId: string,
  token?: string | null
): Promise<ApiResponse<void>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/roles/${roleId}`, {
      method: 'DELETE',
      token: token ?? undefined,
    }),
    parseVoid
  );
}
