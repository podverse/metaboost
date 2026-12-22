import type {
  CreateBucketAdminInvitationBody,
  ManagementBucketAdmin,
  ManagementBucketAdminInvitation,
  UpdateBucketAdminBody,
} from '../management-web/bucketAdmins.js';
import {
  parseBucketAdminEnvelope,
  parseBucketAdminsEnvelope,
  parseInvitationEnvelope,
  parseInvitationsEnvelope,
  parseVoid,
} from '../parseJson.js';
import type { ApiResponse } from '../request.js';
import { cookieHeaderToHeaders, mapOkData, request } from '../request.js';

export type {
  CreateBucketAdminInvitationBody,
  ManagementBucketAdmin,
  ManagementBucketAdminInvitation,
  UpdateBucketAdminBody,
};

/** GET /buckets/:bucketId/admins/:userId */
export async function reqFetchBucketAdmin(
  baseUrl: string,
  bucketId: string,
  userId: string,
  cookieHeader?: string
): Promise<ApiResponse<{ admin: ManagementBucketAdmin }>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/admins/${userId}`, {
      ...cookieHeaderToHeaders(cookieHeader),
      cache: 'no-store',
    }),
    parseBucketAdminEnvelope
  );
}

/** GET /buckets/:bucketId/admins */
export async function reqFetchBucketAdmins(
  baseUrl: string,
  bucketId: string,
  cookieHeader?: string
): Promise<ApiResponse<{ admins: ManagementBucketAdmin[] }>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/admins`, {
      ...cookieHeaderToHeaders(cookieHeader),
      cache: 'no-store',
    }),
    parseBucketAdminsEnvelope
  );
}

/** GET /buckets/:bucketId/admin-invitations */
export async function reqFetchBucketAdminInvitations(
  baseUrl: string,
  bucketId: string,
  cookieHeader?: string
): Promise<ApiResponse<{ invitations: ManagementBucketAdminInvitation[] }>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/admin-invitations`, {
      ...cookieHeaderToHeaders(cookieHeader),
      cache: 'no-store',
    }),
    parseInvitationsEnvelope
  );
}

/** POST /buckets/:bucketId/admin-invitations */
export async function reqPostBucketAdminInvitation(
  baseUrl: string,
  bucketId: string,
  body: CreateBucketAdminInvitationBody,
  cookieHeader?: string
): Promise<ApiResponse<{ invitation: ManagementBucketAdminInvitation }>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/admin-invitations`, {
      method: 'POST',
      body: JSON.stringify(body),
      ...cookieHeaderToHeaders(cookieHeader),
    }),
    parseInvitationEnvelope
  );
}

/** PATCH /buckets/:bucketId/admins/:userId */
export async function reqPatchBucketAdmin(
  baseUrl: string,
  bucketId: string,
  userId: string,
  body: UpdateBucketAdminBody,
  cookieHeader?: string
): Promise<ApiResponse<{ admin: ManagementBucketAdmin }>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/admins/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      ...cookieHeaderToHeaders(cookieHeader),
    }),
    parseBucketAdminEnvelope
  );
}

/** DELETE /buckets/:bucketId/admins/:userId */
export async function reqDeleteBucketAdmin(
  baseUrl: string,
  bucketId: string,
  userId: string,
  cookieHeader?: string
): Promise<ApiResponse<void>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/admins/${userId}`, {
      method: 'DELETE',
      ...cookieHeaderToHeaders(cookieHeader),
    }),
    parseVoid
  );
}

/** DELETE /buckets/:bucketId/admin-invitations/:invitationId */
export async function reqDeleteBucketAdminInvitation(
  baseUrl: string,
  bucketId: string,
  invitationId: string,
  cookieHeader?: string
): Promise<ApiResponse<void>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/admin-invitations/${invitationId}`, {
      method: 'DELETE',
      ...cookieHeaderToHeaders(cookieHeader),
    }),
    parseVoid
  );
}
