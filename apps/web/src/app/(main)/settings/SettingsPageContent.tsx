'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';

import { ALL_AVAILABLE_LOCALES, type Locale, logoutThenReplace } from '@metaboost/helpers';
import { SUPPORTED_CURRENCIES_ORDERED } from '@metaboost/helpers-currency';
import { webAuth } from '@metaboost/helpers-requests';
import type { TabItem } from '@metaboost/ui';
import {
  Button,
  ConfirmDeleteModal,
  ContentPageLayout,
  FormContainer,
  Input,
  Link,
  PasswordStrengthMeter,
  SectionWithHeading,
  Select,
  setSettingsCookie,
  Stack,
  Tabs,
  Text,
  ThemeSelector,
} from '@metaboost/ui';

import { getRuntimeConfig } from '../../../config/runtime-config-store';
import { mapAuthPayloadToUser, useAuth } from '../../../context/AuthContext';
import { getApiBaseUrl } from '../../../lib/api-client';
import { parseAuthEnvelope } from '../../../lib/auth-user';
import { getWebAccountSignupModeCapabilities } from '../../../lib/authMode';
import type { AccountSettingsTab } from '../../../lib/routes';
import { accountSettingsRoute, ROUTES } from '../../../lib/routes';
import type { ServerUser } from '../../../lib/server-auth';
import { useConfirmDeleteUserLabels } from '../../../lib/useConfirmDeleteUserLabels';
import { usePasswordStrengthLabels } from '../../../lib/usePasswordStrengthLabels';

function parseUserFromResponse(data: unknown) {
  const parsed = parseAuthEnvelope(data);
  if (parsed === null) {
    return null;
  }
  return mapAuthPayloadToUser(parsed);
}

export type SettingsPageContentProps = {
  initialUser: ServerUser;
  activeTab: AccountSettingsTab;
};

export function SettingsPageContent({ initialUser, activeTab }: SettingsPageContentProps) {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');
  const tSettings = useTranslations('settings');
  const tTabs = useTranslations('ui.tabs');
  const tTheme = useTranslations('ui.themeSelector');
  const passwordStrengthLabels = usePasswordStrengthLabels();
  const brandName = getRuntimeConfig().env.NEXT_PUBLIC_WEB_BRAND_NAME ?? 'metaboost-web';
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, setSession, logout } = useAuth();
  const u = user ?? initialUser;
  const [displayName, setDisplayName] = useState(u.displayName ?? '');
  const [username, setUsername] = useState(u.username ?? '');
  const [usernameBlurError, setUsernameBlurError] = useState<string | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordMatchError, setPasswordMatchError] = useState<string | null>(null);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [preferredCurrency, setPreferredCurrency] = useState(u.preferredCurrency ?? 'USD');
  const [preferredCurrencySaving, setPreferredCurrencySaving] = useState(false);
  const [preferredCurrencyMessage, setPreferredCurrencyMessage] = useState<string | null>(null);

  const [newEmail, setNewEmail] = useState('');
  const [emailChangeSaving, setEmailChangeSaving] = useState(false);
  const [emailChangeMessage, setEmailChangeMessage] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const authCapabilities = getWebAccountSignupModeCapabilities(
    getRuntimeConfig().env.NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE
  );
  const showEmailTab = authCapabilities.canUseEmailVerificationFlows;

  const tabParam = searchParams.get('tab');
  const currentHref =
    pathname !== null && pathname !== undefined
      ? `${pathname}${tabParam !== null && tabParam !== '' ? `?tab=${tabParam}` : ''}`
      : accountSettingsRoute(activeTab);

  const tabItems: TabItem[] = [
    { href: accountSettingsRoute(), label: tSettings('generalTab') },
    { href: accountSettingsRoute('profile'), label: tCommon('profile') },
    { href: accountSettingsRoute('currency'), label: tSettings('currencyTab') },
    { href: accountSettingsRoute('password'), label: tCommon('changePassword') },
    ...(showEmailTab
      ? [{ href: accountSettingsRoute('email'), label: tSettings('emailTab') }]
      : []),
    { href: accountSettingsRoute('delete'), label: tSettings('deleteAccountTab') },
  ];

  const localeOptions = ALL_AVAILABLE_LOCALES.map((loc: Locale) => ({
    value: loc,
    label: tSettings(`languages.${loc}`),
  }));
  const currencyOptions = SUPPORTED_CURRENCIES_ORDERED.map((currency) => ({
    value: currency,
    label: currency,
  }));
  const deleteDisplayName = useMemo(() => {
    if (u.displayName !== null && u.displayName !== undefined && u.displayName !== '') {
      return u.displayName;
    }
    if (u.username !== null && u.username !== undefined && u.username !== '') {
      return u.username;
    }
    if (u.email !== null && u.email !== undefined && u.email !== '') {
      return u.email;
    }
    return tCommon('confirmDeleteUser.fallbackName');
  }, [tSettings, u.displayName, u.email, u.username]);

  const handleUsernameBlur = useCallback(async () => {
    const value = username.trim();
    if (value === '') {
      setUsernameBlurError(null);
      return;
    }
    setUsernameBlurError(null);
    const baseUrl = getApiBaseUrl();
    const res = await webAuth.usernameAvailable(baseUrl, value);
    if (res.ok && res.data !== undefined && res.data.available === false) {
      setUsernameBlurError(t('usernameNotAvailable'));
    }
  }, [username, t]);

  const handleUpdateProfile = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setProfileMessage(null);
      setUsernameBlurError(null);
      setProfileSaving(true);
      try {
        const baseUrl = getApiBaseUrl();
        const res = await webAuth.updateProfile(baseUrl, {
          displayName: displayName.trim() === '' ? null : displayName.trim(),
          username: username.trim() === '' ? null : username.trim(),
        });
        if (res.ok && res.data !== undefined) {
          const updated = parseUserFromResponse(res.data);
          if (updated !== null) {
            setSession(updated);
            setProfileMessage(t('profileUpdated'));
          }
        } else {
          const msg = res.error?.message ?? tErrors('requestFailed');
          setProfileMessage(
            res.status === 409 && msg.toLowerCase().includes('username')
              ? t('usernameNotAvailable')
              : msg
          );
        }
      } catch {
        setProfileMessage(tErrors('requestFailed'));
      } finally {
        setProfileSaving(false);
      }
    },
    [displayName, username, setSession, t]
  );

  const handleConfirmNewPasswordBlur = useCallback(() => {
    if (newPassword !== confirmNewPassword && confirmNewPassword !== '') {
      setPasswordMatchError(tErrors('passwordsDoNotMatch'));
    } else {
      setPasswordMatchError(null);
    }
  }, [newPassword, confirmNewPassword, t]);

  const handleUpdatePreferredCurrency = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setPreferredCurrencyMessage(null);
      setPreferredCurrencySaving(true);
      try {
        const baseUrl = getApiBaseUrl();
        const res = await webAuth.updateProfile(baseUrl, {
          preferredCurrency: preferredCurrency.trim() === '' ? null : preferredCurrency.trim(),
        });
        if (res.ok && res.data !== undefined) {
          const updated = parseUserFromResponse(res.data);
          if (updated !== null) {
            setSession(updated);
          }
          setPreferredCurrencyMessage(tSettings('baselineCurrencySaved'));
        } else {
          setPreferredCurrencyMessage(res.error?.message ?? tErrors('requestFailed'));
        }
      } catch {
        setPreferredCurrencyMessage(tErrors('requestFailed'));
      } finally {
        setPreferredCurrencySaving(false);
      }
    },
    [preferredCurrency, setSession, t, tSettings]
  );

  const handleChangePassword = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setPasswordMessage(null);
      setPasswordMatchError(null);
      if (newPassword !== confirmNewPassword) {
        setPasswordMessage(tErrors('passwordsDoNotMatch'));
        return;
      }
      setPasswordSaving(true);
      try {
        const baseUrl = getApiBaseUrl();
        const res = await webAuth.changePassword(
          baseUrl,
          { currentPassword, newPassword },
          { locale }
        );
        if (res.ok) {
          setCurrentPassword('');
          setNewPassword('');
          setConfirmNewPassword('');
          setPasswordMessage(t('passwordChanged'));
        } else {
          setPasswordMessage(res.error?.message ?? tErrors('requestFailed'));
        }
      } catch {
        setPasswordMessage(tErrors('requestFailed'));
      } finally {
        setPasswordSaving(false);
      }
    },
    [currentPassword, newPassword, confirmNewPassword, locale, t]
  );

  const handleRequestEmailChange = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setEmailChangeMessage(null);
      setEmailChangeSaving(true);
      try {
        const baseUrl = getApiBaseUrl();
        const res = await webAuth.requestEmailChange(
          baseUrl,
          { newEmail: newEmail.trim() },
          { locale }
        );
        if (res.ok) {
          setNewEmail('');
          setEmailChangeMessage(t('emailChangeRequested'));
        } else {
          setEmailChangeMessage(res.error?.message ?? tErrors('requestFailed'));
        }
      } catch {
        setEmailChangeMessage(tErrors('requestFailed'));
      } finally {
        setEmailChangeSaving(false);
      }
    },
    [newEmail, locale, t]
  );

  const handleDeleteAccount = useCallback(async () => {
    setDeleteError(null);
    setDeleteLoading(true);
    const baseUrl = getApiBaseUrl();
    const response = await webAuth.deleteMe(baseUrl);
    if (!response.ok) {
      setDeleteError(response.error?.message ?? tErrors('requestFailed'));
      setDeleteLoading(false);
      return;
    }

    setDeleteLoading(false);
    setConfirmDeleteOpen(false);
    await logoutThenReplace(logout, router.replace, ROUTES.LOGIN);
  }, [logout, router.replace, t]);

  return (
    <ContentPageLayout
      title={tCommon('settings')}
      contentMaxWidth="form"
      constrainMainOnly
      fullWidthAboveConstrained={
        <Tabs
          items={tabItems}
          LinkComponent={Link}
          activeHref={currentHref}
          exactMatch
          navAriaLabel={tTabs('navAriaLabel')}
        />
      }
    >
      {activeTab === 'general' && (
        <Stack>
          <SectionWithHeading title={tSettings('preferences')}>
            <FormContainer onSubmit={(e) => e.preventDefault()}>
              <ThemeSelector
                label={tSettings('theme')}
                labels={{
                  graphite: tTheme('graphite'),
                  'graphite-light': tTheme('graphite-light'),
                  dracula: tTheme('dracula'),
                  groupAriaLabel: tTheme('groupAriaLabel'),
                }}
              />
              <Select
                label={tSettings('languages.language')}
                options={localeOptions}
                value={locale}
                onChange={(value) => {
                  setSettingsCookie('web-settings', { locale: value });
                  router.refresh();
                }}
              />
            </FormContainer>
          </SectionWithHeading>
        </Stack>
      )}
      {activeTab === 'delete' && (
        <SectionWithHeading title={tSettings('deleteAccountSectionTitle')}>
          <Stack>
            <Text size="sm">
              {tSettings('deleteAccountDescription', { brand_name: brandName })}
            </Text>
            {deleteError !== null && <Text variant="error">{deleteError}</Text>}
            <Button
              type="button"
              variant="danger"
              onClick={() => setConfirmDeleteOpen(true)}
              disabled={deleteLoading}
              loading={deleteLoading}
            >
              {tCommon('confirmDeleteUser.delete')}
            </Button>
          </Stack>
        </SectionWithHeading>
      )}
      {activeTab === 'profile' && (
        <Stack>
          <FormContainer onSubmit={handleUpdateProfile}>
            <Input
              label={t('displayName')}
              type="text"
              value={displayName}
              onChange={(value) => setDisplayName(value)}
              placeholder={tCommon('placeholderDisplayName')}
              disabled={profileSaving}
              autoComplete="name"
            />
            <Input
              label={tCommon('username')}
              type="text"
              value={username}
              onChange={(value) => setUsername(value)}
              onBlur={() => void handleUsernameBlur()}
              error={usernameBlurError}
              disabled={profileSaving}
              autoComplete="username"
            />
            <Input
              label={tCommon('email')}
              type="email"
              value={u.email ?? ''}
              onChange={() => {}}
              disabled
              autoComplete="email"
            />
            {profileMessage !== null && (
              <Text
                size="sm"
                variant={profileMessage === t('profileUpdated') ? 'success' : 'error'}
              >
                {profileMessage}
              </Text>
            )}
            <Button type="submit" disabled={profileSaving} loading={profileSaving}>
              {t('updateProfile')}
            </Button>
          </FormContainer>
        </Stack>
      )}
      {activeTab === 'currency' && (
        <SectionWithHeading title={tSettings('currencyTab')}>
          <FormContainer onSubmit={handleUpdatePreferredCurrency}>
            <Select
              label={tSettings('baselineCurrencyLabel')}
              options={currencyOptions}
              value={preferredCurrency}
              onChange={(value) => setPreferredCurrency(value.toUpperCase())}
              disabled={preferredCurrencySaving}
            />
            {preferredCurrencyMessage !== null && (
              <Text
                size="sm"
                variant={
                  preferredCurrencyMessage === tSettings('baselineCurrencySaved')
                    ? 'success'
                    : 'error'
                }
              >
                {preferredCurrencyMessage}
              </Text>
            )}
            <Button
              type="submit"
              disabled={preferredCurrencySaving}
              loading={preferredCurrencySaving}
            >
              {tSettings('savePreferences')}
            </Button>
          </FormContainer>
        </SectionWithHeading>
      )}
      {activeTab === 'password' && (
        <Stack>
          <FormContainer onSubmit={handleChangePassword}>
            <Input
              label={t('currentPassword')}
              type="password"
              value={currentPassword}
              onChange={(value) => setCurrentPassword(value)}
              placeholder={tCommon('placeholderPassword')}
              disabled={passwordSaving}
              autoComplete="current-password"
            />
            <Input
              label={tCommon('newPassword')}
              type="password"
              value={newPassword}
              onChange={(value) => {
                setNewPassword(value);
                setPasswordMatchError(null);
              }}
              placeholder={tCommon('placeholderPassword')}
              disabled={passwordSaving}
              autoComplete="new-password"
            />
            <PasswordStrengthMeter password={newPassword} labels={passwordStrengthLabels} />
            <Input
              label={tCommon('confirmNewPassword')}
              type="password"
              value={confirmNewPassword}
              onChange={(value) => {
                setConfirmNewPassword(value);
                setPasswordMatchError(null);
              }}
              onBlur={handleConfirmNewPasswordBlur}
              error={passwordMatchError}
              placeholder={tCommon('placeholderPassword')}
              disabled={passwordSaving}
              autoComplete="new-password"
            />
            {passwordMessage !== null && (
              <Text
                size="sm"
                variant={passwordMessage === t('passwordChanged') ? 'success' : 'error'}
              >
                {passwordMessage}
              </Text>
            )}
            <Button
              type="submit"
              disabled={
                passwordSaving ||
                currentPassword.trim() === '' ||
                newPassword === '' ||
                confirmNewPassword === '' ||
                newPassword !== confirmNewPassword
              }
              loading={passwordSaving}
            >
              {tCommon('changePassword')}
            </Button>
          </FormContainer>
        </Stack>
      )}
      {showEmailTab && activeTab === 'email' && (
        <Stack>
          <FormContainer onSubmit={handleRequestEmailChange}>
            <Input
              label={t('newEmail')}
              type="email"
              value={newEmail}
              onChange={(value) => setNewEmail(value)}
              placeholder="new@example.com"
              disabled={emailChangeSaving}
              autoComplete="email"
            />
            {emailChangeMessage !== null && (
              <Text
                size="sm"
                variant={emailChangeMessage === t('emailChangeRequested') ? 'success' : 'error'}
              >
                {emailChangeMessage}
              </Text>
            )}
            <Button type="submit" disabled={emailChangeSaving} loading={emailChangeSaving}>
              {t('requestEmailChangeSubmit')}
            </Button>
          </FormContainer>
        </Stack>
      )}
      <ConfirmDeleteModal
        open={confirmDeleteOpen}
        labels={useConfirmDeleteUserLabels(deleteDisplayName)}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          void handleDeleteAccount();
        }}
        confirmLoading={deleteLoading}
      />
    </ContentPageLayout>
  );
}
