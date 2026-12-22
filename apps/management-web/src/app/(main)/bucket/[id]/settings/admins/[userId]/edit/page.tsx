import { notFound, redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { CRUD_BITS } from '@metaboost/helpers';
import { formatUserLabel } from '@metaboost/helpers';
import type { ManagementBucket } from '@metaboost/helpers-requests';
import { managementWebBucketAdmins, managementWebBuckets } from '@metaboost/helpers-requests';
import { PageHeader, Text } from '@metaboost/ui';

import { getServerManagementApiBaseUrl } from '../../../../../../../../config/env';
import { hasReadPermission } from '../../../../../../../../lib/main-nav';
import { bucketSettingsAdminsRoute, ROUTES } from '../../../../../../../../lib/routes';
import { getServerUser } from '../../../../../../../../lib/server-auth';
import { getCookieHeader } from '../../../../../../../../lib/server-request';
import { EditBucketAdminFormClient } from '../../../../EditBucketAdminFormClient';

type AdminUser = {
  id: string;
  idText: string;
  email: string | null;
  username?: string | null;
  displayName: string | null;
};

type AdminRow = {
  id: string;
  bucketId: string;
  userId: string;
  bucketCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud?: number;
  user?: AdminUser | null;
};

async function fetchBucket(id: string): Promise<ManagementBucket | null> {
  const cookieHeader = await getCookieHeader();
  const baseUrl = getServerManagementApiBaseUrl();
  const res = await managementWebBuckets.getBucket(baseUrl, id, undefined, cookieHeader);
  if (!res.ok || res.data === undefined) return null;
  return res.data.bucket;
}

async function fetchAdmin(
  bucketId: string,
  userIdParam: string
): Promise<{ admin: AdminRow } | null> {
  const cookieHeader = await getCookieHeader();
  const baseUrl = getServerManagementApiBaseUrl();
  const res = await managementWebBucketAdmins.getBucketAdmin(
    baseUrl,
    bucketId,
    userIdParam,
    undefined,
    cookieHeader
  );
  if (!res.ok || res.data === undefined) return null;
  return { admin: res.data.admin };
}

export default async function EditBucketAdminPage({
  params,
}: {
  params: Promise<{ id: string; userId: string }>;
}) {
  const user = await getServerUser();
  if (user === null) redirect(ROUTES.LOGIN);

  const canUpdateBucketAdmins =
    user.isSuperAdmin === true || hasReadPermission(user.permissions, 'bucketAdminsCrud');
  if (!canUpdateBucketAdmins) notFound();

  const { id: bucketId, userId } = await params;
  const bucket = await fetchBucket(bucketId);
  if (bucket === null) notFound();

  const result = await fetchAdmin(bucketId, userId);
  const isOwner = userId === bucket.ownerId;
  if (result === null && !isOwner) notFound();
  if (result !== null && result.admin.user?.id === bucket.ownerId) notFound();

  const t = await getTranslations('buckets');
  const adminsHref = bucketSettingsAdminsRoute(bucketId);

  const fullCrud = CRUD_BITS.create | CRUD_BITS.read | CRUD_BITS.update | CRUD_BITS.delete;

  const bucketAdmin = result?.admin;
  const initialBucketCrud = bucketAdmin?.bucketCrud ?? fullCrud;
  const initialMessageCrud = bucketAdmin?.bucketMessagesCrud ?? fullCrud;
  const initialAdminCrud =
    bucketAdmin?.bucketAdminsCrud ?? (isOwner ? fullCrud : 2 | CRUD_BITS.read);

  const userLabel =
    bucketAdmin?.user !== undefined && bucketAdmin.user !== null
      ? formatUserLabel({
          username: bucketAdmin.user.username,
          email: bucketAdmin.user.email,
          displayName: bucketAdmin.user.displayName,
        })
      : isOwner && bucket.ownerDisplayName !== undefined && bucket.ownerDisplayName !== null
        ? bucket.ownerDisplayName
        : null;

  return (
    <>
      <PageHeader title={t('editAdminTitle')} />
      {isOwner ? (
        <Text variant="muted" size="sm" as="p" role="alert">
          {t('cannotEditBucketOwnerAdmin')}
        </Text>
      ) : null}
      {userLabel !== null && userLabel !== '—' ? (
        <Text variant="muted" size="sm">
          {userLabel}
        </Text>
      ) : null}
      <EditBucketAdminFormClient
        bucketId={bucketId}
        userId={userId}
        initialBucketCrud={initialBucketCrud}
        initialMessageCrud={initialMessageCrud}
        initialAdminCrud={initialAdminCrud}
        successHref={adminsHref}
        cancelHref={adminsHref}
        readOnly={isOwner}
      />
    </>
  );
}
