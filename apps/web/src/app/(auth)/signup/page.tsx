'use client';

import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { USERNAME_MAX_LENGTH } from '@metaboost/helpers';
import { getRateLimitRetrySeconds, webAuth } from '@metaboost/helpers-requests';
import { RateLimitModal, SignupForm } from '@metaboost/ui';

import { getRuntimeConfig } from '../../../config/runtime-config-store';
import { mapAuthPayloadToUser, useAuth } from '../../../context/AuthContext';
import { getApiBaseUrl } from '../../../lib/api-client';
import { parseAuthEnvelope } from '../../../lib/auth-user';
import { getWebAccountSignupModeCapabilities } from '../../../lib/authMode';
import { ROUTES } from '../../../lib/routes';
import { useAuthValidation } from '../../../lib/useAuthValidation';
import { usePasswordStrengthLabels } from '../../../lib/usePasswordStrengthLabels';
import { useRateLimitModalLabels } from '../../../lib/useRateLimitModalLabels';

export default function SignupPage() {
  const locale = useLocale();
  const tErrors = useTranslations('errors');
  const tSignup = useTranslations('ui.auth.signup');
  const tCommon = useTranslations('common');
  const tFormLinks = useTranslations('ui.formLinks');
  const passwordStrengthLabels = usePasswordStrengthLabels();
  const { validateEmail, validatePassword } = useAuthValidation();
  const { setSession } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [usernameError, setUsernameError] = useState<string | null>(null);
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
    if (!accountSignupModeCapabilities.canPublicSignup) {
      router.replace(ROUTES.LOGIN);
    }
  }, [accountSignupModeCapabilities.canPublicSignup, router]);

  if (!accountSignupModeCapabilities.canPublicSignup) {
    return null;
  }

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
    const eErr = validateEmail(email);
    const uErr = validateUsername(username);
    const pErr = validatePassword(password);
    const cErr =
      password !== confirmPassword
        ? tErrors('passwordsDoNotMatch')
        : validatePassword(confirmPassword, tSignup('confirmPassword'));
    setEmailError(eErr);
    setUsernameError(uErr);
    setPasswordError(pErr);
    setConfirmError(cErr);
    if (eErr !== null || uErr !== null || pErr !== null || cErr !== null) return;

    setLoading(true);
    const baseUrl = getApiBaseUrl();
    const res = await webAuth.signup(
      baseUrl,
      {
        email,
        username: username.trim(),
        password,
        displayName: displayName.trim() === '' ? null : displayName.trim(),
      },
      { locale }
    );
    setLoading(false);

    if (res.ok) {
      const parsed = res.data !== undefined ? parseAuthEnvelope(res.data) : null;
      if (parsed !== null) {
        setSession(mapAuthPayloadToUser(parsed));
        router.push(ROUTES.DASHBOARD);
      } else {
        router.push(`${ROUTES.LOGIN}?checkEmail=1`);
      }
    } else if (res.status === 429) {
      setRateLimitRetrySeconds(
        getRateLimitRetrySeconds('auth:signup', res.error?.retryAfterSeconds)
      );
      setShowRateLimitModal(true);
    } else {
      const msg = res.error?.message ?? tErrors('signupFailed');
      setSubmitError(
        res.status === 409 && msg.toLowerCase().includes('username')
          ? tSignup('usernameAlreadyInUse')
          : msg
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
      <SignupForm
        labels={{
          title: tCommon('signUp'),
          emailLabel: tCommon('email'),
          emailPlaceholder: tCommon('placeholderEmail'),
          usernameLabel: tCommon('username'),
          usernamePlaceholder: tSignup('placeholderUsername'),
          displayNameLabel: tSignup('displayName'),
          displayNamePlaceholder: tCommon('placeholderDisplayName'),
          passwordLabel: tCommon('password'),
          passwordPlaceholder: tCommon('placeholderPassword'),
          confirmPasswordLabel: tSignup('confirmPassword'),
          submitLabel: tCommon('signUp'),
          logInLabel: tCommon('logIn'),
          prefix: tSignup('prefix'),
        }}
        separatorLabel={tFormLinks('separator')}
        passwordStrengthLabels={passwordStrengthLabels}
        email={email}
        username={username}
        password={password}
        confirmPassword={confirmPassword}
        displayName={displayName}
        onEmailChange={setEmail}
        onUsernameChange={setUsername}
        onPasswordChange={setPassword}
        onConfirmPasswordChange={setConfirmPassword}
        onDisplayNameChange={setDisplayName}
        onSubmit={handleSubmit}
        loading={loading}
        emailError={emailError}
        usernameError={usernameError}
        passwordError={passwordError}
        confirmError={confirmError}
        submitError={submitError}
        loginHref={ROUTES.LOGIN}
      />
    </>
  );
}
