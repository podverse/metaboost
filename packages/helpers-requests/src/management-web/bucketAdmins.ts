import {
  parseBucketAdminEnvelope,
  parseBucketAdminsEnvelope,
  parseInvitationEnvelope,
  parseInvitationsEnvelope,
  parseVoid,
} from '../parseJson.js';
import type { ApiResponse } from '../request.js';
import { managementAuthOptions, mapOkData, request } from '../request.js';

/** Main-app user in bucket admin context (id, idText for URLs, username, displayName; email optional). */
export type BucketAdminUser = {
  id: string;
  idText: string;
  email: string | null;
  username: string | null;
  displayName: string | null;
};

export type ManagementBucketAdmin = {
  id: string;
  bucketId: string;
  userId: string;
  bucketCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud: number;
  createdAt: string;
  user: BucketAdminUser | null;
};

export type ManagementBucketAdminInvitation = {
  id: string;
  token: string;
  bucketCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud: number;
  status: string;
  expiresAt: string;
};

export type CreateBucketAdminInvitationBody = {
  bucketCrud?: number;
  bucketMessagesCrud?: number;
  bucketAdminsCrud?: number;
};

export type UpdateBucketAdminBody = {
  bucketCrud?: number;
  bucketMessagesCrud?: number;
  bucketAdminsCrud?: number;
};

export async function listBucketAdmins(
  baseUrl: string,
  bucketId: string,
  token?: string | null
): Promise<ApiResponse<{ admins: ManagementBucketAdmin[] }>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/admins`, {
      token: token ?? undefined,
    }),
    parseBucketAdminsEnvelope
  );
}

export async function getBucketAdmin(
  baseUrl: string,
  bucketId: string,
  userId: string,
  token?: string | null,
  cookieHeader?: string
): Promise<ApiResponse<{ admin: ManagementBucketAdmin }>> {
  return mapOkData(
    await request(
      baseUrl,
      `/buckets/${bucketId}/admins/${userId}`,
      managementAuthOptions(token, cookieHeader)
    ),
    parseBucketAdminEnvelope
  );
}

export async function updateBucketAdmin(
  baseUrl: string,
  bucketId: string,
  userId: string,
  body: UpdateBucketAdminBody,
  token?: string | null
): Promise<ApiResponse<{ admin: ManagementBucketAdmin }>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/admins/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      token: token ?? undefined,
    }),
    parseBucketAdminEnvelope
  );
}

export async function deleteBucketAdmin(
  baseUrl: string,
  bucketId: string,
  userId: string,
  token?: string | null
): Promise<ApiResponse<void>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/admins/${userId}`, {
      method: 'DELETE',
      token: token ?? undefined,
    }),
    parseVoid
  );
}

export async function listBucketAdminInvitations(
  baseUrl: string,
  bucketId: string,
  token?: string | null,
  cookieHeader?: string
): Promise<ApiResponse<{ invitations: ManagementBucketAdminInvitation[] }>> {
  return mapOkData(
    await request(
      baseUrl,
      `/buckets/${bucketId}/admin-invitations`,
      managementAuthOptions(token, cookieHeader)
    ),
    parseInvitationsEnvelope
  );
}

export async function createBucketAdminInvitation(
  baseUrl: string,
  bucketId: string,
  body: CreateBucketAdminInvitationBody,
  token?: string | null
): Promise<ApiResponse<{ invitation: ManagementBucketAdminInvitation }>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/admin-invitations`, {
      method: 'POST',
      body: JSON.stringify(body),
      token: token ?? undefined,
    }),
    parseInvitationEnvelope
  );
}

export async function deleteBucketAdminInvitation(
  baseUrl: string,
  bucketId: string,
  invitationId: string,
  token?: string | null
): Promise<ApiResponse<void>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/admin-invitations/${invitationId}`, {
      method: 'DELETE',
      token: token ?? undefined,
    }),
    parseVoid
  );
}
