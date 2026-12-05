import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { ConfirmDeleteModal } from './ConfirmDeleteModal';

const actionLabels = {
  cancel: 'Cancel',
  delete: 'Delete',
  closeAriaLabel: 'Close',
};

const meta: Meta<typeof ConfirmDeleteModal> = {
  component: ConfirmDeleteModal,
  tags: ['autodocs'],
  argTypes: {
    open: { control: 'boolean' },
    confirmLoading: { control: 'boolean' },
  },
  render: (args) => <ConfirmDeleteModal {...args} onConfirm={() => {}} onCancel={() => {}} />,
};

export default meta;

type Story = StoryObj<typeof ConfirmDeleteModal>;

export const Closed: Story = {
  args: {
    open: false,
    labels: {
      ...actionLabels,
      message: 'Are you sure you want to delete My Bucket? This cannot be undone.',
    },
    onConfirm: () => {},
    onCancel: () => {},
  },
};

export const Open: Story = {
  args: {
    open: true,
    labels: {
      ...actionLabels,
      message: 'Are you sure you want to delete My Bucket? This cannot be undone.',
    },
    onConfirm: () => {},
    onCancel: () => {},
  },
};

export const OpenWithFallbackName: Story = {
  args: {
    open: true,
    labels: {
      ...actionLabels,
      message: 'Are you sure you want to delete this bucket? This cannot be undone.',
    },
    onConfirm: () => {},
    onCancel: () => {},
  },
};

export const ConfirmLoading: Story = {
  args: {
    open: true,
    labels: {
      ...actionLabels,
      message: 'Are you sure you want to delete Item to delete? This cannot be undone.',
    },
    confirmLoading: true,
    onConfirm: () => {},
    onCancel: () => {},
  },
};

export const Interactive: Story = {
  render: function InteractiveRender() {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    return (
      <div>
        <button type="button" onClick={() => setOpen(true)}>
          Open modal
        </button>
        <ConfirmDeleteModal
          open={open}
          labels={{
            ...actionLabels,
            message: 'Are you sure you want to delete My Bucket? This cannot be undone.',
          }}
          confirmLoading={loading}
          onConfirm={() => {
            setLoading(true);
            setTimeout(() => {
              setLoading(false);
              setOpen(false);
            }, 1000);
          }}
          onCancel={() => setOpen(false)}
        />
      </div>
    );
  },
};
