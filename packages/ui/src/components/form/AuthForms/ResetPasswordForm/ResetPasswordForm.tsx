import { isPasswordValid } from '@metaboost/helpers';

import { Button } from '../../Button/index';
import type { FormLinkComponent } from '../../Form/index';
import { Form, FormLinks } from '../../Form/index';
import { Input } from '../../Input/index';
import type { PasswordStrengthMeterLabels } from '../../PasswordStrengthMeter/index';
import { PasswordStrengthMeter } from '../../PasswordStrengthMeter/index';

export type ResetPasswordFormLabels = {
  title: string;
  tokenLabel: string;
  tokenPlaceholder: string;
  newPasswordLabel: string;
  passwordPlaceholder: string;
  confirmPasswordLabel: string;
  submitLabel: string;
  backToLoginLabel: string;
};

export type ResetPasswordFormProps = {
  labels: ResetPasswordFormLabels;
  separatorLabel: string;
  passwordStrengthLabels: PasswordStrengthMeterLabels;
  token: string;
  password: string;
  confirmPassword: string;
  onTokenChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onSubmit: (e: React.SubmitEvent<HTMLFormElement>) => void;
  loading: boolean;
  tokenError?: string | null;
  passwordError?: string | null;
  confirmError?: string | null;
  submitError?: string | null;
  loginHref: string;
  /** Optional override for the link component used in form links (defaults to Next.js Link). */
  LinkComponent?: FormLinkComponent;
};

export function ResetPasswordForm({
  labels,
  separatorLabel,
  passwordStrengthLabels,
  token,
  password,
  confirmPassword,
  onTokenChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onSubmit,
  loading,
  tokenError,
  passwordError,
  confirmError,
  submitError,
  loginHref,
  LinkComponent,
}: ResetPasswordFormProps) {
  return (
    <Form title={labels.title} submitError={submitError} onSubmit={onSubmit}>
      <Input
        label={labels.tokenLabel}
        type="text"
        value={token}
        onChange={onTokenChange}
        placeholder={labels.tokenPlaceholder}
        error={tokenError}
        disabled={loading}
      />
      <Input
        label={labels.newPasswordLabel}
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
        items={[{ href: loginHref, children: labels.backToLoginLabel }]}
        separatorLabel={separatorLabel}
      />
    </Form>
  );
}
