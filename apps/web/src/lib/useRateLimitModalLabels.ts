'use client';

import { useTranslations } from 'next-intl';

import { rateLimitRetryDuration } from '@metaboost/helpers';
import type { RateLimitModalLabels } from '@metaboost/ui';

export function useRateLimitModalLabels(
  retryAfterSeconds: number | null | undefined
): RateLimitModalLabels {
  const t = useTranslations('ui.rateLimitModal');
  const tModal = useTranslations('ui.modal');
  const duration = rateLimitRetryDuration(retryAfterSeconds);
  let body: string;
  if (duration === undefined) {
    body = t('bodyFallback');
  } else {
    switch (duration.unit) {
      case 'minutes':
        body = t('bodyWithTime', { time: t('timeMinutes', { count: duration.count }) });
        break;
      case 'seconds':
        body = t('bodyWithTime', { time: t('timeSeconds', { count: duration.count }) });
        break;
    }
  }
  return {
    title: t('title'),
    body,
    closeAriaLabel: tModal('ariaClose'),
  };
}
