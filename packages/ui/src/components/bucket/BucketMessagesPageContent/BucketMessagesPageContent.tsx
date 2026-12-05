'use client';

import { ContentPageLayout } from '../../layout/ContentPageLayout/index';
import type { BreadcrumbItem } from '../../navigation/Breadcrumbs/index';
import type { BucketMessageListItem, BucketMessageListLabels } from '../BucketMessageList/index';
import { BucketMessageList } from '../BucketMessageList/index';
import { BucketMessagesBreadcrumbs } from '../BucketMessagesBreadcrumbs/index';

/**
 * Shared bucket messages page content for web and management-web.
 * Renders breadcrumbs, the title, and the message list.
 */
export type BucketMessagesPageContentProps = {
  /** Optional segments before ancestry in breadcrumbs (e.g. Dashboard). */
  leadingBreadcrumbItems?: BreadcrumbItem[];
  /** Optional parent buckets in hierarchy order (root first) for breadcrumbs. */
  ancestorItems?: BreadcrumbItem[];
  bucketName: string;
  bucketDetailHref: string;
  messagesAriaLabel: string;
  messagesTitle: string;
  messages: BucketMessageListItem[];
  bucketId: string;
  labels: BucketMessageListLabels;
  onDelete?: (messageId: string) => void | Promise<void>;
};

export function BucketMessagesPageContent({
  leadingBreadcrumbItems = [],
  ancestorItems = [],
  bucketName,
  bucketDetailHref,
  messagesAriaLabel,
  messagesTitle,
  messages,
  bucketId,
  labels,
  onDelete,
}: BucketMessagesPageContentProps) {
  return (
    <ContentPageLayout
      breadcrumbs={
        <BucketMessagesBreadcrumbs
          leadingItems={leadingBreadcrumbItems}
          ancestorItems={ancestorItems}
          bucketName={bucketName}
          bucketDetailHref={bucketDetailHref}
          currentPageLabel={messagesTitle}
          messagesAriaLabel={messagesAriaLabel}
        />
      }
      title={messagesTitle}
      contentMaxWidth="readable"
    >
      <BucketMessageList
        messages={messages}
        variant="management"
        bucketId={bucketId}
        labels={labels}
        onDelete={onDelete}
      />
    </ContentPageLayout>
  );
}
