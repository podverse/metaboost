import { notFound, redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import type { CrudBit } from '@metaboost/helpers';
import { bitmaskToFlags } from '@metaboost/helpers';
import { managementWebAdmins } from '@metaboost/helpers-requests';
import type { BreadcrumbItem } from '@metaboost/ui';
import {
  Breadcrumbs,
  ButtonLink,
  ContentPageLayout,
  FormActions,
  Stack,
  Text,
} from '@metaboost/ui';

import { ManagementBreadcrumbLink } from '../../../../components/ManagementBreadcrumbLink';
import { ResourcePageCard } from '../../../../components/ResourcePageCard';
import { getServerManagementApiBaseUrl } from '../../../../config/env';
import { getCrudFlags, hasReadPermission } from '../../../../lib/main-nav';
import { withDashboardBreadcrumb } from '../../../../lib/management-breadcrumbs';
import { adminEditRoute, ROUTES } from '../../../../lib/routes';
import { getServerUser } from '../../../../lib/server-auth';
import { getCookieHeader } from '../../../../lib/server-request';
import type { ManagementUser } from '../../../../types/management-api';

type ViewAdminPageProps = {
  params: Promise<{ id: string }>;
};

async function fetchAdmin(id: string): Promise<{ admin: ManagementUser } | null> {
  const cookieHeader = await getCookieHeader();
  const baseUrl = getServerManagementApiBaseUrl();
  try {
    const res = await managementWebAdmins.getAdmin(baseUrl, id, undefined, cookieHeader);
    if (!res.ok || res.data === undefined) return null;
    return { admin: res.data.admin };
  } catch {
    return null;
  }
}

export default async function ViewAdminPage({ params }: ViewAdminPageProps) {
  const user = await getServerUser();

  if (user === null) {
    redirect(ROUTES.LOGIN);
  }

  const canReadAdmins =
    user.isSuperAdmin === true || hasReadPermission(user.permissions, 'adminsCrud');
  if (!canReadAdmins) {
    redirect(ROUTES.ADMINS);
  }

  const { id } = await params;
  const result = await fetchAdmin(id);
  if (result === null) {
    notFound();
  }

  const admin = result.admin;
  const crud = getCrudFlags(user.isSuperAdmin === true, user.permissions, 'adminsCrud');
  const canEdit = crud.update || (admin.isSuperAdmin === true && user.id === id);

  const tCommon = await getTranslations('common');
  const tForm = await getTranslations('common.adminForm');

  const crudLabels: Record<CrudBit, string> = {
    create: tForm('crudCreate'),
    read: tForm('crudRead'),
    update: tForm('crudUpdate'),
    delete: tForm('crudDelete'),
  };

  function isCrudBit(value: string): value is CrudBit {
    return value === 'create' || value === 'read' || value === 'update' || value === 'delete';
  }

  function formatCrudFlags(mask: number): string {
    const flags = bitmaskToFlags(mask);
    const set: string[] = [];
    for (const [key, enabled] of Object.entries(flags)) {
      if (enabled && isCrudBit(key)) {
        set.push(crudLabels[key]);
      }
    }
    return set.length > 0 ? set.join(', ') : '—';
  }

  const adminLabel = admin.displayName ?? admin.username;
  const breadcrumbItems: BreadcrumbItem[] = withDashboardBreadcrumb(tCommon('dashboard'), [
    { label: tCommon('admins'), href: ROUTES.ADMINS },
    { label: adminLabel, href: undefined },
  ]);

  return (
    <ContentPageLayout
      breadcrumbs={<Breadcrumbs items={breadcrumbItems} LinkComponent={ManagementBreadcrumbLink} />}
      contentMaxWidth="form"
    >
      <ResourcePageCard
        title={tCommon('viewAdminTitle', { name: admin.displayName ?? admin.username })}
        skipContainer
      >
        <Stack>
          <Text>
            <strong>{tCommon('adminsTable.displayName')}:</strong> {admin.displayName ?? '—'}
          </Text>
          <Text>
            <strong>{tCommon('adminsTable.username')}:</strong> {admin.username}
          </Text>
          {admin.isSuperAdmin !== true &&
            admin.permissions !== undefined &&
            admin.permissions !== null && (
              <>
                <Text>
                  <strong>{tForm('adminsCrud')}:</strong>{' '}
                  {formatCrudFlags(admin.permissions.adminsCrud)}
                </Text>
                <Text>
                  <strong>{tForm('usersCrud')}:</strong>{' '}
                  {formatCrudFlags(admin.permissions.usersCrud)}
                </Text>
                <Text>
                  <strong>{tForm('eventVisibility')}:</strong> {admin.permissions.eventVisibility}
                </Text>
              </>
            )}
          {admin.isSuperAdmin === true && <Text>{tCommon('viewAdminSuperAdminNote')}</Text>}
          <FormActions>
            <ButtonLink href={ROUTES.ADMINS} variant="secondary">
              {tCommon('adminForm.cancel')}
            </ButtonLink>
            {canEdit && (
              <ButtonLink href={adminEditRoute(id)} variant="primary">
                {tCommon('adminsTable.edit')}
              </ButtonLink>
            )}
          </FormActions>
        </Stack>
      </ResourcePageCard>
    </ContentPageLayout>
  );
}
