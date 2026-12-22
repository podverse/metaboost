'use client';

import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';

import { AUTH_MESSAGE_LOGIN_FAILED } from '@metaboost/helpers';
import type { PublicAdminInvitation } from '@metaboost/helpers-requests';
import { webInvitations } from '@metaboost/helpers-requests';
import {
  Button,
  CenterInViewport,
  LoginForm,
  RateLimitModal,
  Row,
  Stack,
  Text,
} from '@metaboost/ui';

import { useAuth } from '../../../../context/AuthContext';
import { getApiBaseUrl } from '../../../../lib/api-client';
import { bucketDetailRoute, ROUTES } from '../../../../lib/routes';
import { useLoginFormLabels } from '../../../../lib/useLoginFormLabels';
import { useRateLimitModalLabels } from '../../../../lib/useRateLimitModalLabels';

export function InvitePageClient() {
  const params = useParams();
  const router = useRouter();
  const token = typeof params?.token === 'string' ? params.token : '';
  const { user, login } = useAuth();
  const t = useTranslations('invite');
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');

  const [invitation, setInvitation] = useState<PublicAdminInvitation | null>(null);
  const [loadingInvitation, setLoadingInvitation] = useState(true);
  const [invitationError, setInvitationError] = useState<string | null>(null);
  const [showLoginForm, setShowLoginForm] = useState(false);
  const [acceptRejectLoading, setAcceptRejectLoading] = useState<'accept' | 'reject' | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [showRateLimitModal, setShowRateLimitModal] = useState(false);
  const [rateLimitRetrySeconds, setRateLimitRetrySeconds] = useState<number | undefined>(undefined);
  const rateLimitLabels = useRateLimitModalLabels(rateLimitRetrySeconds);
  const { labels, separatorLabel } = useLoginFormLabels();

  const fetchInvitation = useCallback(async () => {
    if (token === '') {
      setInvitationError('Invalid link');
      setLoadingInvitation(false);
      return;
    }
    setLoadingInvitation(true);
    setInvitationError(null);
    const baseUrl = getApiBaseUrl();
    try {
      const res = await webInvitations.reqFetchAdminInvitation(baseUrl, token);
      if (res.status === 404 || res.status === 410) {
        setInvitationError(res.ok ? 'Invitation not found or no longer valid' : res.error.message);
        setInvitation(null);
        setLoadingInvitation(false);
        return;
      }
      if (!res.ok) {
        setInvitationError('Failed to load invitation');
        setLoadingInvitation(false);
        return;
      }
      if (res.data?.invitation !== undefined) {
        setInvitation(res.data.invitation);
      } else {
        setInvitationError('Invalid response');
      }
    } catch {
      setInvitationError('Network error');
    } finally {
      setLoadingInvitation(false);
    }
  }, [token]);

  useEffect(() => {
    fetchInvitation();
  }, [fetchInvitation]);

  const handleLoginSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    const result = await login(loginEmail, loginPassword);
    setLoginLoading(false);
    if (result.ok) {
      setShowLoginForm(false);
    } else if (result.rateLimit !== undefined) {
      setRateLimitRetrySeconds(result.rateLimit.retryAfterSeconds);
      setShowRateLimitModal(true);
    } else {
      setLoginError(
        result.message === AUTH_MESSAGE_LOGIN_FAILED ? tErrors('loginFailed') : result.message
      );
    }
  };

  const handleAccept = async () => {
    if (invitation === null || user === null) return;
    setAcceptRejectLoading('accept');
    setResultMessage(null);
    const baseUrl = getApiBaseUrl();
    try {
      const res = await webInvitations.reqPostAcceptAdminInvitation(baseUrl, token);
      if (res.ok) {
        const data = res.data;
        const idText =
          typeof data?.bucketIdText === 'string' ? data.bucketIdText : invitation.bucketIdText;
        if (data?.alreadyOwner === true) {
          setResultMessage(t('youAreOwner'));
        } else if (data?.alreadyAdmin === true) {
          setResultMessage(t('alreadyAdmin'));
        } else {
          setResultMessage(t('accepted'));
        }
        if (typeof idText === 'string') {
          setTimeout(
            () => router.push(bucketDetailRoute(idText)),
            data?.alreadyOwner === true ? 800 : 1500
          );
        } else {
          setTimeout(() => router.push(ROUTES.DASHBOARD), 1500);
        }
      } else {
        setResultMessage(res.error.message !== '' ? res.error.message : t('acceptFailed'));
      }
    } catch {
      setResultMessage('Network error');
    } finally {
      setAcceptRejectLoading(null);
    }
  };

  const handleReject = async () => {
    if (invitation === null || user === null) return;
    setAcceptRejectLoading('reject');
    setResultMessage(null);
    const baseUrl = getApiBaseUrl();
    try {
      const res = await webInvitations.reqPostRejectAdminInvitation(baseUrl, token);
      if (res.ok) {
        setResultMessage(t('rejected'));
        setInvitation(null);
        setInvitationError(t('linkInvalidAfterReject'));
      } else {
        setResultMessage(res.error.message !== '' ? res.error.message : t('rejectFailed'));
      }
    } catch {
      setResultMessage('Network error');
    } finally {
      setAcceptRejectLoading(null);
    }
  };

  if (loadingInvitation) {
    return (
      <CenterInViewport contentMaxWidth="readable" contentTextAlign="center">
        <Stack>
          <Text>{t('loading')}</Text>
        </Stack>
      </CenterInViewport>
    );
  }

  if (invitationError !== null && invitation === null) {
    return (
      <CenterInViewport contentMaxWidth="readable" contentTextAlign="center">
        <Stack>
          <Text variant="error" as="p">
            {invitationError}
          </Text>
          <Button variant="secondary" onClick={() => router.push(ROUTES.HOME)}>
            {tErrors('return_to_home_page')}
          </Button>
        </Stack>
      </CenterInViewport>
    );
  }

  if (invitation === null) {
    return null;
  }

  return (
    <>
      <RateLimitModal
        open={showRateLimitModal}
        onClose={() => setShowRateLimitModal(false)}
        labels={rateLimitLabels}
      />
      <CenterInViewport contentMaxWidth="readable" contentTextAlign="center">
        <Stack alignItems="center">
          <h2>{t('title')}</h2>
          <Text as="p">
            {t('invitedTo')} <strong>{invitation.bucketName ?? invitation.bucketId}</strong>
          </Text>
          {user === null ? (
            <>
              <Text as="p" variant="muted">
                {t('loginRequired')}
              </Text>
              {!showLoginForm ? (
                <Button variant="primary" onClick={() => setShowLoginForm(true)}>
                  {tCommon('logIn')}
                </Button>
              ) : (
                <LoginForm
                  labels={labels}
                  separatorLabel={separatorLabel}
                  email={loginEmail}
                  password={loginPassword}
                  onEmailChange={setLoginEmail}
                  onPasswordChange={setLoginPassword}
                  onSubmit={handleLoginSubmit}
                  loading={loginLoading}
                  submitError={loginError}
                  signupHref={ROUTES.SIGNUP}
                  forgotPasswordHref={ROUTES.FORGOT_PASSWORD}
                />
              )}
            </>
          ) : (
            <>
              {resultMessage !== null && (
                <Text as="p" variant="muted" role="status">
                  {resultMessage}
                </Text>
              )}
              {resultMessage === null && (
                <Row>
                  <Button
                    variant="secondary"
                    onClick={handleReject}
                    loading={acceptRejectLoading === 'reject'}
                  >
                    {t('reject')}
                  </Button>
                  <Button
                    variant="primary"
                    onClick={handleAccept}
                    loading={acceptRejectLoading === 'accept'}
                  >
                    {t('accept')}
                  </Button>
                </Row>
              )}
            </>
          )}
        </Stack>
      </CenterInViewport>
    </>
  );
}
