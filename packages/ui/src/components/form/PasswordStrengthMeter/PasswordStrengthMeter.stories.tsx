import type { Meta, StoryObj } from '@storybook/react-vite';

import { PasswordStrengthMeter } from './PasswordStrengthMeter';

const meta: Meta<typeof PasswordStrengthMeter> = {
  component: PasswordStrengthMeter,
  tags: ['autodocs'],
  args: {
    labels: {
      requireLength: 'At least 8 characters',
      requireMix: 'Mix of letters, numbers, and symbols',
      tooShort: 'Too short',
      weak: 'Weak',
      fair: 'Fair',
      good: 'Good',
      strong: 'Strong',
    },
  },
  argTypes: {
    password: { control: 'text' },
  },
};

export default meta;

type Story = StoryObj<typeof PasswordStrengthMeter>;

export const Empty: Story = {
  args: { password: '' },
};

export const TooShort: Story = {
  args: { password: 'ab' },
};

export const Weak: Story = {
  args: { password: 'password' },
};

export const Fair: Story = {
  args: { password: 'Password1' },
};

export const Good: Story = {
  args: { password: 'Password1!' },
};

export const Strong: Story = {
  args: { password: 'Str0ng!P@ssw0rd' },
};
