import {
  isDateInputYyyyMmDd,
  toUtcIsoForLocalDateEnd,
  toUtcIsoForLocalDateStart,
} from '@metaboost/helpers';
import type { BucketSummaryRangePreset } from '@metaboost/helpers-requests';

export type BucketSummaryView = 'data' | 'graphs';

export type BucketSummaryPref = {
  range: BucketSummaryRangePreset;
  view: BucketSummaryView;
  customFrom?: string;
  customTo?: string;
  /** When true, summary API includes messages from blocked senders. */
  includeBlockedSenderMessages?: boolean;
};

/** Cookie JSON map key for `/bucket/:id` summary prefs (range, view, etc.) shared across all buckets. */
export const BUCKET_SUMMARY_PREFS_COOKIE_KEY_BUCKET_DETAIL = 'bucket-detail-summary';

function isBucketSummaryRangePreset(value: string): value is BucketSummaryRangePreset {
  return (
    value === '24h' ||
    value === '7d' ||
    value === '30d' ||
    value === '1y' ||
    value === 'all-time' ||
    value === 'custom'
  );
}

function isBucketSummaryView(value: string): value is BucketSummaryView {
  return value === 'data' || value === 'graphs';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseCookieMap(rawValue: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(rawValue);
    if (!isRecord(parsed)) {
      return null;
    }
    const record: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(parsed)) {
      record[key] = entry;
    }
    return record;
  } catch {
    return null;
  }
}

export function getBucketSummaryPrefFromCookieValue(
  cookieValue: string | undefined,
  pathKey: string
): BucketSummaryPref | null {
  if (cookieValue === undefined || cookieValue === '' || pathKey === '') return null;
  const map = (() => {
    try {
      const decoded =
        cookieValue.indexOf('%') !== -1 ? decodeURIComponent(cookieValue) : cookieValue;
      return parseCookieMap(decoded);
    } catch {
      return null;
    }
  })();
  if (map === null) return null;
  const entry = map[pathKey];
  if (!isRecord(entry)) {
    return null;
  }
  if (typeof entry.range !== 'string' || !isBucketSummaryRangePreset(entry.range)) {
    return null;
  }
  if (typeof entry.view !== 'string' || !isBucketSummaryView(entry.view)) {
    return null;
  }
  const pref: BucketSummaryPref = { range: entry.range, view: entry.view };
  if (typeof entry.customFrom === 'string' && isDateInputYyyyMmDd(entry.customFrom)) {
    pref.customFrom = entry.customFrom;
  }
  if (typeof entry.customTo === 'string' && isDateInputYyyyMmDd(entry.customTo)) {
    pref.customTo = entry.customTo;
  }
  if (entry.includeBlockedSenderMessages === true) {
    pref.includeBlockedSenderMessages = true;
  }
  return pref;
}

/**
 * Parses the bucket-summary prefs cookie for a pathname key and normalizes invalid `custom`
 * entries (missing dates) to preset `30d` while preserving `view`.
 */
export function resolveInitialBucketSummaryPref(
  cookieValue: string | undefined,
  pathKey: string
): BucketSummaryPref | null {
  const parsedPref = getBucketSummaryPrefFromCookieValue(cookieValue, pathKey);
  if (parsedPref === null) {
    return null;
  }
  const hasValidCustomRange =
    parsedPref.range === 'custom' &&
    parsedPref.customFrom !== undefined &&
    parsedPref.customTo !== undefined;
  if (parsedPref.range === 'custom' && !hasValidCustomRange) {
    return {
      range: '30d',
      view: parsedPref.view,
    };
  }
  return parsedPref;
}

/**
 * Resolves prefs for bucket detail SSR: prefers the shared bucket-detail key, then legacy per-pathname key.
 */
export function resolveInitialBucketSummaryPrefBucketDetail(
  cookieValue: string | undefined,
  legacyBucketPathKey: string
): BucketSummaryPref | null {
  const fromStable = resolveInitialBucketSummaryPref(
    cookieValue,
    BUCKET_SUMMARY_PREFS_COOKIE_KEY_BUCKET_DETAIL
  );
  if (fromStable !== null) {
    return fromStable;
  }
  return resolveInitialBucketSummaryPref(cookieValue, legacyBucketPathKey);
}

/** Query shape for dashboard / single-bucket summary API calls on first load (SSR + client). */
export function buildInitialBucketSummaryApiQuery(
  initialPref: BucketSummaryPref | null,
  baselineCurrency: string | undefined
): {
  range: BucketSummaryRangePreset;
  from?: string;
  to?: string;
  baselineCurrency?: string;
  includeBlockedSenderMessages?: boolean;
} {
  const initialCustomFrom = initialPref?.customFrom;
  const initialCustomTo = initialPref?.customTo;
  const shouldUseCustomSummaryRange =
    initialPref?.range === 'custom' &&
    initialCustomFrom !== undefined &&
    initialCustomTo !== undefined;
  if (shouldUseCustomSummaryRange) {
    return {
      range: initialPref.range,
      from: toUtcIsoForLocalDateStart(initialCustomFrom) ?? undefined,
      to: toUtcIsoForLocalDateEnd(initialCustomTo) ?? undefined,
      baselineCurrency,
      ...(initialPref?.includeBlockedSenderMessages === true
        ? { includeBlockedSenderMessages: true as const }
        : {}),
    };
  }
  return {
    range: initialPref?.range ?? '30d',
    baselineCurrency,
    ...(initialPref?.includeBlockedSenderMessages === true
      ? { includeBlockedSenderMessages: true as const }
      : {}),
  };
}
