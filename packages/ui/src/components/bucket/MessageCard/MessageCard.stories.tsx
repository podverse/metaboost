import type { Meta, StoryObj } from '@storybook/react-vite';

import type { MessageCardLabels } from './MessageCard';
import { MessageCard } from './MessageCard';

const labels: MessageCardLabels = {
  anonymousLabel: 'Anonymous',
  miniBreadcrumbAriaLabel: 'Messages',
  messageMenuAriaLabel: 'Open message actions menu',
  detailsOpenLabel: 'Show details',
  detailsCloseLabel: 'Hide details',
};

const meta: Meta<typeof MessageCard> = {
  component: MessageCard,
  tags: ['autodocs'],
};

export default meta;

type Story = StoryObj<typeof MessageCard>;

export const WithSender: Story = {
  args: {
    labels,
    senderName: 'Sender',
    createdAt: '2026-01-15T15:04:00.000Z',
    body: 'Thanks for the boost.',
    bodyVariant: 'full',
  },
};

export const AnonymousWithMenu: Story = {
  args: {
    labels,
    senderName: null,
    createdAt: '2026-01-15T15:04:00.000Z',
    body: 'A note without a name.',
    bodyVariant: 'full',
    detailsSections: [
      {
        title: 'Payment',
        items: [{ label: 'Amount', value: '10.00' }],
      },
    ],
    miniBreadcrumbItems: [
      { label: 'Network', href: '/bucket/network' },
      { label: 'Channel', href: '/bucket/channel' },
    ],
    overflowMenu: {
      deleteLabel: 'Delete',
      onDelete: () => {},
      blockSender: {
        label: 'Block sender',
        onBlock: () => {},
      },
    },
  },
};
