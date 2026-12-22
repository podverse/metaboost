'use client';

import type { BucketMessage } from '@metaboost/helpers-requests';
import { webBuckets } from '@metaboost/helpers-requests';

import { getApiBaseUrl } from '../api-client';

export type FetchBucketMessagesPaginatedClientResult = {
  messages: BucketMessage[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export async function fetchBucketMessagesPaginatedClient(
  bucketId: string,
  options: {
    page: number;
    limit: number;
    sort?: 'recent' | 'oldest';
    includeBlockedSenderMessages?: boolean;
  }
): Promise<FetchBucketMessagesPaginatedClientResult> {
  const res = await webBuckets.reqFetchBucketMessages(getApiBaseUrl(), bucketId, undefined, {
    page: options.page,
    limit: options.limit,
    sort: options.sort,
    includeBlockedSenderMessages: options.includeBlockedSenderMessages,
  });
  if (!res.ok || res.data === undefined || res.data.messages === undefined) {
    return {
      messages: [],
      page: 1,
      limit: options.limit,
      total: 0,
      totalPages: 1,
    };
  }
  return {
    messages: res.data.messages,
    page: res.data.page,
    limit: res.data.limit,
    total: res.data.total,
    totalPages: res.data.totalPages,
  };
}
