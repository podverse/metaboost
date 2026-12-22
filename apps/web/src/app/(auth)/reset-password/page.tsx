'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { getRateLimitRetrySeconds, webAuth } from '@metaboost/helpers-requests';
import { RateLimitModal, ResetPasswordForm } from '@metaboost/ui';

import { getRuntimeConfig } from '../../../config/runtime-config-store';
import { getApiBaseUrl } from '../../../lib/api-client';
import { getWebAccountSignupModeCapabilities } from '../../../lib/authMode';
import { ROUTES } from '../../../lib/routes';
import { useAuthValidation } from '../../../lib/useAuthValidation';
import { usePasswordStrengthLabels } from '../../../lib/usePasswordStrengthLabels';
import { useRateLimitModalLabels } from '../../../lib/useRateLimitModalLabels';

function ResetPasswordContent() {
  const locale = useLocale();
  const tErrors = useTranslations('errors');
  const tReset = useTranslations('ui.auth.resetPassword');
  const tCommon = useTranslations('common');
  const tFormLinks = useTranslations('ui.formLinks');
  const passwordStrengthLabels = usePasswordStrengthLabels();
  const { validatePassword } = useAuthValidation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenFromQuery = searchParams.get('token') ?? '';
  const [token, setToken] = useState(tokenFromQuery);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showRateLimitModal, setShowRateLimitModal] = useState(false);
  const [rateLimitRetrySeconds, setRateLimitRetrySeconds] = useState<number | undefined>(undefined);
  const rateLimitLabels = useRateLimitModalLabels(rateLimitRetrySeconds);
  const runtimeConfig = getRuntimeConfig();
  const accountSignupModeCapabilities = getWebAccountSignupModeCapabilities(
    runtimeConfig.env.NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE
  );

  useEffect(() => {
    if (!accountSignupModeCapabilities.canUseEmailVerificationFlows) {
      router.replace(ROUTES.LOGIN);
    }
  }, [accountSignupModeCapabilities.canUseEmailVerificationFlows, router]);

  if (!accountSignupModeCapabilities.canUseEmailVerificationFlows) {
    return null;
  }

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    const tErr = token.trim() === '' ? tErrors('resetTokenRequired') : null;
    const pErr = validatePassword(password);
    const cErr =
      password !== confirmPassword
        ? tErrors('passwordsDoNotMatch')
        : validatePassword(confirmPassword, tCommon('confirmNewPassword'));
    setTokenError(tErr);
    setPasswordError(pErr);
    setConfirmError(cErr);
    if (tErr !== null || pErr !== null || cErr !== null) return;

    setLoading(true);
    const baseUrl = getApiBaseUrl();
    const res = await webAuth.resetPassword(
      baseUrl,
      {
        token: token.trim(),
        newPassword: password,
      },
      { locale }
    );
    setLoading(false);

    if (res.ok) {
      router.push(ROUTES.LOGIN);
    } else if (res.status === 429) {
      setRateLimitRetrySeconds(
        getRateLimitRetrySeconds('auth:resetPassword', res.error?.retryAfterSeconds)
      );
      setShowRateLimitModal(true);
    } else {
      setSubmitError(res.error?.message ?? tErrors('resetFailed'));
    }
  };

  return (
    <>
      <RateLimitModal
        open={showRateLimitModal}
        onClose={() => setShowRateLimitModal(false)}
        labels={rateLimitLabels}
      />
      <ResetPasswordForm
        labels={{
          title: tCommon('resetPassword'),
          tokenLabel: tReset('token'),
          tokenPlaceholder: tReset('tokenPlaceholder'),
          newPasswordLabel: tCommon('newPassword'),
          passwordPlaceholder: tCommon('placeholderPassword'),
          confirmPasswordLabel: tCommon('confirmNewPassword'),
          submitLabel: tCommon('resetPassword'),
          backToLoginLabel: tCommon('backToLogin'),
        }}
        separatorLabel={tFormLinks('separator')}
        passwordStrengthLabels={passwordStrengthLabels}
        token={token}
        password={password}
        confirmPassword={confirmPassword}
        onTokenChange={setToken}
        onPasswordChange={setPassword}
        onConfirmPasswordChange={setConfirmPassword}
        onSubmit={handleSubmit}
        loading={loading}
        tokenError={tokenError}
        passwordError={passwordError}
        confirmError={confirmError}
        submitError={submitError}
        loginHref={ROUTES.LOGIN}
      />
    </>
  );
}

export default function ResetPasswordPage() {
  return <ResetPasswordContent />;
}
