import { SectionWithHeading } from '../../../layout/SectionWithHeading/index';
import { Text } from '../../../layout/Text/index';
import { Button } from '../../Button/index';
import type { FormLinkComponent } from '../../Form/index';
import { Form, FormLinks } from '../../Form/index';
import { Input } from '../../Input/index';

export type ForgotPasswordFormLabels = {
  title: string;
  emailLabel: string;
  emailPlaceholder: string;
  submitLabel: string;
  successTitle: string;
  successMessage: string;
  backToLoginLabel: string;
};

export type ForgotPasswordFormProps = {
  labels: ForgotPasswordFormLabels;
  separatorLabel: string;
  email: string;
  onEmailChange: (value: string) => void;
  onSubmit: (e: React.SubmitEvent<HTMLFormElement>) => void;
  loading: boolean;
  emailError?: string | null;
  submitError?: string | null;
  success: boolean;
  loginHref: string;
  /** Optional override for the link component used in form links (defaults to Next.js Link). */
  LinkComponent?: FormLinkComponent;
};

export function ForgotPasswordForm({
  labels,
  separatorLabel,
  email,
  onEmailChange,
  onSubmit,
  loading,
  emailError,
  submitError,
  success,
  loginHref,
  LinkComponent,
}: ForgotPasswordFormProps) {
  if (success) {
    return (
      <SectionWithHeading title={labels.successTitle}>
        <Text variant="success">{labels.successMessage}</Text>
        <FormLinks
          {...(LinkComponent !== undefined && { LinkComponent })}
          items={[{ href: loginHref, children: labels.backToLoginLabel }]}
          separatorLabel={separatorLabel}
        />
      </SectionWithHeading>
    );
  }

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
      <Button type="submit" variant="primary" loading={loading}>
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
