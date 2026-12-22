import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import type { ManagementBucket } from '@metaboost/helpers-requests';
import { request } from '@metaboost/helpers-requests';

import { BucketForm } from '../../../../../components/buckets/BucketForm';
import { getServerManagementApiBaseUrl } from '../../../../../config/env';
import { hasReadPermission } from '../../../../../lib/main-nav';
import type { BucketSettingsTab } from '../../../../../lib/routes';
import {
  bucketSettingsAdminsRoute,
  bucketSettingsRolesRoute,
  bucketSettingsRoute,
} from '../../../../../lib/routes';
import { getServerUser } from '../../../../../lib/server-auth';
import { getCookieHeader } from '../../../../../lib/server-request';
import { BucketAdminsClient } from './BucketAdminsClient';
import { BucketBlockedAppsClient } from './BucketBlockedAppsClient';
import { BucketRolesClient } from './BucketRolesClient';
import { BucketSettingsTabsSlotMount } from './BucketSettingsTabsSlotMount';

async function fetchBucket(id: string): Promise<ManagementBucket | null> {
  const cookieHeader = await getCookieHeader();
  const baseUrl = getServerManagementApiBaseUrl();
  const res = await request(baseUrl, `/buckets/${id}`, {
    headers: { Cookie: cookieHeader },
    cache: 'no-store',
  });
  if (!res.ok || res.data === undefined) return null;
  const data = res.data as { bucket?: ManagementBucket };
  return data.bucket ?? null;
}

export default async function BucketSettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ tab?: string }>;
}) {
  const user = await getServerUser();
  if (user === null) notFound();

  const canReadBuckets =
    user.isSuperAdmin === true || hasReadPermission(user.permissions, 'bucketsCrud');
  if (!canReadBuckets) notFound();

  const canReadBucketAdmins =
    user.isSuperAdmin === true || hasReadPermission(user.permissions, 'bucketAdminsCrud');

  const { id } = await params;
  const bucket = await fetchBucket(id);
  if (bucket === null) notFound();
  const isTopLevel = bucket.parentBucketId === null;

  const resolvedSearch = searchParams !== undefined ? await searchParams : {};
  const tabParam = resolvedSearch.tab ?? 'general';
  const activeTab: BucketSettingsTab =
    tabParam === 'admins'
      ? 'admins'
      : tabParam === 'roles'
        ? 'roles'
        : tabParam === 'blocked'
          ? 'blocked'
          : tabParam === 'currency'
            ? 'currency'
            : 'general';
  const canUseAdminTabs = canReadBucketAdmins && isTopLevel;
  if (
    !canUseAdminTabs &&
    (activeTab === 'admins' || activeTab === 'roles' || activeTab === 'blocked')
  ) {
    notFound();
  }

  const t = await getTranslations('buckets');
  const tCommon = await getTranslations('common');
  const tTabs = await getTranslations('ui.tabs');
  const generalHref = bucketSettingsRoute(id);

  const activeHref =
    activeTab === 'admins'
      ? bucketSettingsAdminsRoute(id)
      : activeTab === 'roles'
        ? bucketSettingsRolesRoute(id)
        : activeTab === 'blocked'
          ? bucketSettingsRoute(id, 'blocked')
          : activeTab === 'currency'
            ? bucketSettingsRoute(id, 'currency')
            : generalHref;

  return (
    <>
      <BucketSettingsTabsSlotMount
        generalHref={generalHref}
        generalLabel={t('general')}
        currencyHref={bucketSettingsRoute(id, 'currency')}
        currencyLabel={t('currency')}
        adminsHref={canUseAdminTabs ? bucketSettingsAdminsRoute(id) : undefined}
        adminsLabel={canUseAdminTabs ? tCommon('admins') : undefined}
        rolesHref={canUseAdminTabs ? bucketSettingsRolesRoute(id) : undefined}
        rolesLabel={canUseAdminTabs ? t('roles') : undefined}
        blockedHref={canUseAdminTabs ? bucketSettingsRoute(id, 'blocked') : undefined}
        blockedLabel={canUseAdminTabs ? t('blockedAppsTab') : undefined}
        activeHref={activeHref}
        navAriaLabel={tTabs('navAriaLabel')}
      />
      {activeTab === 'general' || activeTab === 'currency' ? (
        <BucketForm
          mode="edit"
          bucketId={id}
          editSection={activeTab === 'currency' ? 'currency' : 'general'}
          initialValues={{
            isTopLevel,
            name: bucket.name,
            isPublic: bucket.isPublic,
            messageBodyMaxLength: bucket.messageBodyMaxLength ?? 500,
            preferredCurrency: bucket.preferredCurrency ?? 'USD',
            publicBoostDisplayMinimumMinor: bucket.publicBoostDisplayMinimumMinor ?? 0,
          }}
        />
      ) : activeTab === 'admins' && canUseAdminTabs ? (
        <BucketAdminsClient bucketId={id} ownerId={bucket.ownerId} />
      ) : activeTab === 'roles' && canUseAdminTabs ? (
        <BucketRolesClient bucketId={id} />
      ) : activeTab === 'blocked' && canUseAdminTabs ? (
        <BucketBlockedAppsClient bucketId={id} />
      ) : (
        notFound()
      )}
    </>
  );
}
