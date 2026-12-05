import type { Meta, StoryObj } from '@storybook/react-vite';

import type { BucketMessageListLabels } from './BucketMessageList';
import { BucketMessageList } from './BucketMessageList';

const labels: BucketMessageListLabels = {
  emptyMessage: 'No messages yet.',
  deleteLabel: 'Delete',
  blockSenderLabel: 'Block sender',
  card: {
    anonymousLabel: 'Anonymous',
    miniBreadcrumbAriaLabel: 'Messages',
    messageMenuAriaLabel: 'Open message actions menu',
    detailsOpenLabel: 'Show details',
    detailsCloseLabel: 'Hide details',
  },
};

const meta: Meta<typeof BucketMessageList> = {
  component: BucketMessageList,
  tags: ['autodocs'],
};

export default meta;

type Story = StoryObj<typeof BucketMessageList>;

export const WithMessages: Story = {
  args: {
    labels,
    variant: 'management',
    bucketId: 'bucket-1',
    onDelete: () => {},
    messages: [
      {
        id: 'msg-1',
        senderName: 'Sender',
        body: 'Thanks for the boost.',
        createdAt: '2026-01-15T15:04:00.000Z',
      },
    ],
  },
};

export const Empty: Story = {
  args: {
    labels,
    variant: 'management',
    messages: [],
  },
};
