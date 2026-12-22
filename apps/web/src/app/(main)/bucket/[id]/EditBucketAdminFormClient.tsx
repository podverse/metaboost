'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';

import {
  buildBucketAdminRoleOptions,
  webBucketAdmins,
  webBuckets,
} from '@metaboost/helpers-requests';
import type { EditBucketAdminFormPayload } from '@metaboost/ui';
import type { BucketAdminRoleOption } from '@metaboost/ui';
import { EditBucketAdminForm } from '@metaboost/ui';

import { getApiBaseUrl } from '../../../../lib/api-client';
import { bucketSettingsAdminsRoute, bucketSettingsRoleNewRoute } from '../../../../lib/routes';

function getDescriptionForRoleId(roleId: string, tRoles: (key: string) => string): string {
  if (roleId === 'everything') return tRoles('descriptionEverything');
  if (roleId === 'bucket_full') return tRoles('descriptionBucketFull');
  if (roleId === 'read_everything') return tRoles('descriptionReadEverything');
  if (roleId === 'bucket_read') return tRoles('descriptionBucketRead');
  return tRoles('descriptionCustomRole');
}

export function EditBucketAdminFormClient({
  bucketId,
  userId,
  initialBucketCrud,
  initialMessageCrud,
  initialAdminCrud,
  successHref,
  cancelHref,
  readOnly = false,
}: {
  bucketId: string;
  userId: string;
  initialBucketCrud: number;
  initialMessageCrud: number;
  initialAdminCrud: number;
  successHref: string;
  cancelHref: string;
  readOnly?: boolean;
}) {
  const t = useTranslations('buckets');
  const tCommon = useTranslations('common');
  const tRoles = useTranslations('roles');
  const router = useRouter();
  const [roleOptions, setRoleOptions] = useState<BucketAdminRoleOption[]>([]);
  const [loading, setLoading] = useState(true);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    const baseUrl = getApiBaseUrl();
    const res = await webBuckets.reqListBucketRoles(baseUrl, bucketId);
    if (!res.ok) {
      setLoading(false);
      return;
    }
    const roleList = res.data?.roles ?? [];
    setRoleOptions(
      buildBucketAdminRoleOptions(roleList, {
        getLabel(role) {
          if (role.isPredefined && 'nameKey' in role) {
            const key = role.nameKey.split('.').pop();
            return key !== undefined ? tRoles(key) : role.nameKey;
          }
          return role.name;
        },
        getDescription(roleId) {
          return getDescriptionForRoleId(roleId, tRoles);
        },
      })
    );
    setLoading(false);
  }, [bucketId, tRoles]);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const labels = {
    roleSelectLabel: t('roles'),
    createRoleOptionLabel: t('customRole'),
    bucketPermissions: t('bucketPermissions'),
    bucketPermissionsInfo: t('bucketPermissionsInfo'),
    bucketMessagesPermissions: t('bucketMessagesPermissions'),
    adminPermissionsLabel: t('adminPermissionsLabel'),
    crudCreate: t('crudCreate'),
    crudRead: t('crudRead'),
    crudUpdate: t('crudUpdate'),
    crudDelete: t('crudDelete'),
    save: tCommon('save'),
    cancel: tCommon('cancel'),
  };

  const handleSubmit = async (payload: EditBucketAdminFormPayload) => {
    const baseUrl = getApiBaseUrl();
    const res = await webBucketAdmins.reqPatchBucketAdmin(baseUrl, bucketId, userId, payload);
    if (!res.ok) {
      throw new Error(res.error.message !== '' ? res.error.message : 'Failed to update admin');
    }
  };

  if (loading) return null;

  return (
    <EditBucketAdminForm
      initialBucketCrud={initialBucketCrud}
      initialMessageCrud={initialMessageCrud}
      initialAdminCrud={initialAdminCrud}
      roleOptions={roleOptions}
      createNewRoleHref={bucketSettingsRoleNewRoute(bucketId, bucketSettingsAdminsRoute(bucketId))}
      labels={labels}
      onSubmit={handleSubmit}
      successHref={successHref}
      cancelHref={cancelHref}
      onSuccess={() => router.push(successHref)}
      readOnly={readOnly}
    />
  );
}
