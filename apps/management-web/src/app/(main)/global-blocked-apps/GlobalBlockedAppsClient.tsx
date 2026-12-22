'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { ManagementRegistryAppItem } from '@metaboost/helpers-requests';
import { managementWebApps } from '@metaboost/helpers-requests';
import {
  CheckboxField,
  InfoIcon,
  SectionWithHeading,
  Stack,
  Table,
  Text,
  Tooltip,
} from '@metaboost/ui';

import { getManagementApiBaseUrl } from '../../../config/env';

import styles from './GlobalBlockedAppsClient.module.scss';

export function GlobalBlockedAppsClient() {
  const t = useTranslations('buckets');
  const tCommon = useTranslations('common');
  const baseUrl = getManagementApiBaseUrl();
  const [apps, setApps] = useState<ManagementRegistryAppItem[]>([]);
  const [loading, setLoading] = useState(true);
  /** In-flight toggles (do not `disabled` the checkbox — that reverts controlled `checked` before fetch runs). */
  const inFlight = useRef<Set<string>>(new Set());

  const listApps = useCallback(async (): Promise<ManagementRegistryAppItem[]> => {
    const res = await managementWebApps.listRegistryApps(baseUrl);
    if (!res.ok || res.data === undefined) {
      return [];
    }
    return res.data.apps;
  }, [baseUrl]);

  const load = useCallback(
    async (options?: { showLoadingOverlay?: boolean }): Promise<void> => {
      const showLoadingOverlay = options?.showLoadingOverlay !== false;
      if (showLoadingOverlay) {
        setLoading(true);
      }
      setApps(await listApps());
      setLoading(false);
    },
    [listApps]
  );

  useEffect(() => {
    void load();
  }, [load]);

  const sortedApps = useMemo(
    () => [...apps].sort((a, b) => a.displayName.localeCompare(b.displayName)),
    [apps]
  );

  const handleToggleGlobalBlocked = useCallback(
    async (app: ManagementRegistryAppItem, nextGlobalBlocked: boolean): Promise<void> => {
      if (inFlight.current.has(app.appId)) {
        return;
      }
      inFlight.current.add(app.appId);
      try {
        if (nextGlobalBlocked) {
          await managementWebApps.addGlobalBlockedApp(baseUrl, { appId: app.appId });
        } else {
          await managementWebApps.removeGlobalBlockedApp(baseUrl, app.appId);
        }
        await load({ showLoadingOverlay: false });
      } finally {
        inFlight.current.delete(app.appId);
      }
    },
    [baseUrl, load]
  );

  if (loading) {
    return <Text variant="muted">{tCommon('loading')}</Text>;
  }

  return (
    <SectionWithHeading title={t('blockedAppsGlobalPageHeading')}>
      <Stack>
        <Text variant="muted">{t('blockedAppsGlobalPageDescription')}</Text>
        {sortedApps.length === 0 ? (
          <Text variant="muted">{t('blockedAppsEmpty')}</Text>
        ) : (
          <Table.ScrollContainer>
            <Table>
              <Table.Head>
                <Table.Row>
                  <Table.HeaderCell>{t('blockedAppsNameColumn')}</Table.HeaderCell>
                  <Table.HeaderCell>{t('blockedAppsStatusColumn')}</Table.HeaderCell>
                  <Table.HeaderCell>{t('blockedAppsGlobalBlockedColumn')}</Table.HeaderCell>
                </Table.Row>
              </Table.Head>
              <Table.Body>
                {sortedApps.map((app) => {
                  const registryBlocked = app.blockedEverywhereReason === 'registry';
                  return (
                    <Table.Row key={app.appId}>
                      <Table.Cell>{app.displayName}</Table.Cell>
                      <Table.Cell>
                        <span className={styles.statusText}>{app.status}</span>
                        {registryBlocked ? (
                          <Tooltip content={t('blockedAppsRegistryDisabledTooltip')}>
                            <InfoIcon size={16} />
                          </Tooltip>
                        ) : null}
                      </Table.Cell>
                      <Table.Cell>
                        <CheckboxField
                          label={t('blockedAppsGlobalBlockedLabel')}
                          checked={app.globallyBlocked}
                          disabled={registryBlocked}
                          onChange={(checked) => {
                            void handleToggleGlobalBlocked(app, checked);
                          }}
                        />
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table>
          </Table.ScrollContainer>
        )}
      </Stack>
    </SectionWithHeading>
  );
}
