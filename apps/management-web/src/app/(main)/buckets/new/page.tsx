import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { managementWebUsers } from '@metaboost/helpers-requests';
import type { BreadcrumbItem } from '@metaboost/ui';
import { Breadcrumbs, ContentPageLayout } from '@metaboost/ui';

import { BucketForm } from '../../../../components/buckets/BucketForm';
import { ManagementBreadcrumbLink } from '../../../../components/ManagementBreadcrumbLink';
import { ResourcePageCard } from '../../../../components/ResourcePageCard';
import { getServerManagementApiBaseUrl } from '../../../../config/env';
import { getCrudFlags } from '../../../../lib/main-nav';
import { withDashboardBreadcrumb } from '../../../../lib/management-breadcrumbs';
import { ROUTES } from '../../../../lib/routes';
import { getServerUser } from '../../../../lib/server-auth';
import { getCookieHeader } from '../../../../lib/server-request';
async function fetchUsers(): Promise<{
  users: Array<{ id: string; email: string | null; displayName: string | null }>;
}> {
  const cookieHeader = await getCookieHeader();
  const baseUrl = getServerManagementApiBaseUrl();
  try {
    const res = await managementWebUsers.list(baseUrl, undefined, undefined, cookieHeader);
    if (!res.ok || res.data === undefined) return { users: [] };
    return { users: res.data.users };
  } catch {
    return { users: [] };
  }
}

export default async function NewBucketPage() {
  const user = await getServerUser();

  if (user === null) {
    redirect(ROUTES.LOGIN);
  }

  const crud = getCrudFlags(user.isSuperAdmin === true, user.permissions, 'bucketsCrud');
  if (!crud.create) {
    redirect(ROUTES.BUCKETS);
  }

  const tCommon = await getTranslations('common');
  const { users } = await fetchUsers();
  const ownerOptions = users.map((u) => ({
    value: u.id,
    label: (u.displayName !== null && u.displayName !== '' ? u.displayName : u.email) ?? u.id,
  }));

  const breadcrumbItems: BreadcrumbItem[] = withDashboardBreadcrumb(tCommon('dashboard'), [
    { label: tCommon('buckets'), href: ROUTES.BUCKETS },
    { label: tCommon('addBucketTitle'), href: undefined },
  ]);

  return (
    <ContentPageLayout
      breadcrumbs={<Breadcrumbs items={breadcrumbItems} LinkComponent={ManagementBreadcrumbLink} />}
      contentMaxWidth="form"
    >
      <ResourcePageCard title={tCommon('addBucketTitle')} skipContainer>
        <BucketForm mode="create" ownerOptions={ownerOptions} />
      </ResourcePageCard>
    </ContentPageLayout>
  );
}
