'use client';

import type { MessageCardLabels } from '@metaboost/ui';
import { MessageCard, Stack, Text } from '@metaboost/ui';

import styles from './BucketMessageList.module.scss';

export type BucketMessageListItem = {
  id: string;
  senderName: string | null;
  /** Boost sender UUID from app meta; omit or empty when unknown / anonymous for block-sender UX. */
  senderGuid?: string | null;
  body: string;
  createdAt: string;
  bucketId?: string;
  amountLine?: string | null;
  appName?: string | null;
  detailsSections?: Array<{
    title: string;
    items: Array<{ label: string; value: string }>;
  }>;
  miniBreadcrumbItems?: Array<{ label: string; href: string }>;
  verificationStatus?: {
    iconClassName: string;
    label: string;
    tone: 'success' | 'info' | 'warning' | 'danger';
  };
};

export type BucketMessageListLabels = {
  emptyMessage: string;
  deleteLabel: string;
  blockSenderLabel: string;
  card: MessageCardLabels;
};

export type BucketMessageListProps = {
  labels: BucketMessageListLabels;
  messages: BucketMessageListItem[];
  variant: 'management' | 'public';
  bucketId?: string;
  /** When provided, called on delete. The parent may refetch and pass the next messages list. */
  onDelete?: (messageId: string) => void | Promise<void>;
  /** Block sender moderation (requires message delete permission server-side). */
  onBlockSender?: (
    messageId: string,
    senderGuid: string,
    labelSnapshot: string | null
  ) => void | Promise<void>;
};

export function BucketMessageList({
  labels,
  messages,
  variant,
  bucketId,
  onDelete,
  onBlockSender,
}: BucketMessageListProps) {
  const showActions = variant === 'management' && bucketId !== undefined;

  if (messages.length === 0) {
    return <Text variant="muted">{labels.emptyMessage}</Text>;
  }

  return (
    <Stack>
      {messages.map((m) => {
        const senderGuid = m.senderGuid;
        const blockSender =
          onBlockSender !== undefined &&
          senderGuid !== undefined &&
          senderGuid !== null &&
          senderGuid !== ''
            ? {
                label: labels.blockSenderLabel,
                onBlock: () => {
                  void onBlockSender(m.id, senderGuid, m.senderName ?? null);
                },
              }
            : undefined;

        return (
          <MessageCard
            key={m.id}
            labels={labels.card}
            senderName={m.senderName}
            createdAt={m.createdAt}
            body={m.body}
            amountLine={m.amountLine}
            appName={m.appName}
            bodyVariant="full"
            verificationStatus={m.verificationStatus}
            detailsSections={m.detailsSections}
            miniBreadcrumbItems={m.miniBreadcrumbItems}
            className={styles.messageCardWrap}
            overflowMenu={
              showActions && onDelete !== undefined
                ? {
                    deleteLabel: labels.deleteLabel,
                    onDelete: () => {
                      void onDelete(m.id);
                    },
                    ...(blockSender !== undefined ? { blockSender } : {}),
                  }
                : undefined
            }
          />
        );
      })}
    </Stack>
  );
}
