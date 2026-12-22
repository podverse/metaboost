'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';

import {
  buildBucketAdminRoleOptions,
  webBucketAdmins,
  webBuckets,
} from '@metaboost/helpers-requests';
import {
  type BucketAdminInvitationRow,
  type BucketAdminRoleOption,
  type BucketAdminRow,
  BucketAdminsView,
  Text,
} from '@metaboost/ui';

import { getApiBaseUrl } from '../../../../lib/api-client';
import {
  bucketSettingsAdminEditRoute,
  bucketSettingsAdminsRoute,
  bucketSettingsRoleNewRoute,
} from '../../../../lib/routes';

function getDescriptionForRoleId(roleId: string, tRoles: (key: string) => string): string {
  if (roleId === 'everything') return tRoles('descriptionEverything');
  if (roleId === 'bucket_full') return tRoles('descriptionBucketFull');
  if (roleId === 'read_everything') return tRoles('descriptionReadEverything');
  if (roleId === 'bucket_read') return tRoles('descriptionBucketRead');
  return tRoles('descriptionCustomRole');
}

export function BucketAdminsClient({
  bucketId,
  ownerId,
  initialAdmins,
  initialPendingInvitations,
}: {
  bucketId: string;
  ownerId: string;
  initialAdmins: BucketAdminRow[];
  initialPendingInvitations: BucketAdminInvitationRow[];
}) {
  const t = useTranslations('buckets');
  const tRoles = useTranslations('roles');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const [admins, setAdmins] = useState<BucketAdminRow[]>(initialAdmins);
  const [pendingInvitations, setPendingInvitations] =
    useState<BucketAdminInvitationRow[]>(initialPendingInvitations);
  const [roles, setRoles] = useState<BucketAdminRoleOption[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(true);

  const loadRoles = useCallback(async () => {
    setLoadingRoles(true);
    const baseUrl = getApiBaseUrl();
    const res = await webBuckets.reqListBucketRoles(baseUrl, bucketId);
    if (!res.ok) {
      setLoadingRoles(false);
      return;
    }
    const roleList = res.data?.roles ?? [];
    setRoles(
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
    setLoadingRoles(false);
  }, [bucketId, tRoles]);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const labels = {
    addAdmin: t('addAdmin'),
    addAdminDescription: t('addAdminDescription'),
    bucketPermissions: t('bucketPermissions'),
    bucketPermissionsInfo: t('bucketPermissionsInfo'),
    bucketMessagesPermissions: t('bucketMessagesPermissions'),
    adminPermissionsLabel: t('adminPermissionsLabel'),
    crudCreate: t('crudCreate'),
    crudRead: t('crudRead'),
    crudUpdate: t('crudUpdate'),
    crudDelete: t('crudDelete'),
    noAdminsYet: 'No bucket admins yet.',
    edit: tCommon('edit'),
    delete: tCommon('delete'),
    deleteConfirmAdmin: tCommon('delete') + ' this admin?',
    deleteConfirmInvitation: tCommon('delete') + ' this invitation?',
    owner: t('owner'),
    pendingInvitations: t('pendingInvitations'),
    invitationLink: t('invitationLink'),
    expires: t('expires'),
    inviteLinkCopy: t('inviteLinkCopy'),
    copy: t('copy'),
    copied: t('copied'),
    save: tCommon('save'),
    cancel: tCommon('cancel'),
  };

  const handleCreateInvitation = async (body: {
    bucketCrud: number;
    bucketMessagesCrud: number;
    bucketAdminsCrud: number;
  }): Promise<{ token: string } | { error: string }> => {
    const baseUrl = getApiBaseUrl();
    const res = await webBucketAdmins.reqPostBucketAdminInvitation(baseUrl, bucketId, body);
    if (!res.ok) {
      return {
        error: res.error.message !== '' ? res.error.message : 'Failed to create invitation',
      };
    }
    const inv = res.data?.invitation;
    if (inv !== undefined) {
      setPendingInvitations((prev) => [...prev, inv]);
      return { token: inv.token };
    }
    return { error: 'Invalid response' };
  };

  const handleDeleteAdmin = async (adminUserId: string) => {
    const baseUrl = getApiBaseUrl();
    const res = await webBucketAdmins.reqDeleteBucketAdmin(baseUrl, bucketId, adminUserId);
    if (res.ok) {
      setAdmins((prev) => prev.filter((a) => (a.user?.idText ?? a.userId) !== adminUserId));
      return { ok: true as const };
    }
    return {
      ok: false as const,
      error: res.error.message !== '' ? res.error.message : 'Failed to remove admin',
    };
  };

  const handleDeleteInvitation = async (invitationId: string) => {
    const baseUrl = getApiBaseUrl();
    const res = await webBucketAdmins.reqDeleteBucketAdminInvitation(
      baseUrl,
      bucketId,
      invitationId
    );
    if (res.ok) {
      setPendingInvitations((prev) => prev.filter((i) => i.id !== invitationId));
      return { ok: true as const };
    }
    return {
      ok: false as const,
      error: res.error.message !== '' ? res.error.message : 'Failed to remove invitation',
    };
  };

  if (loadingRoles) {
    return <Text variant="muted">{tCommon('loading')}</Text>;
  }

  return (
    <BucketAdminsView
      admins={admins}
      pendingInvitations={pendingInvitations}
      ownerId={ownerId}
      labels={labels}
      onCreateInvitation={handleCreateInvitation}
      onDeleteAdmin={handleDeleteAdmin}
      onDeleteInvitation={handleDeleteInvitation}
      getEditHref={(userId) => bucketSettingsAdminEditRoute(bucketId, userId)}
      getInviteLinkUrl={(token) =>
        typeof window !== 'undefined'
          ? `${window.location.origin}/invite/${token}`
          : `/invite/${token}`
      }
      locale={locale}
      roleOptions={roles}
      createNewRoleHref={bucketSettingsRoleNewRoute(bucketId, bucketSettingsAdminsRoute(bucketId))}
      roleSelectLabel={t('roles')}
      createNewRoleOptionLabel={t('customRole')}
    />
  );
}
