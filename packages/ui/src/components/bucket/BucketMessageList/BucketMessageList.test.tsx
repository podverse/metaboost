import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { BucketMessageListLabels } from './BucketMessageList';
import { BucketMessageList } from './BucketMessageList';

const labels: BucketMessageListLabels = {
  emptyMessage: 'Empty label',
  deleteLabel: 'Delete label',
  blockSenderLabel: 'Block label',
  card: {
    anonymousLabel: 'Anon label',
    miniBreadcrumbAriaLabel: 'Crumb label',
    messageMenuAriaLabel: 'Menu label',
    detailsOpenLabel: 'Open label',
    detailsCloseLabel: 'Close label',
  },
};

describe('BucketMessageList', () => {
  it('renders the empty label and no hardcoded empty sentences', () => {
    render(<BucketMessageList labels={labels} messages={[]} variant="public" />);

    expect(screen.getByText('Empty label')).toBeTruthy();
    expect(screen.queryByText('No messages yet.')).toBeNull();
    expect(screen.queryByText('No public messages yet.')).toBeNull();
  });

  it('renders the anonymous label when the sender name is missing and there are no details', () => {
    render(
      <BucketMessageList
        labels={labels}
        variant="management"
        messages={[
          {
            id: 'msg-1',
            senderName: null,
            body: 'Hello',
            createdAt: '2026-01-15T15:04:00.000Z',
          },
        ]}
      />
    );

    expect(screen.getByText('Anon label')).toBeTruthy();
    expect(screen.queryByText('Open label')).toBeNull();
  });

  it('renders the open and close detail labels when a details section is present', () => {
    render(
      <BucketMessageList
        labels={labels}
        variant="management"
        messages={[
          {
            id: 'msg-1',
            senderName: 'Sender',
            body: 'Hello',
            createdAt: '2026-01-15T15:04:00.000Z',
            detailsSections: [
              {
                title: 'Payment',
                items: [{ label: 'Amount', value: '10.00' }],
              },
            ],
          },
        ]}
      />
    );

    expect(screen.getByText('Open label')).toBeTruthy();
    expect(screen.getByText('Close label')).toBeTruthy();
  });

  it('calls delete and block sender from the overflow menu', () => {
    const onDelete = vi.fn();
    const onBlockSender = vi.fn();

    render(
      <BucketMessageList
        labels={labels}
        variant="management"
        bucketId="bucket-1"
        onDelete={onDelete}
        onBlockSender={onBlockSender}
        messages={[
          {
            id: 'msg-1',
            senderName: 'Sender',
            senderGuid: 'sender-guid-1',
            body: 'Hello',
            createdAt: '2026-01-15T15:04:00.000Z',
          },
        ]}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Menu label' }));
    expect(screen.getByRole('menuitem', { name: 'Delete label' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Block label' })).toBeTruthy();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete label' }));
    expect(onDelete).toHaveBeenCalledWith('msg-1');

    fireEvent.click(screen.getByRole('button', { name: 'Menu label' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Block label' }));
    expect(onBlockSender).toHaveBeenCalledWith('msg-1', 'sender-guid-1', 'Sender');
  });
});
