'use client';

import { useRouter } from 'next/navigation';
import { usePathname, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';

import { ALL_AVAILABLE_LOCALES, type Locale } from '@metaboost/helpers';
import { managementWebAuth } from '@metaboost/helpers-requests';
import type { TabItem } from '@metaboost/ui';
import {
  Button,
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

import { useAuth } from '../../../context/AuthContext';
import { getApiBaseUrl } from '../../../lib/api-client';
import type { AccountSettingsTab } from '../../../lib/routes';
import { accountSettingsRoute } from '../../../lib/routes';
import type { ServerUser } from '../../../lib/server-auth';
import { usePasswordStrengthLabels } from '../../../lib/usePasswordStrengthLabels';

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseUserFromResponse(
  data: unknown
): { id: string; username: string; displayName: string | null } | null {
  if (!isObjectRecord(data) || !('user' in data)) return null;
  const u = data.user;
  if (!isObjectRecord(u)) return null;
  if (typeof u.id !== 'string' || typeof u.username !== 'string') return null;
  return {
    id: u.id,
    username: u.username,
    displayName: typeof u.displayName === 'string' ? u.displayName : null,
  };
}

export type SettingsContentProps = {
  settingsCookieName: string;
  initialUser: ServerUser;
  activeTab: AccountSettingsTab;
};

/**
 * Management-web settings content. Tabbed layout aligned with web app (General, Profile, Password).
 * No email tab: management has no mailer and admins use username only.
 */
export function SettingsContent({
  settingsCookieName,
  initialUser,
  activeTab,
}: SettingsContentProps) {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');
  const tSettings = useTranslations('settings');
  const tTabs = useTranslations('ui.tabs');
  const tTheme = useTranslations('ui.themeSelector');
  const passwordStrengthLabels = usePasswordStrengthLabels();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, setSession } = useAuth();
  const u = user ?? initialUser;

  const [displayName, setDisplayName] = useState(u.displayName ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);

  const tabParam = searchParams.get('tab');
  const currentHref =
    pathname !== null && pathname !== undefined
      ? `${pathname}${tabParam !== null && tabParam !== '' ? `?tab=${tabParam}` : ''}`
      : accountSettingsRoute(activeTab);

  const tabItems: TabItem[] = [
    { href: accountSettingsRoute(), label: tSettings('generalTab') },
    { href: accountSettingsRoute('profile'), label: tCommon('profile') },
    { href: accountSettingsRoute('password'), label: tCommon('changePassword') },
  ];

  const localeOptions = ALL_AVAILABLE_LOCALES.map((loc: Locale) => ({
    value: loc,
    label: tSettings(`languages.${loc}`),
  }));

  const handleUpdateProfile = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setProfileMessage(null);
      const trimmed = displayName.trim();
      if (trimmed === '') {
        setProfileMessage(tErrors('requestFailed'));
        return;
      }
      setProfileSaving(true);
      try {
        const baseUrl = getApiBaseUrl();
        const res = await managementWebAuth.updateProfile(baseUrl, { displayName: trimmed });
        if (res.ok && res.data !== undefined) {
          const updated = parseUserFromResponse(res.data);
          if (updated !== null) {
            setSession(updated);
            setProfileMessage(t('profileUpdated'));
          }
        } else {
          setProfileMessage(res.error?.message ?? tErrors('requestFailed'));
        }
      } catch {
        setProfileMessage(tErrors('requestFailed'));
      } finally {
        setProfileSaving(false);
      }
    },
    [displayName, setSession, t]
  );

  const handleChangePassword = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setPasswordMessage(null);
      if (newPassword !== confirmNewPassword) {
        setPasswordMessage(tErrors('passwordsDoNotMatch'));
        return;
      }
      setPasswordSaving(true);
      try {
        const baseUrl = getApiBaseUrl();
        const res = await managementWebAuth.changePassword(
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
                setSettingsCookie(settingsCookieName, { locale: value });
                router.refresh();
              }}
            />
          </FormContainer>
        </SectionWithHeading>
      )}
      {activeTab === 'profile' && (
        <Stack>
          <FormContainer onSubmit={handleUpdateProfile}>
            <Input
              label={tCommon('username')}
              type="text"
              value={u.username}
              onChange={() => {}}
              disabled
              autoComplete="username"
            />
            <Input
              label={tCommon('displayName')}
              type="text"
              value={displayName}
              onChange={(value) => setDisplayName(value)}
              placeholder={tCommon('placeholderDisplayName')}
              disabled={profileSaving}
              autoComplete="name"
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
              onChange={(value) => setNewPassword(value)}
              placeholder={tCommon('placeholderPassword')}
              disabled={passwordSaving}
              autoComplete="new-password"
            />
            <PasswordStrengthMeter password={newPassword} labels={passwordStrengthLabels} />
            <Input
              label={tCommon('confirmNewPassword')}
              type="password"
              value={confirmNewPassword}
              onChange={(value) => setConfirmNewPassword(value)}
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
            <Button type="submit" disabled={passwordSaving} loading={passwordSaving}>
              {tCommon('changePassword')}
            </Button>
          </FormContainer>
        </Stack>
      )}
    </ContentPageLayout>
  );
}
