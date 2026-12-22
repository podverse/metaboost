'use client';

import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { Link, Tabs } from '@metaboost/ui';

import { userEditRoute } from '../../../../../lib/routes';

export function EditUserTabs({
  userId,
  activeTab,
}: {
  userId: string;
  activeTab: 'profile' | 'password';
}) {
  const pathname = usePathname();
  const tCommon = useTranslations('common');
  const tTabs = useTranslations('ui.tabs');

  const profileHref = userEditRoute(userId);
  const passwordHref = userEditRoute(userId, 'password');
  const tabItems = [
    { href: profileHref, label: tCommon('profile') },
    { href: passwordHref, label: tCommon('changePassword') },
  ];
  const currentHref = activeTab === 'password' ? passwordHref : profileHref;

  return (
    <Tabs
      items={tabItems}
      LinkComponent={Link}
      activeHref={pathname !== null && pathname !== undefined ? currentHref : profileHref}
      exactMatch
      navAriaLabel={tTabs('navAriaLabel')}
    />
  );
}
