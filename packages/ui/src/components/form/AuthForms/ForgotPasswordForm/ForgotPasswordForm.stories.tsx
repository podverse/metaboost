import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import type { ForgotPasswordFormLabels } from './ForgotPasswordForm';
import { ForgotPasswordForm } from './ForgotPasswordForm';

const labels: ForgotPasswordFormLabels = {
  title: 'Forgot password',
  emailLabel: 'Email',
  emailPlaceholder: 'you@example.com',
  submitLabel: 'Send reset link',
  successTitle: 'Check your email',
  successMessage: 'If an account exists for that email, we sent a reset link.',
  backToLoginLabel: 'Back to log in',
};

const separatorLabel = ' • ';

const meta: Meta<typeof ForgotPasswordForm> = {
  component: ForgotPasswordForm,
  tags: ['autodocs'],
  argTypes: {
    loading: { control: 'boolean' },
    success: { control: 'boolean' },
    emailError: { control: 'text' },
    submitError: { control: 'text' },
  },
};

export default meta;

type Story = StoryObj<typeof ForgotPasswordForm>;

function ForgotPasswordFormWrapper(props: React.ComponentProps<typeof ForgotPasswordForm>) {
  const [email, setEmail] = useState(props.email);
  return (
    <ForgotPasswordForm
      {...props}
      email={email}
      onEmailChange={setEmail}
      onSubmit={(e) => e.preventDefault()}
    />
  );
}

export const Default: Story = {
  render: (args) => (
    <ForgotPasswordFormWrapper
      {...args}
      labels={labels}
      separatorLabel={separatorLabel}
      email=""
      loginHref="#login"
    />
  ),
  args: { loading: false, success: false },
};

export const Success: Story = {
  render: (args) => (
    <ForgotPasswordFormWrapper
      {...args}
      labels={labels}
      separatorLabel={separatorLabel}
      email="user@example.com"
      loginHref="#login"
    />
  ),
  args: { loading: false, success: true },
};

export const WithErrors: Story = {
  render: (args) => (
    <ForgotPasswordFormWrapper
      {...args}
      labels={labels}
      separatorLabel={separatorLabel}
      email="bad@"
      loginHref="#login"
    />
  ),
  args: {
    loading: false,
    success: false,
    emailError: 'Invalid email format',
    submitError: 'Something went wrong.',
  },
};

export const Loading: Story = {
  render: (args) => (
    <ForgotPasswordFormWrapper
      {...args}
      labels={labels}
      separatorLabel={separatorLabel}
      email="user@example.com"
      loginHref="#login"
    />
  ),
  args: { loading: true, success: false },
};
