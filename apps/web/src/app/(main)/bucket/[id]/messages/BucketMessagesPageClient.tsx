'use client';

import { useRouter } from 'next/navigation';

import { webBuckets } from '@metaboost/helpers-requests';
import type { BreadcrumbItem, BucketMessageListItem, BucketMessageListLabels } from '@metaboost/ui';
import { BucketMessagesPageContent } from '@metaboost/ui';

import { getApiBaseUrl } from '../../../../../lib/api-client';

export type BucketMessagesPageClientProps = {
  bucketId: string;
  bucketName: string;
  bucketDetailHref: string;
  /** Parent buckets in hierarchy order (root first) for breadcrumbs. */
  ancestorItems?: BreadcrumbItem[];
  messages: BucketMessageListItem[];
  messagesTitle: string;
  messagesAriaLabel: string;
  labels: BucketMessageListLabels;
};

export function BucketMessagesPageClient({
  bucketId,
  bucketName,
  bucketDetailHref,
  ancestorItems = [],
  messages,
  messagesTitle,
  messagesAriaLabel,
  labels,
}: BucketMessagesPageClientProps) {
  const router = useRouter();

  const handleDelete = async (messageId: string): Promise<void> => {
    const baseUrl = getApiBaseUrl();
    const res = await webBuckets.reqDeleteBucketMessage(baseUrl, bucketId, messageId);
    if (res.ok) {
      router.refresh();
    }
  };

  return (
    <BucketMessagesPageContent
      ancestorItems={ancestorItems}
      bucketName={bucketName}
      bucketDetailHref={bucketDetailHref}
      messagesAriaLabel={messagesAriaLabel}
      messagesTitle={messagesTitle}
      messages={messages}
      bucketId={bucketId}
      labels={labels}
      onDelete={handleDelete}
    />
  );
}
