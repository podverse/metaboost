import { isPasswordValid } from '@metaboost/helpers';

import { Button } from '../../Button/index';
import type { FormLinkComponent } from '../../Form/index';
import { Form, FormLinks } from '../../Form/index';
import { Input } from '../../Input/index';
import type { PasswordStrengthMeterLabels } from '../../PasswordStrengthMeter/index';
import { PasswordStrengthMeter } from '../../PasswordStrengthMeter/index';

export type SignupFormLabels = {
  title: string;
  emailLabel: string;
  emailPlaceholder: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  displayNameLabel: string;
  displayNamePlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  confirmPasswordLabel: string;
  submitLabel: string;
  logInLabel: string;
  prefix: string;
};

export type SignupFormProps = {
  labels: SignupFormLabels;
  separatorLabel: string;
  passwordStrengthLabels: PasswordStrengthMeterLabels;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
  displayName: string;
  onEmailChange: (value: string) => void;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onDisplayNameChange: (value: string) => void;
  onSubmit: (e: React.SubmitEvent<HTMLFormElement>) => void;
  loading: boolean;
  emailError?: string | null;
  usernameError?: string | null;
  passwordError?: string | null;
  confirmError?: string | null;
  submitError?: string | null;
  loginHref: string;
  /** Optional override for the link component used in form links (defaults to Next.js Link). */
  LinkComponent?: FormLinkComponent;
};

export function SignupForm({
  labels,
  separatorLabel,
  passwordStrengthLabels,
  email,
  username,
  password,
  confirmPassword,
  displayName,
  onEmailChange,
  onUsernameChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onDisplayNameChange,
  onSubmit,
  loading,
  emailError,
  usernameError,
  passwordError,
  confirmError,
  submitError,
  loginHref,
  LinkComponent,
}: SignupFormProps) {
  return (
    <Form title={labels.title} submitError={submitError} onSubmit={onSubmit}>
      <Input
        label={labels.emailLabel}
        type="email"
        value={email}
        onChange={onEmailChange}
        placeholder={labels.emailPlaceholder}
        error={emailError}
        autoComplete="email"
        disabled={loading}
      />
      <Input
        label={labels.usernameLabel}
        type="text"
        value={username}
        onChange={onUsernameChange}
        placeholder={labels.usernamePlaceholder}
        error={usernameError}
        autoComplete="username"
        disabled={loading}
      />
      <Input
        label={labels.displayNameLabel}
        type="text"
        value={displayName}
        onChange={onDisplayNameChange}
        placeholder={labels.displayNamePlaceholder}
        autoComplete="name"
        disabled={loading}
      />
      <Input
        label={labels.passwordLabel}
        type="password"
        value={password}
        onChange={onPasswordChange}
        placeholder={labels.passwordPlaceholder}
        error={passwordError}
        autoComplete="new-password"
        disabled={loading}
      />
      <PasswordStrengthMeter password={password} labels={passwordStrengthLabels} />
      <Input
        label={labels.confirmPasswordLabel}
        type="password"
        value={confirmPassword}
        onChange={onConfirmPasswordChange}
        placeholder={labels.passwordPlaceholder}
        error={confirmError}
        autoComplete="new-password"
        disabled={loading}
      />
      <Button
        type="submit"
        variant="primary"
        loading={loading}
        disabled={loading || !isPasswordValid(password)}
      >
        {labels.submitLabel}
      </Button>
      <FormLinks
        {...(LinkComponent !== undefined && { LinkComponent })}
        items={[{ href: loginHref, children: labels.logInLabel }]}
        prefix={labels.prefix}
        separatorLabel={separatorLabel}
      />
    </Form>
  );
}
