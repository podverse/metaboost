'use client';

import type { ManagementBucketMessage } from '@metaboost/helpers-requests';
import { managementWebBucketMessages } from '@metaboost/helpers-requests';

import { getManagementApiBaseUrl } from '../../config/env';

export async function fetchBucketMessagesPaginatedManagementClient(
  bucketId: string,
  options: {
    page: number;
    limit: number;
    sort?: 'recent' | 'oldest';
  }
): Promise<{
  messages: ManagementBucketMessage[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}> {
  const res = await managementWebBucketMessages.listBucketMessages(
    getManagementApiBaseUrl(),
    bucketId,
    {
      page: options.page,
      limit: options.limit,
      sort: options.sort,
    }
  );
  if (!res.ok || res.data === undefined) {
    return {
      messages: [],
      page: 1,
      limit: options.limit,
      total: 0,
      totalPages: 1,
    };
  }
  return res.data;
}
