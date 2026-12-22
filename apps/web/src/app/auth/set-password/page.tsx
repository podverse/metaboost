'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { isPasswordValid, USERNAME_MAX_LENGTH } from '@metaboost/helpers';
import { getRateLimitRetrySeconds, webAuth } from '@metaboost/helpers-requests';
import {
  Button,
  Form,
  FormLinks,
  Input,
  PasswordStrengthMeter,
  RateLimitModal,
} from '@metaboost/ui';

import { getRuntimeConfig } from '../../../config/runtime-config-store';
import { getApiBaseUrl } from '../../../lib/api-client';
import { getWebAccountSignupModeCapabilities } from '../../../lib/authMode';
import { ROUTES } from '../../../lib/routes';
import { useAuthValidation } from '../../../lib/useAuthValidation';
import { usePasswordStrengthLabels } from '../../../lib/usePasswordStrengthLabels';
import { useRateLimitModalLabels } from '../../../lib/useRateLimitModalLabels';

export default function SetPasswordPage() {
  const locale = useLocale();
  const tErrors = useTranslations('errors');
  const tSignup = useTranslations('ui.auth.signup');
  const tReset = useTranslations('ui.auth.resetPassword');
  const tCommon = useTranslations('common');
  const tFormLinks = useTranslations('ui.formLinks');
  const passwordStrengthLabels = usePasswordStrengthLabels();
  const { validateEmail, validatePassword } = useAuthValidation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenFromQuery = searchParams.get('token') ?? '';
  const runtimeConfig = getRuntimeConfig();
  const accountSignupModeCapabilities = getWebAccountSignupModeCapabilities(
    runtimeConfig.env.NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE
  );
  const requiresEmail = accountSignupModeCapabilities.requiresEmailAtInviteCompletion;
  const [token, setToken] = useState(tokenFromQuery);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showRateLimitModal, setShowRateLimitModal] = useState(false);
  const [rateLimitRetrySeconds, setRateLimitRetrySeconds] = useState<number | undefined>(undefined);
  const rateLimitLabels = useRateLimitModalLabels(rateLimitRetrySeconds);

  useEffect(() => {
    if (!accountSignupModeCapabilities.canIssueAdminInviteLink) {
      router.replace(ROUTES.LOGIN);
    }
  }, [accountSignupModeCapabilities.canIssueAdminInviteLink, router]);

  function validateUsername(value: string): string | null {
    const trimmed = value.trim();
    if (trimmed === '') return tSignup('usernameRequired');
    if (trimmed.length > USERNAME_MAX_LENGTH) {
      return tSignup('usernameMaxLength', { max: USERNAME_MAX_LENGTH });
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
      return tSignup('usernameInvalidChars');
    }
    return null;
  }

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    const tokenValidationError = token.trim() === '' ? tErrors('resetTokenRequired') : null;
    const emailValidationError = requiresEmail ? validateEmail(email) : null;
    const usernameValidationError = validateUsername(username);
    const passwordValidationError = validatePassword(password);
    const confirmValidationError =
      password !== confirmPassword
        ? tErrors('passwordsDoNotMatch')
        : validatePassword(confirmPassword, tSignup('confirmPassword'));
    setTokenError(tokenValidationError);
    setEmailError(emailValidationError);
    setUsernameError(usernameValidationError);
    setPasswordError(passwordValidationError);
    setConfirmError(confirmValidationError);
    if (
      tokenValidationError !== null ||
      emailValidationError !== null ||
      usernameValidationError !== null ||
      passwordValidationError !== null ||
      confirmValidationError !== null
    ) {
      return;
    }

    setLoading(true);
    const baseUrl = getApiBaseUrl();
    const res = await webAuth.setPassword(
      baseUrl,
      {
        token: token.trim(),
        newPassword: password,
        username: username.trim(),
        ...(requiresEmail ? { email: email.trim() } : {}),
      },
      { locale }
    );
    setLoading(false);

    if (res.ok) {
      router.push(ROUTES.LOGIN);
    } else if (res.status === 429) {
      setRateLimitRetrySeconds(
        getRateLimitRetrySeconds('auth:setPassword', res.error?.retryAfterSeconds)
      );
      setShowRateLimitModal(true);
    } else {
      setSubmitError(res.error?.message ?? tErrors('resetFailed'));
    }
  };

  if (!accountSignupModeCapabilities.canIssueAdminInviteLink) {
    return null;
  }

  return (
    <>
      <RateLimitModal
        open={showRateLimitModal}
        onClose={() => setShowRateLimitModal(false)}
        labels={rateLimitLabels}
      />
      <Form title={tCommon('resetPassword')} submitError={submitError} onSubmit={handleSubmit}>
        <Input
          label={tReset('token')}
          type="text"
          value={token}
          onChange={setToken}
          placeholder={tReset('tokenPlaceholder')}
          error={tokenError}
          disabled={loading}
        />
        {requiresEmail && (
          <Input
            label={tCommon('email')}
            type="email"
            value={email}
            onChange={setEmail}
            placeholder={tCommon('placeholderEmail')}
            error={emailError}
            autoComplete="email"
            disabled={loading}
          />
        )}
        <Input
          label={tCommon('username')}
          type="text"
          value={username}
          onChange={setUsername}
          placeholder={tSignup('placeholderUsername')}
          error={usernameError}
          autoComplete="username"
          disabled={loading}
        />
        <Input
          label={tCommon('newPassword')}
          type="password"
          value={password}
          onChange={setPassword}
          placeholder={tCommon('placeholderPassword')}
          error={passwordError}
          autoComplete="new-password"
          disabled={loading}
        />
        <PasswordStrengthMeter password={password} labels={passwordStrengthLabels} />
        <Input
          label={tCommon('confirmNewPassword')}
          type="password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder={tCommon('placeholderPassword')}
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
          {tCommon('resetPassword')}
        </Button>
        <FormLinks
          items={[{ href: ROUTES.LOGIN, children: tCommon('backToLogin') }]}
          separatorLabel={tFormLinks('separator')}
        />
      </Form>
    </>
  );
}
