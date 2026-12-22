'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import type { ResolvedProductMembership } from '@metaboost/helpers';
import {
  MembershipTier,
  membershipTierToApiBodyValue,
  type PremiumBillingCadence,
  validatePassword,
} from '@metaboost/helpers';
import type { CreateUserBody, ManagementBucket } from '@metaboost/helpers-requests';
import {
  managementWebBuckets,
  managementWebProductMembership,
  managementWebUsers,
} from '@metaboost/helpers-requests';
import {
  Button,
  CheckboxField,
  CopyButton,
  FormActions,
  FormContainer,
  FormSection,
  Input,
  PasswordStrengthMeter,
  Select,
  Stack,
  Text,
} from '@metaboost/ui';

import { getManagementApiBaseUrl } from '../../config/env';
import {
  computeDefaultMembershipExpiresAtInput,
  fallbackProductMembershipFromEnv,
  STORAGE_CADENCE_KEY,
  STORAGE_EXPIRY_KEY,
} from '../../lib/createUserFormDefaults';
import { ROUTES } from '../../lib/routes';
import { usePasswordStrengthLabels } from '../../lib/usePasswordStrengthLabels';

export type UserFormInitialValues = {
  email: string;
  displayName: string;
  membershipTier: MembershipTier;
  membershipExpiresAt: string;
  autoRenew: boolean;
};

export type UserFormProps = {
  mode: 'create' | 'edit';
  userId?: string;
  initialValues?: UserFormInitialValues;
  /** When set in edit mode, only the profile section or only the change-password section is rendered (for tabbed layout). */
  activeEditTab?: 'profile' | 'password';
};

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function UserForm({ mode, userId, initialValues, activeEditTab }: UserFormProps) {
  const router = useRouter();
  const t = useTranslations('common.userForm');
  const tCommon = useTranslations('common');
  const tValidation = useTranslations('ui.validation');
  const passwordStrengthLabels = usePasswordStrengthLabels();
  const apiBaseUrl = getManagementApiBaseUrl();

  const [email, setEmail] = useState(initialValues?.email ?? '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState(initialValues?.displayName ?? '');
  const [membershipTier, setMembershipTier] = useState<MembershipTier>(
    initialValues?.membershipTier ?? MembershipTier.Trial
  );
  const [membershipExpiresAt, setMembershipExpiresAt] = useState(
    initialValues?.membershipExpiresAt ?? ''
  );
  const [autoRenew, setAutoRenew] = useState(initialValues?.autoRenew ?? false);
  const [premiumBillingCadence, setPremiumBillingCadence] =
    useState<PremiumBillingCadence>('annual');
  const [createFormHydrated, setCreateFormHydrated] = useState(false);
  const skipTierCadenceEffect = useRef(true);
  const [resolvedProductMembership, setResolvedProductMembership] =
    useState<ResolvedProductMembership | null>(null);

  const [initialBucketAdminIds, setInitialBucketAdminIds] = useState<string[]>([]);
  const [buckets, setBuckets] = useState<ManagementBucket[]>([]);
  const [createdSetPasswordLink, setCreatedSetPasswordLink] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');

  const [emailTouched, setEmailTouched] = useState(false);
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [newPasswordTouched, setNewPasswordTouched] = useState(false);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [changePasswordError, setChangePasswordError] = useState<string | null>(null);
  const [changePasswordLoading, setChangePasswordLoading] = useState(false);

  useEffect(() => {
    if (mode !== 'create') return;
    let cancelled = false;
    (async () => {
      const res = await managementWebBuckets.listBuckets(apiBaseUrl, { limit: 500 });
      if (cancelled || !res.ok || res.data === undefined) return;
      setBuckets(res.data.buckets);
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, apiBaseUrl]);

  useEffect(() => {
    if (mode !== 'create') {
      return;
    }
    let cancelled = false;
    void (async () => {
      const res = await managementWebProductMembership.getResolvedProductMembership(apiBaseUrl);
      if (cancelled) {
        return;
      }
      if (res.ok && res.data !== undefined) {
        setResolvedProductMembership(res.data.data);
      } else {
        setResolvedProductMembership(fallbackProductMembershipFromEnv());
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, apiBaseUrl]);

  useEffect(() => {
    if (mode !== 'create' || resolvedProductMembership === null) {
      return;
    }
    const tierOnMount = initialValues?.membershipTier ?? MembershipTier.Trial;
    const cadRaw = window.localStorage.getItem(STORAGE_CADENCE_KEY);
    const cad: PremiumBillingCadence = cadRaw === 'monthly' ? 'monthly' : 'annual';
    setPremiumBillingCadence(cad);
    const savedExp = window.localStorage.getItem(STORAGE_EXPIRY_KEY);
    if (savedExp !== null && savedExp.includes('T')) {
      setMembershipExpiresAt(savedExp);
    } else {
      setMembershipExpiresAt(
        computeDefaultMembershipExpiresAtInput({
          membershipTier: tierOnMount,
          premiumBillingCadence: cad,
          trialExpirationSeconds: resolvedProductMembership.freeTrialExpirationSeconds,
        })
      );
    }
    setCreateFormHydrated(true);
  }, [mode, initialValues?.membershipTier, resolvedProductMembership]);

  useEffect(() => {
    if (mode !== 'create' || !createFormHydrated || resolvedProductMembership === null) {
      return;
    }
    if (skipTierCadenceEffect.current) {
      skipTierCadenceEffect.current = false;
      return;
    }
    setMembershipExpiresAt(
      computeDefaultMembershipExpiresAtInput({
        membershipTier,
        premiumBillingCadence,
        trialExpirationSeconds: resolvedProductMembership.freeTrialExpirationSeconds,
      })
    );
  }, [membershipTier, premiumBillingCadence, createFormHydrated, mode, resolvedProductMembership]);

  useEffect(() => {
    if (mode !== 'create' || !createFormHydrated || membershipExpiresAt.trim() === '') {
      return;
    }
    window.localStorage.setItem(STORAGE_EXPIRY_KEY, membershipExpiresAt);
  }, [membershipExpiresAt, createFormHydrated, mode]);

  useEffect(() => {
    if (mode !== 'create' || !createFormHydrated) {
      return;
    }
    window.localStorage.setItem(STORAGE_CADENCE_KEY, premiumBillingCadence);
  }, [premiumBillingCadence, createFormHydrated, mode]);

  const passwordValidation =
    mode === 'create' || password !== ''
      ? validatePassword(password, {
          required: tCommon('passwordRequired'),
          minLength: (min) => tValidation('passwordMinLength', { count: min }),
          maxLength: (max) => tValidation('passwordMaxLength', { count: max }),
          requirements: tCommon('passwordInsecure'),
        })
      : { valid: true as const };

  const newPasswordValidation =
    newPassword !== ''
      ? validatePassword(newPassword, {
          required: tCommon('passwordRequired'),
          minLength: (min) => tValidation('passwordMinLength', { count: min }),
          maxLength: (max) => tValidation('passwordMaxLength', { count: max }),
          requirements: tCommon('passwordInsecure'),
        })
      : { valid: true as const };

  const hasEmail = email.trim() !== '' && isValidEmail(email.trim());
  const hasUsername = username.trim() !== '';
  const atLeastOneIdentifier = hasEmail || hasUsername;

  const emailError =
    emailTouched && email.trim() !== ''
      ? !isValidEmail(email.trim())
        ? tValidation('invalidEmail')
        : null
      : null;

  const usernameError =
    (emailTouched || usernameTouched) && !atLeastOneIdentifier
      ? t('emailOrUsernameRequired')
      : null;

  const passwordError =
    passwordTouched && mode === 'create'
      ? passwordValidation.valid
        ? null
        : passwordValidation.message
      : null;

  const newPasswordError =
    newPasswordTouched && newPassword !== ''
      ? newPasswordValidation.valid
        ? null
        : newPasswordValidation.message
      : null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEmailTouched(true);
    setUsernameTouched(true);
    setPasswordTouched(true);
    if (mode === 'create') {
      if (!atLeastOneIdentifier) return;
      if (emailError !== null) return;
      if (password.trim() !== '' && !passwordValidation.valid) return;
      setSubmitError(null);
      setLoading(true);
      try {
        const body: CreateUserBody = {
          ...(hasEmail ? { email: email.trim() } : {}),
          ...(hasUsername ? { username: username.trim() } : {}),
          ...(password.trim() !== '' ? { password } : {}),
          displayName: displayName.trim() === '' ? null : displayName.trim(),
          initialBucketAdminIds:
            initialBucketAdminIds.length > 0 ? initialBucketAdminIds : undefined,
          membershipTier: membershipTierToApiBodyValue(membershipTier),
          membershipExpiresAt: membershipExpiresAt.trim() === '' ? null : membershipExpiresAt,
          autoRenew,
          ...(membershipTier === MembershipTier.Premium ? { premiumBillingCadence } : {}),
        };
        const res = await managementWebUsers.createUser(apiBaseUrl, body);
        if (!res.ok) {
          setSubmitError(res.error.message ?? t('createFailed'));
          return;
        }
        if (res.data?.setPasswordLink !== undefined) {
          setCreatedSetPasswordLink(res.data.setPasswordLink);
        } else {
          router.push(ROUTES.USERS);
          router.refresh();
        }
      } finally {
        setLoading(false);
      }
      return;
    }
    if (email.trim() === '' || !isValidEmail(email.trim())) return;
    if (userId === undefined) return;
    setSubmitError(null);
    setLoading(true);
    try {
      const res = await managementWebUsers.updateUser(apiBaseUrl, userId, {
        email: email.trim(),
        displayName: displayName.trim() === '' ? null : displayName.trim(),
        membershipTier: membershipTierToApiBodyValue(membershipTier),
        membershipExpiresAt: membershipExpiresAt.trim() === '' ? null : membershipExpiresAt,
        autoRenew,
      });
      if (!res.ok) {
        setSubmitError(res.error.message ?? t('updateFailed'));
        return;
      }
      router.push(ROUTES.USERS);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setNewPasswordTouched(true);
    if (newPassword === '' || !newPasswordValidation.valid || userId === undefined) return;
    setChangePasswordError(null);
    setChangePasswordLoading(true);
    try {
      const res = await managementWebUsers.changeUserPassword(apiBaseUrl, userId, {
        newPassword,
      });
      if (!res.ok) {
        setChangePasswordError(res.error.message ?? t('changePasswordFailed'));
        return;
      }
      setNewPassword('');
      setNewPasswordTouched(false);
      setChangePasswordError(null);
    } finally {
      setChangePasswordLoading(false);
    }
  };

  if (createdSetPasswordLink !== null) {
    return (
      <Stack>
        <Text>{t('userCreatedWithLink')}</Text>
        <Stack>
          <Input
            label={t('setPasswordLinkLabel')}
            value={createdSetPasswordLink}
            onChange={() => {}}
            readOnly
            autoComplete="off"
          />
          <FormActions>
            <Button type="button" variant="secondary" onClick={() => router.push(ROUTES.USERS)}>
              {t('backToList')}
            </Button>
            <CopyButton
              variant="primary"
              value={createdSetPasswordLink}
              copyLabel={t('copyLink')}
              copiedLabel={t('linkCopied')}
            />
          </FormActions>
        </Stack>
      </Stack>
    );
  }

  if (mode === 'create' && resolvedProductMembership === null) {
    return (
      <Stack>
        <Text variant="muted">{tCommon('loading')}</Text>
      </Stack>
    );
  }

  return (
    <FormContainer
      onSubmit={(e) => {
        void handleSubmit(e);
      }}
    >
      <Stack>
        {mode === 'create' && (
          <>
            <Input
              label={t('emailOptional')}
              type="email"
              value={email}
              onChange={setEmail}
              onBlur={() => setEmailTouched(true)}
              error={emailError}
              autoComplete="off"
            />
            <Input
              label={t('usernameOptional')}
              value={username}
              onChange={setUsername}
              onBlur={() => setUsernameTouched(true)}
              error={usernameError}
              autoComplete="off"
            />
            <Text variant="muted">{t('emailOrUsernameHint')}</Text>
            <Input
              label={t('passwordOptional')}
              type="password"
              value={password}
              onChange={setPassword}
              onBlur={() => setPasswordTouched(true)}
              error={passwordError}
              autoComplete="new-password"
            />
            <PasswordStrengthMeter password={password} labels={passwordStrengthLabels} />
            <Text variant="muted">{t('passwordInviteHint')}</Text>
            <Input
              label={t('displayNameOptional')}
              value={displayName}
              onChange={setDisplayName}
              autoComplete="off"
            />
            <Select
              label={t('membershipTierLabel')}
              value={membershipTier}
              onChange={(value) => {
                const nextTier =
                  value === MembershipTier.Premium ? MembershipTier.Premium : MembershipTier.Trial;
                setMembershipTier(nextTier);
                setAutoRenew(nextTier === MembershipTier.Premium);
              }}
              options={[
                { value: MembershipTier.Trial, label: t('membershipTierTrial') },
                { value: MembershipTier.Premium, label: t('membershipTierPremium') },
              ]}
            />
            <Text variant="muted">
              {membershipTier === MembershipTier.Trial
                ? t('membershipTierTrialHelp')
                : t('membershipTierPremiumHelp')}
            </Text>
            {membershipTier === MembershipTier.Premium && (
              <>
                <Select
                  label={t('premiumBillingCadenceLabel')}
                  value={premiumBillingCadence}
                  onChange={(value) =>
                    setPremiumBillingCadence(value === 'monthly' ? 'monthly' : 'annual')
                  }
                  options={[
                    { value: 'monthly', label: t('premiumBillingCadenceMonthly') },
                    { value: 'annual', label: t('premiumBillingCadenceAnnual') },
                  ]}
                />
                <Text variant="muted">{t('premiumBillingCadenceHint')}</Text>
              </>
            )}
            <Input
              label={t('membershipExpiresAtLabel')}
              type="datetime-local"
              value={membershipExpiresAt}
              onChange={setMembershipExpiresAt}
              autoComplete="off"
            />
            <CheckboxField
              label={t('autoRenewLabel')}
              checked={autoRenew}
              onChange={setAutoRenew}
            />
            {buckets.length > 0 && (
              <FormSection title={t('initialBucketAdmins')}>
                <Stack>
                  {buckets.map((b) => (
                    <CheckboxField
                      key={b.id}
                      label={`${b.name} (${b.idText})`}
                      checked={initialBucketAdminIds.includes(b.id)}
                      onChange={(checked) =>
                        setInitialBucketAdminIds((prev) =>
                          checked ? [...prev, b.id] : prev.filter((id) => id !== b.id)
                        )
                      }
                    />
                  ))}
                </Stack>
              </FormSection>
            )}
          </>
        )}
        {mode === 'edit' && (activeEditTab === undefined || activeEditTab === 'profile') && (
          <>
            <Input
              label={tCommon('email')}
              type="email"
              value={email}
              onChange={setEmail}
              onBlur={() => setEmailTouched(true)}
              error={emailError}
              autoComplete="off"
            />
            <Input
              label={t('displayNameOptional')}
              value={displayName}
              onChange={setDisplayName}
              autoComplete="off"
            />
            <Select
              label={t('membershipTierLabel')}
              value={membershipTier}
              onChange={(value) => {
                const nextTier =
                  value === MembershipTier.Premium ? MembershipTier.Premium : MembershipTier.Trial;
                setMembershipTier(nextTier);
                setAutoRenew(nextTier === MembershipTier.Premium);
              }}
              options={[
                { value: MembershipTier.Trial, label: t('membershipTierTrial') },
                { value: MembershipTier.Premium, label: t('membershipTierPremium') },
              ]}
            />
            <Text variant="muted">
              {membershipTier === MembershipTier.Trial
                ? t('membershipTierTrialHelp')
                : t('membershipTierPremiumHelp')}
            </Text>
            <Input
              label={t('membershipExpiresAtLabel')}
              type="datetime-local"
              value={membershipExpiresAt}
              onChange={setMembershipExpiresAt}
              autoComplete="off"
            />
            <CheckboxField
              label={t('autoRenewLabel')}
              checked={autoRenew}
              onChange={setAutoRenew}
            />
          </>
        )}

        {submitError !== null && (activeEditTab === undefined || activeEditTab === 'profile') && (
          <Text variant="error" role="alert">
            {submitError}
          </Text>
        )}

        {(activeEditTab === undefined || activeEditTab === 'profile') && (
          <FormActions>
            <Button
              type="button"
              variant="secondary"
              onClick={() => router.push(ROUTES.USERS)}
              disabled={loading}
            >
              {tCommon('cancel')}
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              {mode === 'create' ? t('createUser') : tCommon('saveChanges')}
            </Button>
          </FormActions>
        )}

        {mode === 'edit' &&
          userId !== undefined &&
          (activeEditTab === undefined || activeEditTab === 'password') &&
          (activeEditTab === 'password' ? (
            <Stack>
              <Input
                label={tCommon('newPassword')}
                type="password"
                value={newPassword}
                onChange={setNewPassword}
                onBlur={() => setNewPasswordTouched(true)}
                error={newPasswordError}
                autoComplete="new-password"
              />
              <PasswordStrengthMeter password={newPassword} labels={passwordStrengthLabels} />
              {changePasswordError !== null && (
                <Text variant="error" role="alert">
                  {changePasswordError}
                </Text>
              )}
              <Button
                type="button"
                variant="secondary"
                onClick={handleChangePassword}
                loading={changePasswordLoading}
                disabled={newPassword === '' || !newPasswordValidation.valid}
              >
                {tCommon('changePassword')}
              </Button>
            </Stack>
          ) : (
            <FormSection title={tCommon('changePassword')}>
              <Input
                label={tCommon('newPassword')}
                type="password"
                value={newPassword}
                onChange={setNewPassword}
                onBlur={() => setNewPasswordTouched(true)}
                error={newPasswordError}
                autoComplete="new-password"
              />
              <PasswordStrengthMeter password={newPassword} labels={passwordStrengthLabels} />
              {changePasswordError !== null && (
                <Text variant="error" role="alert">
                  {changePasswordError}
                </Text>
              )}
              <Button
                type="button"
                variant="secondary"
                onClick={handleChangePassword}
                loading={changePasswordLoading}
                disabled={newPassword === '' || !newPasswordValidation.valid}
              >
                {tCommon('changePassword')}
              </Button>
            </FormSection>
          ))}
      </Stack>
    </FormContainer>
  );
}
