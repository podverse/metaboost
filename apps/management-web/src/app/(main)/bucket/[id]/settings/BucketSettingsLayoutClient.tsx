'use client';

import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';

import type { BreadcrumbItem } from '@metaboost/ui';
import {
  BucketSettingsBreadcrumbs,
  BucketSettingsLayoutClient as UISettingsLayout,
} from '@metaboost/ui';

import {
  bucketPathFromAncestry,
  bucketSettingsAdminsRoute,
  bucketSettingsRolesRoute,
  bucketSettingsRoute,
  bucketViewRoute,
} from '../../../../../lib/routes';
import { BucketSettingsTabsSlotSetterProvider } from './BucketSettingsTabsSlotContext';

type BucketSettingsLayoutClientProps = {
  bucketId: string;
  bucketName: string;
  bucketSettingsTitle: string;
  /** Segments before bucket ancestry (e.g. Dashboard). */
  leadingBreadcrumbItems?: BreadcrumbItem[];
  /** Parent buckets in hierarchy order (root first) for breadcrumbs. */
  ancestorItems?: BreadcrumbItem[];
  children: React.ReactNode;
};

function isEditAdminPath(pathname: string | null, bucketId: string): boolean {
  if (pathname === null || pathname === undefined) return false;
  const prefix = bucketPathFromAncestry([bucketId]) + '/settings/admins/';
  return pathname.startsWith(prefix) && pathname.endsWith('/edit');
}

function isRolePagePath(pathname: string | null, bucketId: string): boolean {
  if (pathname === null || pathname === undefined) return false;
  const prefix = bucketPathFromAncestry([bucketId]) + '/settings/roles/';
  return pathname.startsWith(prefix);
}

export function BucketSettingsLayoutClient({
  bucketId,
  bucketName,
  bucketSettingsTitle,
  leadingBreadcrumbItems = [],
  ancestorItems = [],
  children,
}: BucketSettingsLayoutClientProps) {
  const pathname = usePathname();
  const [tabsSlot, setTabsSlot] = useState<ReactNode>(null);
  const t = useTranslations('buckets');
  const tCommon = useTranslations('common');
  const isEditAdminPage = isEditAdminPath(pathname, bucketId);
  const isRolePage = isRolePagePath(pathname, bucketId);
  const isRoleNew = pathname !== null && pathname.endsWith('/settings/roles/new');
  const isRoleEdit =
    pathname !== null && pathname.includes('/settings/roles/') && pathname.endsWith('/edit');
  const rolePageLabel = isRoleNew
    ? t('createRole')
    : isRoleEdit
      ? t('editRole')
      : bucketSettingsTitle;

  return (
    <BucketSettingsTabsSlotSetterProvider value={setTabsSlot}>
      <UISettingsLayout
        breadcrumbs={
          <BucketSettingsBreadcrumbs
            leadingItems={leadingBreadcrumbItems}
            ancestorItems={ancestorItems}
            bucketName={bucketName}
            bucketDetailHref={bucketViewRoute(bucketId)}
            settingsHref={bucketSettingsRoute(bucketId)}
            settingsLabel={tCommon('settings')}
            settingsAriaLabel={tCommon('settings')}
            currentPageLabel={
              isEditAdminPage
                ? t('editAdminTitle')
                : isRolePage
                  ? rolePageLabel
                  : bucketSettingsTitle
            }
            isEditAdminPage={isEditAdminPage}
            adminsHref={bucketSettingsAdminsRoute(bucketId)}
            adminsLabel={tCommon('admins')}
            isRolePage={isRolePage}
            rolesHref={bucketSettingsRolesRoute(bucketId)}
            rolesLabel={t('roles')}
          />
        }
        title={isEditAdminPage || isRolePage ? undefined : bucketSettingsTitle}
        contentMaxWidth="form"
        constrainMainOnly
        fullWidthAboveConstrained={tabsSlot}
      >
        {children}
      </UISettingsLayout>
    </BucketSettingsTabsSlotSetterProvider>
  );
}
