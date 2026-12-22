import type { EventVisibility, ManagementUserPermissions } from '../types/management-api';

/**
 * Authenticated admin user propagated via `x-auth-user` after `/auth/me` or `/auth/refresh`.
 * Shared by the Edge proxy session restore path and SSR `getServerUser()`.
 */
export type ManagementSessionUser = {
  id: string;
  username: string;
  displayName: string | null;
  isSuperAdmin: boolean;
  permissions?: ManagementUserPermissions | null;
};

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isEventVisibility(value: unknown): value is EventVisibility {
  return value === 'own' || value === 'all_admins' || value === 'all';
}

function parsePermissions(value: unknown): ManagementUserPermissions | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (
    !isObjectRecord(value) ||
    typeof value.adminsCrud !== 'number' ||
    typeof value.usersCrud !== 'number' ||
    typeof value.bucketsCrud !== 'number' ||
    typeof value.bucketMessagesCrud !== 'number' ||
    typeof value.bucketAdminsCrud !== 'number' ||
    typeof value.billingPricesCrud !== 'number' ||
    !isEventVisibility(value.eventVisibility)
  ) {
    return null;
  }
  return {
    adminsCrud: value.adminsCrud,
    usersCrud: value.usersCrud,
    bucketsCrud: value.bucketsCrud,
    bucketMessagesCrud: value.bucketMessagesCrud,
    bucketAdminsCrud: value.bucketAdminsCrud,
    billingPricesCrud: value.billingPricesCrud,
    eventVisibility: value.eventVisibility,
  };
}

/** Parse a management session user object. */
export function parseManagementSessionUser(value: unknown): ManagementSessionUser | null {
  if (!isObjectRecord(value)) {
    return null;
  }
  if (typeof value.id !== 'string' || typeof value.username !== 'string') {
    return null;
  }
  const displayName =
    value.displayName === undefined || value.displayName === null
      ? null
      : typeof value.displayName === 'string'
        ? value.displayName
        : null;
  return {
    id: value.id,
    username: value.username,
    displayName,
    isSuperAdmin: value.isSuperAdmin === true,
    permissions: parsePermissions(value.permissions),
  };
}

/** Parse GET /auth/me JSON response into {@link ManagementSessionUser}. */
export function parseManagementMeEnvelope(data: unknown): ManagementSessionUser | null {
  if (!isObjectRecord(data) || !('user' in data)) {
    return null;
  }
  return parseManagementSessionUser(data.user);
}
