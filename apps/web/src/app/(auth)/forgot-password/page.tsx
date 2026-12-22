'use client';

import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useEffect } from 'react';

import { getRateLimitRetrySeconds, webAuth } from '@metaboost/helpers-requests';
import { ForgotPasswordForm, RateLimitModal } from '@metaboost/ui';

import { getRuntimeConfig } from '../../../config/runtime-config-store';
import { getApiBaseUrl } from '../../../lib/api-client';
import { getWebAccountSignupModeCapabilities } from '../../../lib/authMode';
import { ROUTES } from '../../../lib/routes';
import { useAuthValidation } from '../../../lib/useAuthValidation';
import { useRateLimitModalLabels } from '../../../lib/useRateLimitModalLabels';

export default function ForgotPasswordPage() {
  const locale = useLocale();
  const router = useRouter();
  const tErrors = useTranslations('errors');
  const tForgot = useTranslations('ui.auth.forgotPassword');
  const tCommon = useTranslations('common');
  const tFormLinks = useTranslations('ui.formLinks');
  const { validateEmail } = useAuthValidation();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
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
    const eErr = validateEmail(email);
    setEmailError(eErr);
    if (eErr !== null) return;

    setLoading(true);
    const baseUrl = getApiBaseUrl();
    const res = await webAuth.forgotPassword(baseUrl, email, { locale });
    setLoading(false);

    if (res.ok) {
      setSuccess(true);
    } else if (res.status === 429) {
      setRateLimitRetrySeconds(
        getRateLimitRetrySeconds('auth:forgotPassword', res.error?.retryAfterSeconds)
      );
      setShowRateLimitModal(true);
    } else {
      setSubmitError(res.error?.message ?? tErrors('requestFailed'));
    }
  };

  return (
    <>
      <RateLimitModal
        open={showRateLimitModal}
        onClose={() => setShowRateLimitModal(false)}
        labels={rateLimitLabels}
      />
      <ForgotPasswordForm
        labels={{
          title: tForgot('title'),
          emailLabel: tCommon('email'),
          emailPlaceholder: tCommon('placeholderEmail'),
          submitLabel: tForgot('submit'),
          successTitle: tForgot('successTitle'),
          successMessage: tForgot('successMessage'),
          backToLoginLabel: tCommon('backToLogin'),
        }}
        separatorLabel={tFormLinks('separator')}
        email={email}
        onEmailChange={setEmail}
        onSubmit={handleSubmit}
        loading={loading}
        emailError={emailError}
        submitError={submitError}
        success={success}
        loginHref={ROUTES.LOGIN}
      />
    </>
  );
}
