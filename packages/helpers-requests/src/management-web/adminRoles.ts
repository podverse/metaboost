import { parseAdminRolesEnvelope, parseCustomAdminRoleEnvelope, parseVoid } from '../parseJson.js';
import type { ApiResponse } from '../request.js';
import { managementAuthOptions, mapOkData, request } from '../request.js';
import type { EventVisibility } from '../types/management-admin-types.js';

export type PredefinedManagementAdminRoleItem = {
  id: string;
  nameKey: string;
  adminsCrud: number;
  usersCrud: number;
  bucketsCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud: number;
  billingPricesCrud: number;
  eventVisibility: EventVisibility;
  isPredefined: true;
  createdAt: null;
};

export type CustomManagementAdminRoleItem = {
  id: string;
  name: string;
  adminsCrud: number;
  usersCrud: number;
  bucketsCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud: number;
  billingPricesCrud: number;
  eventVisibility: EventVisibility;
  isPredefined: false;
  createdAt: string;
};

export type ManagementAdminRoleItem =
  PredefinedManagementAdminRoleItem | CustomManagementAdminRoleItem;

export type CreateManagementAdminRoleBody = {
  name: string;
  adminsCrud: number;
  usersCrud: number;
  bucketsCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud: number;
  billingPricesCrud: number;
  eventVisibility: EventVisibility;
};

export type UpdateManagementAdminRoleBody = {
  name?: string;
  adminsCrud?: number;
  usersCrud?: number;
  bucketsCrud?: number;
  bucketMessagesCrud?: number;
  bucketAdminsCrud?: number;
  billingPricesCrud?: number;
  eventVisibility?: EventVisibility;
};

export async function listManagementAdminRoles(
  baseUrl: string,
  token?: string | null
): Promise<ApiResponse<{ roles: ManagementAdminRoleItem[] }>> {
  return mapOkData(
    await request(baseUrl, '/admins/roles', managementAuthOptions(token)),
    parseAdminRolesEnvelope
  );
}

export async function createManagementAdminRole(
  baseUrl: string,
  body: CreateManagementAdminRoleBody,
  token?: string | null
): Promise<ApiResponse<{ role: CustomManagementAdminRoleItem }>> {
  return mapOkData(
    await request(baseUrl, '/admins/roles', {
      method: 'POST',
      body: JSON.stringify(body),
      ...managementAuthOptions(token),
    }),
    parseCustomAdminRoleEnvelope
  );
}

export async function updateManagementAdminRole(
  baseUrl: string,
  roleId: string,
  body: UpdateManagementAdminRoleBody,
  token?: string | null
): Promise<ApiResponse<{ role: CustomManagementAdminRoleItem }>> {
  return mapOkData(
    await request(baseUrl, `/admins/roles/${roleId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      ...managementAuthOptions(token),
    }),
    parseCustomAdminRoleEnvelope
  );
}

export async function deleteManagementAdminRole(
  baseUrl: string,
  roleId: string,
  token?: string | null
): Promise<ApiResponse<void>> {
  return mapOkData(
    await request(baseUrl, `/admins/roles/${roleId}`, {
      method: 'DELETE',
      ...managementAuthOptions(token),
    }),
    parseVoid
  );
}
