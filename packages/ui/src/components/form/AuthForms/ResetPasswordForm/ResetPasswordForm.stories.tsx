import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import type { PasswordStrengthMeterLabels } from '../../PasswordStrengthMeter/index';
import type { ResetPasswordFormLabels } from './ResetPasswordForm';
import { ResetPasswordForm } from './ResetPasswordForm';

const labels: ResetPasswordFormLabels = {
  title: 'Reset password',
  tokenLabel: 'Reset token',
  tokenPlaceholder: 'Paste the token from your email',
  newPasswordLabel: 'New password',
  passwordPlaceholder: '••••••••',
  confirmPasswordLabel: 'Confirm new password',
  submitLabel: 'Reset password',
  backToLoginLabel: 'Back to log in',
};

const separatorLabel = ' • ';

const passwordStrengthLabels: PasswordStrengthMeterLabels = {
  requireLength: 'At least 8 characters',
  requireMix: 'Mix of letters, numbers, and symbols',
  tooShort: 'Too short',
  weak: 'Weak',
  fair: 'Fair',
  good: 'Good',
  strong: 'Strong',
};

const meta: Meta<typeof ResetPasswordForm> = {
  component: ResetPasswordForm,
  tags: ['autodocs'],
  argTypes: {
    loading: { control: 'boolean' },
    tokenError: { control: 'text' },
    passwordError: { control: 'text' },
    confirmError: { control: 'text' },
    submitError: { control: 'text' },
  },
};

export default meta;

type Story = StoryObj<typeof ResetPasswordForm>;

function ResetPasswordFormWrapper(props: React.ComponentProps<typeof ResetPasswordForm>) {
  const [token, setToken] = useState(props.token);
  const [password, setPassword] = useState(props.password);
  const [confirmPassword, setConfirmPassword] = useState(props.confirmPassword);
  return (
    <ResetPasswordForm
      {...props}
      token={token}
      password={password}
      confirmPassword={confirmPassword}
      onTokenChange={setToken}
      onPasswordChange={setPassword}
      onConfirmPasswordChange={setConfirmPassword}
      onSubmit={(e) => e.preventDefault()}
    />
  );
}

export const Default: Story = {
  render: (args) => (
    <ResetPasswordFormWrapper
      {...args}
      labels={labels}
      separatorLabel={separatorLabel}
      passwordStrengthLabels={passwordStrengthLabels}
      token=""
      password=""
      confirmPassword=""
      loginHref="#login"
    />
  ),
  args: {
    loading: false,
  },
};

export const WithErrors: Story = {
  render: (args) => (
    <ResetPasswordFormWrapper
      {...args}
      labels={labels}
      separatorLabel={separatorLabel}
      passwordStrengthLabels={passwordStrengthLabels}
      token=""
      password="short"
      confirmPassword="different"
      loginHref="#login"
    />
  ),
  args: {
    loading: false,
    passwordError: 'Password too short',
    confirmError: 'Passwords do not match',
    submitError: 'Reset failed.',
  },
};

export const Loading: Story = {
  render: (args) => (
    <ResetPasswordFormWrapper
      {...args}
      labels={labels}
      separatorLabel={separatorLabel}
      passwordStrengthLabels={passwordStrengthLabels}
      token="abc123"
      password="••••••••"
      confirmPassword="••••••••"
      loginHref="#login"
    />
  ),
  args: {
    loading: true,
  },
};
