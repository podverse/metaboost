import {
  parseManagementBucketMessageEnvelope,
  parseManagementBucketMessages,
  parseVoid,
} from '../parseJson.js';
import type { ApiResponse } from '../request.js';
import { managementAuthOptions, mapOkData, request } from '../request.js';

export type ManagementBucketMessage = {
  id: string;
  bucketId: string;
  senderName: string | null;
  body: string;
  createdAt: string;
};

export type ListBucketMessagesResponse = {
  messages: ManagementBucketMessage[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export async function listBucketMessages(
  baseUrl: string,
  bucketId: string,
  params?: {
    page?: number;
    limit?: number;
    sort?: 'recent' | 'oldest';
    minimumAmountMinor?: number;
  },
  token?: string | null,
  cookieHeader?: string
): Promise<ApiResponse<ListBucketMessagesResponse>> {
  const searchParams = new URLSearchParams();
  if (params?.page !== undefined && params.page > 1) {
    searchParams.set('page', String(params.page));
  }
  if (params?.limit !== undefined && params.limit > 0) {
    searchParams.set('limit', String(params.limit));
  }
  if (params?.sort === 'oldest') {
    searchParams.set('sort', 'oldest');
  }
  if (
    params?.minimumAmountMinor !== undefined &&
    Number.isInteger(params.minimumAmountMinor) &&
    params.minimumAmountMinor >= 0
  ) {
    searchParams.set('minimumAmountMinor', String(params.minimumAmountMinor));
  }
  const query = searchParams.toString();
  const path =
    query !== '' ? `/buckets/${bucketId}/messages?${query}` : `/buckets/${bucketId}/messages`;
  return mapOkData(
    await request(baseUrl, path, managementAuthOptions(token, cookieHeader)),
    parseManagementBucketMessages
  );
}

export async function getBucketMessage(
  baseUrl: string,
  bucketId: string,
  messageId: string,
  params?: { minimumAmountMinor?: number },
  token?: string | null
): Promise<ApiResponse<{ message: ManagementBucketMessage }>> {
  const searchParams = new URLSearchParams();
  if (
    params?.minimumAmountMinor !== undefined &&
    Number.isInteger(params.minimumAmountMinor) &&
    params.minimumAmountMinor >= 0
  ) {
    searchParams.set('minimumAmountMinor', String(params.minimumAmountMinor));
  }
  const query = searchParams.toString();
  const path =
    query !== ''
      ? `/buckets/${bucketId}/messages/${messageId}?${query}`
      : `/buckets/${bucketId}/messages/${messageId}`;
  return mapOkData(
    await request(baseUrl, path, {
      token: token ?? undefined,
    }),
    parseManagementBucketMessageEnvelope
  );
}

export async function deleteBucketMessage(
  baseUrl: string,
  bucketId: string,
  messageId: string,
  token?: string | null
): Promise<ApiResponse<void>> {
  return mapOkData(
    await request(baseUrl, `/buckets/${bucketId}/messages/${messageId}`, {
      method: 'DELETE',
      token: token ?? undefined,
    }),
    parseVoid
  );
}
