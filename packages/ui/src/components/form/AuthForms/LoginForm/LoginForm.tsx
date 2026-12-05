import { Button } from '../../Button/index';
import type { FormLinkComponent } from '../../Form/index';
import { Form, FormLinks } from '../../Form/index';
import { Input } from '../../Input/index';

export type LoginFormLabels = {
  title: string;
  identifierLabel: string;
  identifierPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  submitLabel: string;
  signUpLabel: string;
  forgotPasswordLabel: string;
};

export type LoginFormProps = {
  labels: LoginFormLabels;
  separatorLabel: string;
  email: string;
  password: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (e: React.SubmitEvent<HTMLFormElement>) => void;
  loading: boolean;
  emailError?: string | null;
  passwordError?: string | null;
  submitError?: string | null;
  /** When omitted, the sign-up link is not rendered. */
  signupHref?: string;
  /** When omitted, the forgot-password link is not rendered. */
  forgotPasswordHref?: string;
  /** Optional override for the link component used in form links (defaults to Next.js Link). */
  LinkComponent?: FormLinkComponent;
};

export function LoginForm({
  labels,
  separatorLabel,
  email,
  password,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  loading,
  emailError,
  passwordError,
  submitError,
  signupHref,
  forgotPasswordHref,
  LinkComponent,
}: LoginFormProps) {
  const linkItems = [
    signupHref !== undefined ? { href: signupHref, children: labels.signUpLabel } : null,
    forgotPasswordHref !== undefined
      ? { href: forgotPasswordHref, children: labels.forgotPasswordLabel }
      : null,
  ].filter((item): item is { href: string; children: string } => item !== null);
  return (
    <Form title={labels.title} submitError={submitError} onSubmit={onSubmit}>
      <Input
        label={labels.identifierLabel}
        type="text"
        value={email}
        onChange={onEmailChange}
        placeholder={labels.identifierPlaceholder}
        error={emailError}
        autoComplete="username"
        disabled={loading}
      />
      <Input
        label={labels.passwordLabel}
        type="password"
        value={password}
        onChange={onPasswordChange}
        placeholder={labels.passwordPlaceholder}
        error={passwordError}
        autoComplete="current-password"
        disabled={loading}
      />
      <Button type="submit" variant="primary" loading={loading}>
        {labels.submitLabel}
      </Button>
      {linkItems.length > 0 && (
        <FormLinks
          {...(LinkComponent !== undefined && { LinkComponent })}
          items={linkItems}
          separatorLabel={separatorLabel}
        />
      )}
    </Form>
  );
}
