'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { runLogoutThenReplace } from '@metaboost/helpers';
import { AppTypeTitle, NavBar as UINavBar } from '@metaboost/ui';

import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../lib/routes';

export function NavBar({ brandName }: { brandName: string }) {
  const t = useTranslations('common');
  const tHeader = useTranslations('ui.header');
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    runLogoutThenReplace(logout, router.replace, ROUTES.LOGIN);
  };

  const title = <AppTypeTitle brandName={brandName} />;

  return (
    <UINavBar
      title={title}
      homeHref={ROUTES.HOME}
      user={user}
      onLogout={handleLogout}
      navItems={[{ href: ROUTES.SETTINGS, label: t('settings') }]}
      labels={{
        logout: tHeader('logout'),
        logIn: tHeader('logIn'),
        userMenuAria: tHeader('userMenuAria'),
        emptyUserLabel: tHeader('emptyUserLabel'),
      }}
      loginHref={ROUTES.LOGIN}
    />
  );
}
