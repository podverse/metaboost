'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { AUTH_MESSAGE_LOGIN_FAILED, rateLimitRetryDuration } from '@metaboost/helpers';
import { LoginForm, RateLimitModal } from '@metaboost/ui';

import { useAuth } from '../../../context/AuthContext';
import { ROUTES } from '../../../lib/routes';

export default function LoginPage() {
  const tErrors = useTranslations('errors');
  const t = useTranslations('ui.rateLimitModal');
  const tModal = useTranslations('ui.modal');
  const tLogin = useTranslations('ui.auth.login');
  const tCommon = useTranslations('common');
  const tFormLinks = useTranslations('ui.formLinks');
  const { user, loading: authLoading, login } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showRateLimitModal, setShowRateLimitModal] = useState(false);
  const [rateLimitRetrySeconds, setRateLimitRetrySeconds] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (authLoading) return;
    if (user !== null) {
      router.replace(ROUTES.DASHBOARD);
    }
  }, [user, authLoading, router]);

  const duration = rateLimitRetryDuration(rateLimitRetrySeconds);
  let body: string;
  if (duration === undefined) {
    body = t('bodyFallback');
  } else {
    switch (duration.unit) {
      case 'minutes':
        body = t('bodyWithTime', { time: t('timeMinutes', { count: duration.count }) });
        break;
      case 'seconds':
        body = t('bodyWithTime', { time: t('timeSeconds', { count: duration.count }) });
        break;
    }
  }
  const rateLimitLabels = {
    title: t('title'),
    body,
    closeAriaLabel: tModal('ariaClose'),
  };

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    setLoading(true);
    const result = await login(username, password);
    setLoading(false);
    if (result.ok) {
      // Full-page navigation so the next request includes the session cookie (same-origin after login).
      window.location.href = ROUTES.DASHBOARD;
      return;
    } else if (result.rateLimit !== undefined) {
      setRateLimitRetrySeconds(result.rateLimit.retryAfterSeconds);
      setShowRateLimitModal(true);
    } else {
      setSubmitError(
        result.message === AUTH_MESSAGE_LOGIN_FAILED ? tErrors('loginFailed') : result.message
      );
    }
  };

  return (
    <>
      <RateLimitModal
        open={showRateLimitModal}
        onClose={() => setShowRateLimitModal(false)}
        labels={rateLimitLabels}
      />
      <LoginForm
        labels={{
          title: tCommon('logIn'),
          identifierLabel: tCommon('username'),
          identifierPlaceholder: tLogin('placeholderUsername'),
          passwordLabel: tCommon('password'),
          passwordPlaceholder: tCommon('placeholderPassword'),
          submitLabel: tCommon('logIn'),
          signUpLabel: tCommon('signUp'),
          forgotPasswordLabel: tLogin('forgotPassword'),
        }}
        separatorLabel={tFormLinks('separator')}
        email={username}
        password={password}
        onEmailChange={setUsername}
        onPasswordChange={setPassword}
        onSubmit={handleSubmit}
        loading={loading}
        submitError={submitError}
      />
    </>
  );
}
