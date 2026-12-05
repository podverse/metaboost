'use client';

import { DEFAULT_PAGE_LIMIT } from '@metaboost/helpers';
import { managementWebBucketMessages } from '@metaboost/helpers-requests';
import type { BucketMessageListItem, BucketMessageListLabels } from '@metaboost/ui';
import { BucketMessageList, mergeBucketDetailNavInCookie, Pagination } from '@metaboost/ui';

import { getManagementApiBaseUrl } from '../../../../config/env';
import { usePaginationLabels } from '../../../../lib/client/usePaginationLabels';

export type BucketMessagesPanelProps = {
  bucketId: string;
  messages: BucketMessageListItem[];
  labels: BucketMessageListLabels;
  page: number;
  totalPages: number;
  limit: number;
  bucketPath: string;
  navCookieName: string;
  afterCookieListMutation: () => Promise<void>;
  refetchMessages: () => Promise<void>;
};

export function BucketMessagesPanel({
  bucketId,
  messages,
  labels,
  page,
  totalPages,
  limit,
  bucketPath,
  navCookieName,
  afterCookieListMutation,
  refetchMessages,
}: BucketMessagesPanelProps) {
  const paginationLabels = usePaginationLabels();
  const apiBaseUrl = getManagementApiBaseUrl();

  const handleDelete = async (messageId: string): Promise<void> => {
    const res = await managementWebBucketMessages.deleteBucketMessage(
      apiBaseUrl,
      bucketId,
      messageId
    );
    if (res.ok) {
      await refetchMessages();
    }
  };

  const refreshPagination = (nextPage: number) => {
    mergeBucketDetailNavInCookie(navCookieName, bucketPath, { messagesPage: nextPage });
    void afterCookieListMutation();
  };

  return (
    <>
      <BucketMessageList
        messages={messages}
        variant="management"
        bucketId={bucketId}
        labels={labels}
        onDelete={handleDelete}
      />
      {totalPages > 1 ? (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          basePath={bucketPath}
          limit={limit}
          defaultLimit={DEFAULT_PAGE_LIMIT}
          refreshOnPage={refreshPagination}
          labels={paginationLabels}
        />
      ) : null}
    </>
  );
}
