'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import {
  MAX_PUBLIC_BOOST_DISPLAY_MINIMUM_MINOR,
  MIN_PUBLIC_BOOST_DISPLAY_MINIMUM_MINOR,
} from '@metaboost/helpers';
import {
  getCurrencyDenominationSpec,
  SUPPORTED_CURRENCIES_ORDERED,
} from '@metaboost/helpers-currency';
import type { BucketType, MbBucketType, RssBucketType } from '@metaboost/helpers-requests';
import { webBuckets } from '@metaboost/helpers-requests';
import {
  Button,
  ButtonLink,
  CheckboxField,
  FormActions,
  FormContainer,
  InfoIcon,
  Input,
  Modal,
  modalCloseProps,
  ModalDialogContent,
  OptionTileSelector,
  Row,
  Select,
  Stack,
  Text,
  Tooltip,
} from '@metaboost/ui';

import { getWebBrandName } from '../../../config/env';
import { getApiBaseUrl } from '../../../lib/api-client';
import { bucketDetailRoute, bucketNewRouteFromAncestry } from '../../../lib/routes';

const MIN_MESSAGE_BODY_MAX_LENGTH = 140;
const MAX_MESSAGE_BODY_MAX_LENGTH = 2500;

type TopLevelBucketCreateType =
  Extract<RssBucketType, 'rss-network' | 'rss-channel'> | Extract<MbBucketType, 'mb-root'>;

export type BucketForForm = {
  id: string;
  bucketType: BucketType;
  isTopLevel: boolean;
  name: string;
  isPublic: boolean;
  messageBodyMaxLength: number;
  preferredCurrency: string;
  publicBoostDisplayMinimumMinor: number;
};

type BucketFormEditSection = 'general' | 'currency';

type BucketFormProps = {
  mode: 'create' | 'edit';
  bucket: BucketForForm | null;
  successHref: string;
  cancelHref: string;
  editSection?: BucketFormEditSection;
};

type BucketUpdatePayload = {
  name?: string;
  isPublic?: boolean;
  messageBodyMaxLength?: number;
  preferredCurrency?: string;
  publicBoostDisplayMinimumMinor?: number;
  applyToDescendants?: boolean;
};

function getMinorUnitI18nKey(currencyCode: string): string {
  const unit = getCurrencyDenominationSpec(currencyCode)?.canonicalAmountUnit ?? 'cents';
  if (
    unit === 'cents' ||
    unit === 'satoshis' ||
    unit === 'pence' ||
    unit === 'yen' ||
    unit === 'rappen' ||
    unit === 'ore' ||
    unit === 'paise' ||
    unit === 'centavos' ||
    unit === 'won'
  ) {
    return unit;
  }
  return 'cents';
}

export function BucketForm({
  mode,
  bucket,
  successHref,
  cancelHref,
  editSection = 'general',
}: BucketFormProps) {
  const t = useTranslations('buckets');
  const tCommon = useTranslations('common');
  const tModal = useTranslations('ui.modal');
  const brandName = getWebBrandName() ?? 'metaboost-web';
  const router = useRouter();
  const [createType, setCreateType] = useState<TopLevelBucketCreateType>('rss-channel');
  const [name, setName] = useState(bucket?.name ?? '');
  const [rssFeedUrl, setRssFeedUrl] = useState('');
  const [isPublic, setIsPublic] = useState(bucket?.isPublic ?? true);
  const [messageBodyMaxLength, setMessageBodyMaxLength] = useState<string>(
    bucket?.messageBodyMaxLength !== undefined ? String(bucket.messageBodyMaxLength) : ''
  );
  const [preferredCurrency, setPreferredCurrency] = useState<string>(
    bucket?.preferredCurrency ?? 'USD'
  );
  const [publicBoostDisplayMinimumMinor, setPublicBoostDisplayMinimumMinor] = useState<string>(
    bucket?.publicBoostDisplayMinimumMinor !== undefined
      ? String(bucket.publicBoostDisplayMinimumMinor)
      : '0'
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showApplyToDescendantsModal, setShowApplyToDescendantsModal] = useState(false);
  const [pendingEditBody, setPendingEditBody] = useState<BucketUpdatePayload | null>(null);
  const isNameEditable =
    mode !== 'edit' ||
    bucket?.bucketType === 'rss-network' ||
    bucket?.bucketType === 'mb-root' ||
    bucket?.bucketType === 'mb-mid' ||
    bucket?.bucketType === 'mb-leaf';

  const patchBucket = async (
    baseUrl: string,
    bucketId: string,
    body: BucketUpdatePayload
  ): Promise<{ ok: boolean; message?: string }> => {
    const res = await fetch(`${baseUrl}/buckets/${bucketId}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return {
        ok: false,
        message: typeof data?.message === 'string' ? data.message : 'Failed to update bucket',
      };
    }
    return { ok: true };
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    if (
      mode === 'create' &&
      (createType === 'rss-network' || createType === 'mb-root') &&
      !name.trim()
    ) {
      setSubmitError(t('name') + ' is required.');
      return;
    }
    if (mode === 'edit' && editSection === 'general' && isNameEditable && !name.trim()) {
      setSubmitError(t('name') + ' is required.');
      return;
    }
    if (mode === 'create' && createType === 'rss-channel' && rssFeedUrl.trim() === '') {
      setSubmitError(t('rssFeedUrl') + ' is required.');
      return;
    }
    if (mode === 'edit' && editSection === 'general') {
      const parsedMessageBodyMaxLength = parseInt(messageBodyMaxLength, 10);
      const messageBodyMaxLengthIsValid =
        Number.isInteger(parsedMessageBodyMaxLength) &&
        parsedMessageBodyMaxLength >= MIN_MESSAGE_BODY_MAX_LENGTH &&
        parsedMessageBodyMaxLength <= MAX_MESSAGE_BODY_MAX_LENGTH;
      if (!messageBodyMaxLengthIsValid) {
        setSubmitError(t('messageBodyMaxLengthInvalid'));
        return;
      }
    }
    if (mode === 'edit' && editSection === 'currency') {
      const parsedPublicBoostDisplayMinimumMinor = parseInt(publicBoostDisplayMinimumMinor, 10);
      const publicBoostDisplayMinimumMinorIsValid =
        Number.isInteger(parsedPublicBoostDisplayMinimumMinor) &&
        parsedPublicBoostDisplayMinimumMinor >= MIN_PUBLIC_BOOST_DISPLAY_MINIMUM_MINOR &&
        parsedPublicBoostDisplayMinimumMinor <= MAX_PUBLIC_BOOST_DISPLAY_MINIMUM_MINOR;
      if (!publicBoostDisplayMinimumMinorIsValid) {
        setSubmitError(t('publicBoostDisplayMinimumMinorInvalid'));
        return;
      }
    }
    setLoading(true);
    const baseUrl = getApiBaseUrl();
    const body: BucketUpdatePayload = {
      isPublic,
    };
    if (mode !== 'edit' || (editSection === 'general' && isNameEditable)) {
      body.name = name.trim();
    }
    if (mode === 'edit' && editSection === 'general') {
      body.messageBodyMaxLength = parseInt(messageBodyMaxLength, 10);
    }
    if (mode === 'edit' && editSection === 'currency') {
      body.preferredCurrency = preferredCurrency;
      body.publicBoostDisplayMinimumMinor = parseInt(publicBoostDisplayMinimumMinor, 10);
    }

    try {
      if (mode === 'create') {
        let createBody: webBuckets.CreateBucketBody;
        if (createType === 'rss-network') {
          createBody = { type: 'rss-network', name: name.trim(), isPublic };
        } else if (createType === 'mb-root') {
          createBody = { type: 'mb-root', name: name.trim(), isPublic };
        } else {
          createBody = { type: 'rss-channel', rssFeedUrl: rssFeedUrl.trim(), isPublic };
        }
        const res = await webBuckets.reqPostCreateBucket(baseUrl, createBody);
        if (!res.ok) {
          setSubmitError(res.error.message || 'Failed to create bucket');
          return;
        }
        if (res.data?.bucket === undefined) {
          setSubmitError('Failed to create bucket');
          return;
        }
        const created = res.data.bucket;
        if (createType === 'rss-channel') {
          const path = bucketDetailRoute(created.idText);
          router.push(`${path}?tab=add-to-rss`);
          return;
        }
        if (createType === 'mb-root') {
          const path = bucketDetailRoute(created.idText);
          router.push(`${path}?tab=endpoint`);
          return;
        }
        router.push(bucketNewRouteFromAncestry([created.idText]));
        return;
      } else if (bucket !== null) {
        const settingsChanged =
          (body.isPublic !== undefined && body.isPublic !== bucket.isPublic) ||
          (body.messageBodyMaxLength !== undefined &&
            body.messageBodyMaxLength !== bucket.messageBodyMaxLength) ||
          (body.preferredCurrency !== undefined &&
            body.preferredCurrency !== bucket.preferredCurrency) ||
          (body.publicBoostDisplayMinimumMinor !== undefined &&
            body.publicBoostDisplayMinimumMinor !== bucket.publicBoostDisplayMinimumMinor);
        if (settingsChanged) {
          const childrenRes = await fetch(`${baseUrl}/buckets/${bucket.id}/buckets`, {
            credentials: 'include',
          });
          const childrenJson = await childrenRes.json().catch(() => ({}));
          const hasChildren = childrenRes.ok && (childrenJson?.buckets?.length ?? 0) > 0;
          if (hasChildren) {
            setPendingEditBody(body);
            setShowApplyToDescendantsModal(true);
            return;
          }
        }
        const patchResult = await patchBucket(baseUrl, bucket.id, body);
        if (!patchResult.ok) {
          setSubmitError(patchResult.message ?? 'Failed to update bucket');
          return;
        }
      }
      router.push(successHref);
    } catch {
      setSubmitError('Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormContainer onSubmit={handleSubmit}>
      <Stack>
        {mode === 'create' && (
          <OptionTileSelector
            label={t('bucketTypeLabel')}
            options={[
              {
                value: 'rss-channel',
                label: t('bucketTypeRssChannel'),
                iconClassName: 'fa-solid fa-rss',
              },
              {
                value: 'rss-network',
                label: t('bucketTypeRssNetwork'),
                iconClassName: 'fa-solid fa-diagram-project',
              },
              {
                value: 'mb-root',
                label: t('bucketTypeCustom'),
                iconClassName: 'fa-solid fa-sliders',
              },
            ]}
            value={createType}
            onChange={(value) => {
              const nextType =
                value === 'rss-channel'
                  ? 'rss-channel'
                  : value === 'mb-root'
                    ? 'mb-root'
                    : 'rss-network';
              setCreateType(nextType);
              setSubmitError(null);
            }}
            disabled={loading}
          />
        )}
        {mode === 'create' && createType === 'rss-network' && (
          <>
            <Text as="p" size="sm">
              {t('bucketTypeRssNetworkDescription')}
            </Text>
            <Input
              label={t('name')}
              type="text"
              value={name}
              onChange={setName}
              disabled={loading}
              required
            />
          </>
        )}
        {mode === 'create' && createType === 'mb-root' && (
          <>
            <Text as="p" size="sm">
              {t('bucketTypeCustomDescription', { brand_name: brandName })}
            </Text>
            <Input
              label={t('name')}
              type="text"
              value={name}
              onChange={setName}
              disabled={loading}
              required
            />
          </>
        )}
        {mode === 'create' && createType === 'rss-channel' && (
          <>
            <Text as="p" size="sm">
              {t('bucketTypeRssChannelDescription', { brand_name: brandName })}
            </Text>
            <Input
              label={t('rssFeedUrl')}
              type="url"
              value={rssFeedUrl}
              onChange={setRssFeedUrl}
              disabled={loading}
              required
              placeholder={t('rssFeedUrlPlaceholder')}
            />
          </>
        )}
        {mode === 'edit' && editSection === 'general' && (
          <Input
            label={t('name')}
            type="text"
            value={name}
            onChange={setName}
            disabled={loading || !isNameEditable}
            required={isNameEditable}
          />
        )}
        {mode === 'edit' && editSection === 'general' && !isNameEditable && (
          <Text size="sm" variant="muted">
            {t('derivedBucketNameNotice')}
          </Text>
        )}
        {mode === 'edit' && editSection === 'general' && (
          <Input
            label={t('messageBodyMaxLengthLabel')}
            type="number"
            min={MIN_MESSAGE_BODY_MAX_LENGTH}
            max={MAX_MESSAGE_BODY_MAX_LENGTH}
            value={messageBodyMaxLength}
            onChange={setMessageBodyMaxLength}
            disabled={loading}
            placeholder={t('messageBodyMaxLengthPlaceholder')}
            required
          />
        )}
        {mode === 'edit' && editSection === 'currency' && (
          <>
            <Select
              label={t('baselineCurrencyLabel')}
              options={SUPPORTED_CURRENCIES_ORDERED.map((currencyCode) => ({
                value: currencyCode,
                label: currencyCode,
              }))}
              value={preferredCurrency}
              onChange={(value) => setPreferredCurrency(value)}
              disabled={loading}
            />
            <Input
              label={t('publicBoostDisplayMinimumMinorLabel', {
                currency: preferredCurrency,
                unit: t(`currencyMinorUnits.${getMinorUnitI18nKey(preferredCurrency)}`),
              })}
              type="number"
              min={MIN_PUBLIC_BOOST_DISPLAY_MINIMUM_MINOR}
              max={MAX_PUBLIC_BOOST_DISPLAY_MINIMUM_MINOR}
              value={publicBoostDisplayMinimumMinor}
              onChange={setPublicBoostDisplayMinimumMinor}
              disabled={loading}
              placeholder={t('publicBoostDisplayMinimumMinorPlaceholder')}
              required
            />
            <Text size="sm" variant="muted">
              {t('publicBoostDisplayMinimumMinorHelp', {
                brand_name: brandName,
                currency: preferredCurrency,
                unit: t(`currencyMinorUnits.${getMinorUnitI18nKey(preferredCurrency)}`),
              })}
            </Text>
          </>
        )}
        {(mode === 'create' || editSection === 'general') && (
          <Row>
            <CheckboxField
              label={t('isPublic')}
              checked={isPublic}
              onChange={setIsPublic}
              disabled={loading}
            />
            <Tooltip content={t('publicTooltip')}>
              <InfoIcon size={18} />
            </Tooltip>
          </Row>
        )}
        {submitError !== null && (
          <Text variant="error" size="sm" as="p" role="alert">
            {submitError}
          </Text>
        )}
        <FormActions>
          <Button type="submit" variant="primary" loading={loading}>
            {mode === 'create' ? tCommon('addBucket') : tCommon('save')}
          </Button>
          <ButtonLink href={cancelHref} variant="secondary">
            {tCommon('cancel')}
          </ButtonLink>
        </FormActions>
      </Stack>
      {showApplyToDescendantsModal && pendingEditBody !== null && bucket !== null ? (
        <Modal
          withBackdrop
          backdropOpaque
          {...modalCloseProps(
            loading ? undefined : () => setShowApplyToDescendantsModal(false),
            tModal('ariaClose')
          )}
        >
          <ModalDialogContent
            actions={
              <>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    setSubmitError(null);
                    const patchResult = await patchBucket(
                      getApiBaseUrl(),
                      bucket.id,
                      pendingEditBody
                    );
                    if (!patchResult.ok) {
                      setSubmitError(patchResult.message ?? 'Failed to update bucket');
                      setLoading(false);
                      setShowApplyToDescendantsModal(false);
                      setPendingEditBody(null);
                      return;
                    }
                    setShowApplyToDescendantsModal(false);
                    setPendingEditBody(null);
                    setLoading(false);
                    router.push(successHref);
                  }}
                >
                  {t('applySettingsScopeThisBucketOnly')}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  loading={loading}
                  onClick={async () => {
                    setLoading(true);
                    setSubmitError(null);
                    const patchResult = await patchBucket(getApiBaseUrl(), bucket.id, {
                      ...pendingEditBody,
                      applyToDescendants: true,
                    });
                    if (!patchResult.ok) {
                      setSubmitError(patchResult.message ?? 'Failed to update bucket');
                      setLoading(false);
                      setShowApplyToDescendantsModal(false);
                      setPendingEditBody(null);
                      return;
                    }
                    setShowApplyToDescendantsModal(false);
                    setPendingEditBody(null);
                    setLoading(false);
                    router.push(successHref);
                  }}
                >
                  {t('applySettingsScopeAllSubBuckets')}
                </Button>
              </>
            }
          >
            <Text as="p">{t('applySettingsScopePrompt')}</Text>
          </ModalDialogContent>
        </Modal>
      ) : null}
    </FormContainer>
  );
}
