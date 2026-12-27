import type {
  AuthenticatedBillingMembershipReadModelData,
  PublicProductMembershipReadModelData,
  ResolvedProductMembership,
} from '@metaboost/helpers';

import type {
  CustomManagementAdminRoleItem,
  ManagementAdminRoleItem,
} from './management-web/adminRoles.js';
import type { ManagementRegistryAppItem } from './management-web/apps.js';
import type {
  BillingPriceAuditEntryDto,
  BillingPriceAuditPayload,
  BillingPriceWindowDto,
  BillingPriceWindowsPayload,
} from './management-web/billingPrices.js';
import type {
  ManagementBucketAdmin,
  ManagementBucketAdminInvitation,
} from './management-web/bucketAdmins.js';
import type {
  ListBucketMessagesResponse,
  ManagementBucketMessage,
} from './management-web/bucketMessages.js';
import type { BucketRoleItem, CustomBucketRoleItem } from './management-web/bucketRoles.js';
import type { ListBucketsData, ManagementBucket } from './management-web/buckets.js';
import type { ResolvedProductMembershipResponse } from './management-web/productMembership.js';
import type { CreateUserResponse } from './management-web/users.js';
import { isObjectRecord } from './request.js';
import type {
  Bucket,
  BucketBlockedApp,
  BucketBlockedSender,
  BucketMessage,
  BucketSummaryData,
  BucketType,
  PublicBucket,
  PublicBucketConversion,
  PublicBucketMessage,
  PublicExchangeRatesConversion,
  RegistryBucketAppPolicyItem,
} from './types/bucket-types.js';
import type { ListAdminsData, PublicManagementUser } from './types/management-admin-types.js';
import type { ListEventsData, PublicManagementEvent } from './types/management-event-types.js';
import type {
  ListTermsVersionsData,
  ManagementTermsVersion,
} from './types/management-terms-types.js';
import type { ListUsersData, PublicMainAppUser } from './types/management-user-types.js';
import type { UsernameAvailableData, WebPushSubscriptionDto } from './web/auth.js';
import type {
  BucketMessagesListResponse,
  BucketNotificationPreferencePatchResponse,
  BucketNotificationPreferenceResponse,
  PublicBucketMessagesListResponse,
  VerifyRssChannelResponse,
} from './web/buckets.js';
import type {
  AuthenticatedBillingMembershipPayload,
  PublicProductMembershipPayload,
} from './web/product.js';

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

function isStringOrNull(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isBucketType(value: unknown): value is BucketType {
  return (
    value === 'rss-network' ||
    value === 'rss-channel' ||
    value === 'rss-item' ||
    value === 'mb-root' ||
    value === 'mb-mid' ||
    value === 'mb-leaf'
  );
}

function parseArray<T>(
  value: unknown,
  parseItem: (item: unknown) => T | undefined
): T[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const items: T[] = [];
  for (const item of value) {
    const parsed = parseItem(item);
    if (parsed === undefined) {
      return undefined;
    }
    items.push(parsed);
  }
  return items;
}

export function parseVoid(_value: unknown): undefined {
  return undefined;
}

export function parseUnknown(value: unknown): unknown {
  return value;
}

function parseBucketRss(value: unknown): NonNullable<Bucket['rss']> | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.rssFeedUrl) ||
    !isString(value.rssPodcastGuid) ||
    !isString(value.rssChannelTitle)
  ) {
    return undefined;
  }
  return {
    rssFeedUrl: value.rssFeedUrl,
    rssPodcastGuid: value.rssPodcastGuid,
    rssChannelTitle: value.rssChannelTitle,
    rssLastParseAttempt: isStringOrNull(value.rssLastParseAttempt)
      ? value.rssLastParseAttempt
      : null,
    rssLastSuccessfulParse: isStringOrNull(value.rssLastSuccessfulParse)
      ? value.rssLastSuccessfulParse
      : null,
    rssVerified: isStringOrNull(value.rssVerified) ? value.rssVerified : null,
    rssVerificationFailedAt: isStringOrNull(value.rssVerificationFailedAt)
      ? value.rssVerificationFailedAt
      : null,
    rssLastParsedFeedHash: isStringOrNull(value.rssLastParsedFeedHash)
      ? value.rssLastParsedFeedHash
      : null,
  };
}

function parseBucketRssItem(value: unknown): NonNullable<Bucket['rssItem']> | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.rssItemGuid) ||
    !isString(value.rssItemPubDate) ||
    !isBoolean(value.orphaned)
  ) {
    return undefined;
  }
  return {
    rssItemGuid: value.rssItemGuid,
    rssItemPubDate: value.rssItemPubDate,
    orphaned: value.orphaned,
  };
}

export function parseBucket(value: unknown): Bucket | undefined {
  if (!isObjectRecord(value) || !isBucketType(value.type)) {
    return undefined;
  }
  if (
    !isString(value.id) ||
    !isString(value.idText) ||
    !isString(value.ownerId) ||
    !isString(value.name) ||
    !isBoolean(value.isPublic) ||
    !(value.parentBucketId === null || isString(value.parentBucketId)) ||
    !isNumber(value.messageBodyMaxLength) ||
    !isString(value.preferredCurrency) ||
    !isNumber(value.publicBoostDisplayMinimumMinor) ||
    !isString(value.conversionEndpointUrl) ||
    !isString(value.createdAt) ||
    !isString(value.updatedAt)
  ) {
    return undefined;
  }
  const bucket: Bucket = {
    id: value.id,
    idText: value.idText,
    ownerId: value.ownerId,
    name: value.name,
    type: value.type,
    isPublic: value.isPublic,
    parentBucketId: value.parentBucketId,
    messageBodyMaxLength: value.messageBodyMaxLength,
    preferredCurrency: value.preferredCurrency,
    publicBoostDisplayMinimumMinor: value.publicBoostDisplayMinimumMinor,
    conversionEndpointUrl: value.conversionEndpointUrl,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
  if (value.lastMessageAt === null || isString(value.lastMessageAt)) {
    bucket.lastMessageAt = value.lastMessageAt;
  }
  if (value.rss === null) {
    bucket.rss = null;
  } else if (value.rss !== undefined) {
    const rss = parseBucketRss(value.rss);
    if (rss === undefined) {
      return undefined;
    }
    bucket.rss = rss;
  }
  if (value.rssItem === null) {
    bucket.rssItem = null;
  } else if (value.rssItem !== undefined) {
    const rssItem = parseBucketRssItem(value.rssItem);
    if (rssItem === undefined) {
      return undefined;
    }
    bucket.rssItem = rssItem;
  }
  return bucket;
}

export function parseBucketEnvelope(value: unknown): { bucket: Bucket } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const bucket = parseBucket(value.bucket);
  return bucket === undefined ? undefined : { bucket };
}

export function parseBucketsEnvelope(value: unknown): { buckets: Bucket[] } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const buckets = parseArray(value.buckets, parseBucket);
  return buckets === undefined ? undefined : { buckets };
}

export function parsePublicBucket(value: unknown): PublicBucket | undefined {
  if (!isObjectRecord(value) || !isBucketType(value.type) || !Array.isArray(value.ancestors)) {
    return undefined;
  }
  if (
    !isString(value.id) ||
    !isString(value.idText) ||
    !isString(value.name) ||
    !isBoolean(value.isPublic) ||
    !(value.parentBucketId === null || isString(value.parentBucketId)) ||
    !isNumber(value.messageBodyMaxLength) ||
    !isString(value.preferredCurrency) ||
    !isNumber(value.publicBoostDisplayMinimumMinor) ||
    !isString(value.conversionEndpointUrl)
  ) {
    return undefined;
  }
  const ancestors = parseArray(value.ancestors, (item) => {
    if (!isObjectRecord(item) || !isString(item.idText) || !isString(item.name)) {
      return undefined;
    }
    return { idText: item.idText, name: item.name };
  });
  if (ancestors === undefined) {
    return undefined;
  }
  return {
    id: value.id,
    idText: value.idText,
    name: value.name,
    type: value.type,
    isPublic: value.isPublic,
    parentBucketId: value.parentBucketId,
    messageBodyMaxLength: value.messageBodyMaxLength,
    preferredCurrency: value.preferredCurrency,
    publicBoostDisplayMinimumMinor: value.publicBoostDisplayMinimumMinor,
    conversionEndpointUrl: value.conversionEndpointUrl,
    ancestors,
  };
}

export function parsePublicBucketEnvelope(value: unknown): { bucket?: PublicBucket } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  if (value.bucket === undefined) {
    return {};
  }
  const bucket = parsePublicBucket(value.bucket);
  return bucket === undefined ? undefined : { bucket };
}

function parseBucketMessage(value: unknown): BucketMessage | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isString(value.bucketId) ||
    !isStringOrNull(value.senderName) ||
    !isString(value.body) ||
    !isString(value.createdAt)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    bucketId: value.bucketId,
    senderName: value.senderName,
    body: value.body,
    createdAt: value.createdAt,
  };
}

export function parseBucketMessagesList(value: unknown): BucketMessagesListResponse | undefined {
  if (
    !isObjectRecord(value) ||
    !isNumber(value.page) ||
    !isNumber(value.limit) ||
    !isNumber(value.total) ||
    !isNumber(value.totalPages)
  ) {
    return undefined;
  }
  const messages =
    value.messages === undefined ? undefined : parseArray(value.messages, parseBucketMessage);
  if (value.messages !== undefined && messages === undefined) {
    return undefined;
  }
  return {
    messages,
    page: value.page,
    limit: value.limit,
    total: value.total,
    totalPages: value.totalPages,
  };
}

function parsePublicBucketMessage(value: unknown): PublicBucketMessage | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isStringOrNull(value.senderName) ||
    !isString(value.body) ||
    !isString(value.createdAt)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    senderName: value.senderName,
    body: value.body,
    createdAt: value.createdAt,
  };
}

export function parsePublicBucketMessagesList(
  value: unknown
): PublicBucketMessagesListResponse | undefined {
  if (
    !isObjectRecord(value) ||
    !isNumber(value.page) ||
    !isNumber(value.limit) ||
    !isNumber(value.total) ||
    !isNumber(value.totalPages)
  ) {
    return undefined;
  }
  const messages =
    value.messages === undefined ? undefined : parseArray(value.messages, parsePublicBucketMessage);
  if (value.messages !== undefined && messages === undefined) {
    return undefined;
  }
  return {
    messages,
    page: value.page,
    limit: value.limit,
    total: value.total,
    totalPages: value.totalPages,
  };
}

export function parseNotificationPreference(
  value: unknown
): BucketNotificationPreferenceResponse | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.bucketId) ||
    !isBoolean(value.enabled) ||
    !isBoolean(value.hasExplicitPreference)
  ) {
    return undefined;
  }
  return {
    bucketId: value.bucketId,
    enabled: value.enabled,
    hasExplicitPreference: value.hasExplicitPreference,
  };
}

export function parseNotificationPreferencePatch(
  value: unknown
): BucketNotificationPreferencePatchResponse | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.bucketId) ||
    !isBoolean(value.enabled) ||
    !isBoolean(value.applyToDescendants)
  ) {
    return undefined;
  }
  return {
    bucketId: value.bucketId,
    enabled: value.enabled,
    applyToDescendants: value.applyToDescendants,
  };
}

export function parseBucketSummary(value: unknown): BucketSummaryData | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.baselineCurrency) ||
    !isObjectRecord(value.range) ||
    !isObjectRecord(value.totals)
  ) {
    return undefined;
  }
  if (
    (value.range.preset !== '24h' &&
      value.range.preset !== '7d' &&
      value.range.preset !== '30d' &&
      value.range.preset !== '1y' &&
      value.range.preset !== 'all-time' &&
      value.range.preset !== 'custom') ||
    !(value.range.from === null || isString(value.range.from)) ||
    !(value.range.to === null || isString(value.range.to)) ||
    !isString(value.totals.convertedAmount) ||
    !isNumber(value.totals.messageCount) ||
    !isNumber(value.totals.ignoredConversionEntries) ||
    !Array.isArray(value.breakdown) ||
    !Array.isArray(value.series) ||
    !Array.isArray(value.supportedBaselineCurrencies)
  ) {
    return undefined;
  }
  const breakdown = parseArray(value.breakdown, (row) => {
    if (
      !isObjectRecord(row) ||
      !isString(row.totalAmount) ||
      !isNumber(row.messageCount) ||
      !isBoolean(row.includedInConvertedTotal)
    ) {
      return undefined;
    }
    return {
      currency: isStringOrNull(row.currency) ? row.currency : null,
      amountUnit: isStringOrNull(row.amountUnit) ? row.amountUnit : null,
      totalAmount: row.totalAmount,
      convertedAmount: isStringOrNull(row.convertedAmount) ? row.convertedAmount : null,
      messageCount: row.messageCount,
      includedInConvertedTotal: row.includedInConvertedTotal,
    };
  });
  const series = parseArray(value.series, (point) => {
    if (
      !isObjectRecord(point) ||
      !isString(point.bucketStart) ||
      !isString(point.convertedAmount) ||
      !isNumber(point.messageCount)
    ) {
      return undefined;
    }
    return {
      bucketStart: point.bucketStart,
      convertedAmount: point.convertedAmount,
      messageCount: point.messageCount,
    };
  });
  if (breakdown === undefined || series === undefined) {
    return undefined;
  }
  return {
    baselineCurrency: value.baselineCurrency,
    range: {
      preset: value.range.preset,
      from: value.range.from,
      to: value.range.to,
    },
    totals: {
      convertedAmount: value.totals.convertedAmount,
      messageCount: value.totals.messageCount,
      ignoredConversionEntries: value.totals.ignoredConversionEntries,
    },
    breakdown,
    series,
    supportedBaselineCurrencies: value.supportedBaselineCurrencies.filter(isString),
  };
}

function parseBlockedSender(value: unknown): BucketBlockedSender | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isString(value.rootBucketId) ||
    !isString(value.senderGuid) ||
    !isStringOrNull(value.labelSnapshot) ||
    !isString(value.createdAt)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    rootBucketId: value.rootBucketId,
    senderGuid: value.senderGuid,
    labelSnapshot: value.labelSnapshot,
    createdAt: value.createdAt,
  };
}

export function parseBlockedSendersEnvelope(
  value: unknown
): { blockedSenders: BucketBlockedSender[] } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const blockedSenders = parseArray(value.blockedSenders, parseBlockedSender);
  return blockedSenders === undefined ? undefined : { blockedSenders };
}

export function parseBlockedSenderEnvelope(
  value: unknown
): { blockedSender: BucketBlockedSender } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const blockedSender = parseBlockedSender(value.blockedSender);
  return blockedSender === undefined ? undefined : { blockedSender };
}

function parseBlockedApp(value: unknown): BucketBlockedApp | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isString(value.rootBucketId) ||
    !isString(value.appId) ||
    !isStringOrNull(value.appNameSnapshot) ||
    !isString(value.createdAt)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    rootBucketId: value.rootBucketId,
    appId: value.appId,
    appNameSnapshot: value.appNameSnapshot,
    createdAt: value.createdAt,
  };
}

export function parseBlockedAppsEnvelope(
  value: unknown
): { blockedApps: BucketBlockedApp[] } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const blockedApps = parseArray(value.blockedApps, parseBlockedApp);
  return blockedApps === undefined ? undefined : { blockedApps };
}

export function parseBlockedAppEnvelope(
  value: unknown
): { blockedApp: BucketBlockedApp } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const blockedApp = parseBlockedApp(value.blockedApp);
  return blockedApp === undefined ? undefined : { blockedApp };
}

function parseRegistryAppPolicy(value: unknown): RegistryBucketAppPolicyItem | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.appId) ||
    !isString(value.displayName) ||
    (value.status !== 'active' && value.status !== 'suspended' && value.status !== 'revoked') ||
    !isBoolean(value.bucketBlocked) ||
    !(value.bucketBlockedId === null || isString(value.bucketBlockedId)) ||
    !isBoolean(value.globallyBlocked) ||
    !isBoolean(value.blockedEverywhere)
  ) {
    return undefined;
  }
  return {
    appId: value.appId,
    displayName: value.displayName,
    status: value.status,
    bucketBlocked: value.bucketBlocked,
    bucketBlockedId: value.bucketBlockedId,
    globallyBlocked: value.globallyBlocked,
    blockedEverywhere: value.blockedEverywhere,
    blockedEverywhereReason:
      value.blockedEverywhereReason === 'registry' ||
      value.blockedEverywhereReason === 'global_override'
        ? value.blockedEverywhereReason
        : null,
  };
}

export function parseRegistryAppsEnvelope(
  value: unknown
): { apps: RegistryBucketAppPolicyItem[] } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const apps = parseArray(value.apps, parseRegistryAppPolicy);
  return apps === undefined ? undefined : { apps };
}

export function parseVerifyRss(value: unknown): VerifyRssChannelResponse | undefined {
  if (
    !isObjectRecord(value) ||
    value.verified !== true ||
    !isString(value.parsedPodcastGuid) ||
    !isString(value.parsedChannelTitle) ||
    !isObjectRecord(value.sync)
  ) {
    return undefined;
  }
  if (
    !isNumber(value.sync.totalFeedItemsWithGuid) ||
    !isNumber(value.sync.activeItemBuckets) ||
    !isNumber(value.sync.createdItemBuckets) ||
    !isNumber(value.sync.updatedItemBuckets) ||
    !isNumber(value.sync.orphanedItemBuckets) ||
    !isNumber(value.sync.restoredItemBuckets)
  ) {
    return undefined;
  }
  return {
    verified: true,
    parsedPodcastGuid: value.parsedPodcastGuid,
    parsedChannelTitle: value.parsedChannelTitle,
    sync: {
      totalFeedItemsWithGuid: value.sync.totalFeedItemsWithGuid,
      activeItemBuckets: value.sync.activeItemBuckets,
      createdItemBuckets: value.sync.createdItemBuckets,
      updatedItemBuckets: value.sync.updatedItemBuckets,
      orphanedItemBuckets: value.sync.orphanedItemBuckets,
      restoredItemBuckets: value.sync.restoredItemBuckets,
    },
  };
}

export function parsePublicBucketConversion(value: unknown): PublicBucketConversion | undefined {
  if (
    !isObjectRecord(value) ||
    !isObjectRecord(value.source) ||
    !isObjectRecord(value.target) ||
    !isObjectRecord(value.ratio) ||
    !isObjectRecord(value.metadata)
  ) {
    return undefined;
  }
  if (
    !isString(value.source.currency) ||
    !isString(value.source.amountUnit) ||
    !isNumber(value.source.minorUnitExponent) ||
    !isString(value.target.currency) ||
    !isString(value.target.amountUnit) ||
    !isNumber(value.target.minorUnitExponent) ||
    !isString(value.ratio.sourceMajorToTargetMajor) ||
    !isString(value.ratio.targetMajorToSourceMajor) ||
    value.ratio.roundingMode !== 'half_up' ||
    !isString(value.metadata.exchangeRatesFetchedAt) ||
    !isString(value.metadata.fiatBaseCurrency) ||
    !isString(value.metadata.serverStandardCurrency)
  ) {
    return undefined;
  }
  return {
    source: {
      currency: value.source.currency,
      amountUnit: value.source.amountUnit,
      minorUnitExponent: value.source.minorUnitExponent,
    },
    target: {
      currency: value.target.currency,
      amountUnit: value.target.amountUnit,
      minorUnitExponent: value.target.minorUnitExponent,
    },
    ratio: {
      sourceMajorToTargetMajor: value.ratio.sourceMajorToTargetMajor,
      targetMajorToSourceMajor: value.ratio.targetMajorToSourceMajor,
      roundingMode: 'half_up',
    },
    metadata: {
      exchangeRatesFetchedAt: value.metadata.exchangeRatesFetchedAt,
      fiatBaseCurrency: value.metadata.fiatBaseCurrency,
      serverStandardCurrency: value.metadata.serverStandardCurrency,
    },
  };
}

export function parsePublicExchangeRates(
  value: unknown
): PublicExchangeRatesConversion | undefined {
  if (
    !isObjectRecord(value) ||
    !isObjectRecord(value.source) ||
    !isObjectRecord(value.metadata) ||
    !Array.isArray(value.conversions)
  ) {
    return undefined;
  }
  if (
    !isString(value.source.currency) ||
    !isNumber(value.source.amountMinor) ||
    !isString(value.source.amountUnit) ||
    !isString(value.metadata.exchangeRatesFetchedAt) ||
    !isString(value.metadata.fiatBaseCurrency) ||
    !isString(value.metadata.serverStandardCurrency) ||
    !Array.isArray(value.metadata.supportedCurrencies) ||
    !isObjectRecord(value.metadata.currencyUnits)
  ) {
    return undefined;
  }
  const conversions = parseArray(value.conversions, (item) => {
    if (
      !isObjectRecord(item) ||
      !isString(item.currency) ||
      !isNumber(item.amountMinor) ||
      !isString(item.amountUnit)
    ) {
      return undefined;
    }
    return {
      currency: item.currency,
      amountMinor: item.amountMinor,
      amountUnit: item.amountUnit,
    };
  });
  if (conversions === undefined) {
    return undefined;
  }
  const currencyUnits: Record<string, string> = {};
  for (const [key, unit] of Object.entries(value.metadata.currencyUnits)) {
    if (!isString(unit)) {
      return undefined;
    }
    currencyUnits[key] = unit;
  }
  return {
    source: {
      currency: value.source.currency,
      amountMinor: value.source.amountMinor,
      amountUnit: value.source.amountUnit,
    },
    conversions,
    metadata: {
      exchangeRatesFetchedAt: value.metadata.exchangeRatesFetchedAt,
      fiatBaseCurrency: value.metadata.fiatBaseCurrency,
      serverStandardCurrency: value.metadata.serverStandardCurrency,
      supportedCurrencies: value.metadata.supportedCurrencies.filter(isString),
      currencyUnits,
    },
  };
}

function parseResolvedMembership(value: unknown): ResolvedProductMembership | undefined {
  if (
    !isObjectRecord(value) ||
    !isNumber(value.freeTrialExpirationSeconds) ||
    !isNumber(value.premiumMembershipCostMonthly) ||
    !isNumber(value.premiumMembershipCostAnnually)
  ) {
    return undefined;
  }
  return {
    freeTrialExpirationSeconds: value.freeTrialExpirationSeconds,
    premiumMembershipCostMonthly: value.premiumMembershipCostMonthly,
    premiumMembershipCostAnnually: value.premiumMembershipCostAnnually,
  };
}

export function parsePublicProductMembership(
  value: unknown
): PublicProductMembershipPayload | undefined {
  if (!isObjectRecord(value) || !isObjectRecord(value.data)) {
    return undefined;
  }
  const resolved = parseResolvedMembership(value.data);
  if (
    resolved === undefined ||
    value.data.listPriceCurrencyCode !== 'USD' ||
    !isBoolean(value.data.selfServePublicSignupOpen)
  ) {
    return undefined;
  }
  const data: PublicProductMembershipReadModelData = {
    ...resolved,
    listPriceCurrencyCode: 'USD',
    selfServePublicSignupOpen: value.data.selfServePublicSignupOpen,
  };
  return { data };
}

export function parseAuthenticatedBillingMembership(
  value: unknown
): AuthenticatedBillingMembershipPayload | undefined {
  if (!isObjectRecord(value) || !isObjectRecord(value.data)) {
    return undefined;
  }
  const data = value.data;
  if (
    data.listPriceCurrencyCode !== 'USD' ||
    !isObjectRecord(data.membership) ||
    !isObjectRecord(data.renewal)
  ) {
    return undefined;
  }
  const catalog = parseResolvedMembership(data.catalog);
  if (
    catalog === undefined ||
    !isString(data.membership.tier) ||
    !isStringOrNull(data.membership.expiresAtIso) ||
    !(
      data.membership.premiumBillingCadence === null ||
      data.membership.premiumBillingCadence === 'monthly' ||
      data.membership.premiumBillingCadence === 'annual'
    ) ||
    (data.membership.autoRenewMode !== 'off' && data.membership.autoRenewMode !== 'on') ||
    (data.renewal.lastStatus !== 'none' &&
      data.renewal.lastStatus !== 'succeeded' &&
      data.renewal.lastStatus !== 'failed') ||
    !isStringOrNull(data.renewal.lastAttemptAtIso) ||
    !isStringOrNull(data.renewal.nextAttemptAtIso) ||
    !isNumber(data.renewal.retryCount)
  ) {
    return undefined;
  }
  const parsed: AuthenticatedBillingMembershipReadModelData = {
    listPriceCurrencyCode: 'USD',
    membership: {
      tier: data.membership.tier,
      expiresAtIso: data.membership.expiresAtIso,
      premiumBillingCadence: data.membership.premiumBillingCadence,
      autoRenewMode: data.membership.autoRenewMode,
    },
    renewal: {
      lastStatus: data.renewal.lastStatus,
      lastAttemptAtIso: data.renewal.lastAttemptAtIso,
      nextAttemptAtIso: data.renewal.nextAttemptAtIso,
      retryCount: data.renewal.retryCount,
    },
    catalog,
  };
  return { data: parsed };
}

export function parseResolvedProductMembership(
  value: unknown
): ResolvedProductMembershipResponse | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const data = parseResolvedMembership(value.data);
  return data === undefined ? undefined : { data };
}

function parseWebPushSubscription(value: unknown): WebPushSubscriptionDto | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isString(value.endpoint) ||
    !isStringOrNull(value.locale) ||
    !isString(value.createdAt) ||
    !isString(value.updatedAt)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    endpoint: value.endpoint,
    locale: value.locale,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

export function parseWebPushSubscriptions(
  value: unknown
): { subscriptions: WebPushSubscriptionDto[] } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const subscriptions = parseArray(value.subscriptions, parseWebPushSubscription);
  return subscriptions === undefined ? undefined : { subscriptions };
}

export function parseWebPushSubscriptionEnvelope(
  value: unknown
): { subscription: WebPushSubscriptionDto } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const subscription = parseWebPushSubscription(value.subscription);
  return subscription === undefined ? undefined : { subscription };
}

export function parseUsernameAvailable(value: unknown): UsernameAvailableData | undefined {
  if (!isObjectRecord(value) || !isBoolean(value.available)) {
    return undefined;
  }
  return { available: value.available };
}

function parseCustomBucketRole(value: unknown): CustomBucketRoleItem | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isString(value.name) ||
    !isNumber(value.bucketCrud) ||
    !isNumber(value.bucketMessagesCrud) ||
    !isNumber(value.bucketAdminsCrud) ||
    value.isPredefined !== false ||
    !isString(value.createdAt)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    name: value.name,
    bucketCrud: value.bucketCrud,
    bucketMessagesCrud: value.bucketMessagesCrud,
    bucketAdminsCrud: value.bucketAdminsCrud,
    isPredefined: false,
    createdAt: value.createdAt,
  };
}

function parseBucketRole(value: unknown): BucketRoleItem | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  if (value.isPredefined === true) {
    if (
      !isString(value.id) ||
      !isString(value.nameKey) ||
      !isNumber(value.bucketCrud) ||
      !isNumber(value.bucketMessagesCrud) ||
      !isNumber(value.bucketAdminsCrud) ||
      value.createdAt !== null
    ) {
      return undefined;
    }
    return {
      id: value.id,
      nameKey: value.nameKey,
      bucketCrud: value.bucketCrud,
      bucketMessagesCrud: value.bucketMessagesCrud,
      bucketAdminsCrud: value.bucketAdminsCrud,
      isPredefined: true,
      createdAt: null,
    };
  }
  return parseCustomBucketRole(value);
}

export function parseBucketRolesEnvelope(value: unknown): { roles: BucketRoleItem[] } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const roles = parseArray(value.roles, parseBucketRole);
  return roles === undefined ? undefined : { roles };
}

export function parseCustomBucketRoleEnvelope(
  value: unknown
): { role: CustomBucketRoleItem } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const role = parseCustomBucketRole(value.role);
  return role === undefined ? undefined : { role };
}

function parseManagementBucket(value: unknown): ManagementBucket | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isString(value.idText) ||
    !isString(value.ownerId) ||
    !isString(value.name) ||
    !isBoolean(value.isPublic) ||
    !(value.parentBucketId === null || isString(value.parentBucketId)) ||
    !isNumber(value.messageBodyMaxLength) ||
    !isString(value.preferredCurrency) ||
    !isNumber(value.publicBoostDisplayMinimumMinor) ||
    !isString(value.conversionEndpointUrl) ||
    !isString(value.createdAt) ||
    !isString(value.updatedAt)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    idText: value.idText,
    ownerId: value.ownerId,
    ownerDisplayName:
      value.ownerDisplayName === undefined
        ? undefined
        : isStringOrNull(value.ownerDisplayName)
          ? value.ownerDisplayName
          : undefined,
    name: value.name,
    isPublic: value.isPublic,
    parentBucketId: value.parentBucketId,
    messageBodyMaxLength: value.messageBodyMaxLength,
    preferredCurrency: value.preferredCurrency,
    publicBoostDisplayMinimumMinor: value.publicBoostDisplayMinimumMinor,
    conversionEndpointUrl: value.conversionEndpointUrl,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    lastMessageAt:
      value.lastMessageAt === undefined
        ? undefined
        : isStringOrNull(value.lastMessageAt)
          ? value.lastMessageAt
          : undefined,
  };
}

export function parseManagementBucketEnvelope(
  value: unknown
): { bucket: ManagementBucket } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const bucket = parseManagementBucket(value.bucket);
  return bucket === undefined ? undefined : { bucket };
}

export function parseManagementBucketsEnvelope(
  value: unknown
): { buckets: ManagementBucket[] } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const buckets = parseArray(value.buckets, parseManagementBucket);
  return buckets === undefined ? undefined : { buckets };
}

export function parseListBucketsData(value: unknown): ListBucketsData | undefined {
  if (
    !isObjectRecord(value) ||
    !isNumber(value.total) ||
    !isNumber(value.page) ||
    !isNumber(value.limit) ||
    !isNumber(value.totalPages)
  ) {
    return undefined;
  }
  const buckets = parseArray(value.buckets, parseManagementBucket);
  if (buckets === undefined) {
    return undefined;
  }
  return {
    buckets,
    total: value.total,
    page: value.page,
    limit: value.limit,
    totalPages: value.totalPages,
    truncatedTotal: value.truncatedTotal === true ? true : undefined,
  };
}

function parseManagementUser(value: unknown): PublicManagementUser | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isString(value.username) ||
    !isString(value.displayName) ||
    !isBoolean(value.isSuperAdmin) ||
    !isString(value.createdAt) ||
    !isStringOrNull(value.createdBy)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    username: value.username,
    displayName: value.displayName,
    isSuperAdmin: value.isSuperAdmin,
    createdAt: value.createdAt,
    createdBy: value.createdBy,
  };
}

export function parseListAdminsData(value: unknown): ListAdminsData | undefined {
  if (
    !isObjectRecord(value) ||
    !isNumber(value.total) ||
    !isNumber(value.page) ||
    !isNumber(value.limit) ||
    !isNumber(value.totalPages)
  ) {
    return undefined;
  }
  const admins = parseArray(value.admins, parseManagementUser);
  if (admins === undefined) {
    return undefined;
  }
  return {
    admins,
    total: value.total,
    page: value.page,
    limit: value.limit,
    totalPages: value.totalPages,
    truncatedTotal: value.truncatedTotal === true ? true : undefined,
  };
}

export function parseAdminEnvelope(value: unknown): { admin: PublicManagementUser } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const admin = parseManagementUser(value.admin);
  return admin === undefined ? undefined : { admin };
}

function parseMainAppUser(value: unknown): PublicMainAppUser | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isString(value.idText) ||
    !isStringOrNull(value.email) ||
    !isStringOrNull(value.username) ||
    !isStringOrNull(value.displayName) ||
    !(
      value.membershipTier === null ||
      value.membershipTier === 'trial' ||
      value.membershipTier === 'premium'
    ) ||
    !isStringOrNull(value.membershipExpiresAt) ||
    !isBoolean(value.autoRenew)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    idText: value.idText,
    email: value.email,
    username: value.username,
    displayName: value.displayName,
    membershipTier: value.membershipTier,
    membershipExpiresAt: value.membershipExpiresAt,
    autoRenew: value.autoRenew,
  };
}

export function parseListUsersData(value: unknown): ListUsersData | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const users = parseArray(value.users, parseMainAppUser);
  return users === undefined ? undefined : { users };
}

export function parseUserEnvelope(value: unknown): { user: PublicMainAppUser } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const user = parseMainAppUser(value.user);
  return user === undefined ? undefined : { user };
}

export function parseCreateUserResponse(value: unknown): CreateUserResponse | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const user = parseMainAppUser(value.user);
  if (user === undefined) {
    return undefined;
  }
  return {
    user,
    setPasswordLink: isString(value.setPasswordLink) ? value.setPasswordLink : undefined,
  };
}

function parseManagementEvent(value: unknown): PublicManagementEvent | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isString(value.actorId) ||
    !isString(value.actorType) ||
    !isString(value.action) ||
    !isStringOrNull(value.targetType) ||
    !isStringOrNull(value.targetId) ||
    !isString(value.timestamp) ||
    !isStringOrNull(value.details)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    actorId: value.actorId,
    actorType: value.actorType,
    actorDisplayName:
      value.actorDisplayName === undefined
        ? undefined
        : isStringOrNull(value.actorDisplayName)
          ? value.actorDisplayName
          : undefined,
    action: value.action,
    targetType: value.targetType,
    targetId: value.targetId,
    timestamp: value.timestamp,
    details: value.details,
  };
}

export function parseListEventsData(value: unknown): ListEventsData | undefined {
  if (
    !isObjectRecord(value) ||
    !isNumber(value.total) ||
    !isNumber(value.page) ||
    !isNumber(value.limit) ||
    !isNumber(value.totalPages)
  ) {
    return undefined;
  }
  const events = parseArray(value.events, parseManagementEvent);
  if (events === undefined) {
    return undefined;
  }
  return {
    events,
    total: value.total,
    page: value.page,
    limit: value.limit,
    totalPages: value.totalPages,
    truncatedTotal: value.truncatedTotal === true ? true : undefined,
  };
}

function parseTermsVersion(value: unknown): ManagementTermsVersion | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isString(value.versionKey) ||
    !isString(value.title) ||
    !isString(value.contentHash) ||
    !isString(value.contentTextEnUs) ||
    !isString(value.contentTextEs) ||
    !isStringOrNull(value.announcementStartsAt) ||
    !isString(value.enforcementStartsAt) ||
    (value.status !== 'draft' &&
      value.status !== 'upcoming' &&
      value.status !== 'current' &&
      value.status !== 'deprecated') ||
    !isString(value.createdAt) ||
    !isString(value.updatedAt)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    versionKey: value.versionKey,
    title: value.title,
    contentHash: value.contentHash,
    contentTextEnUs: value.contentTextEnUs,
    contentTextEs: value.contentTextEs,
    announcementStartsAt: value.announcementStartsAt,
    enforcementStartsAt: value.enforcementStartsAt,
    status: value.status,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

export function parseListTermsVersions(value: unknown): ListTermsVersionsData | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const termsVersions = parseArray(value.termsVersions, parseTermsVersion);
  return termsVersions === undefined ? undefined : { termsVersions };
}

export function parseTermsVersionEnvelope(
  value: unknown
): { termsVersion: ManagementTermsVersion } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const termsVersion = parseTermsVersion(value.termsVersion);
  return termsVersion === undefined ? undefined : { termsVersion };
}

function parseBucketAdminUser(value: unknown): ManagementBucketAdmin['user'] {
  if (value === null) {
    return null;
  }
  if (!isObjectRecord(value)) {
    return null;
  }
  const email = value.email === undefined ? null : value.email;
  if (
    !isString(value.id) ||
    !isString(value.idText) ||
    !isStringOrNull(email) ||
    !isStringOrNull(value.username) ||
    !isStringOrNull(value.displayName)
  ) {
    return null;
  }
  return {
    id: value.id,
    idText: value.idText,
    email,
    username: value.username,
    displayName: value.displayName,
  };
}

function parseManagementBucketAdmin(value: unknown): ManagementBucketAdmin | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isString(value.bucketId) ||
    !isString(value.userId) ||
    !isNumber(value.bucketCrud) ||
    !isNumber(value.bucketMessagesCrud) ||
    !isNumber(value.bucketAdminsCrud) ||
    !isString(value.createdAt)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    bucketId: value.bucketId,
    userId: value.userId,
    bucketCrud: value.bucketCrud,
    bucketMessagesCrud: value.bucketMessagesCrud,
    bucketAdminsCrud: value.bucketAdminsCrud,
    createdAt: value.createdAt,
    user: parseBucketAdminUser(value.user),
  };
}

export function parseBucketAdminsEnvelope(
  value: unknown
): { admins: ManagementBucketAdmin[] } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const admins = parseArray(value.admins, parseManagementBucketAdmin);
  return admins === undefined ? undefined : { admins };
}

export function parseBucketAdminEnvelope(
  value: unknown
): { admin: ManagementBucketAdmin } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const admin = parseManagementBucketAdmin(value.admin);
  return admin === undefined ? undefined : { admin };
}

function parseInvitation(value: unknown): ManagementBucketAdminInvitation | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isString(value.token) ||
    !isNumber(value.bucketCrud) ||
    !isNumber(value.bucketMessagesCrud) ||
    !isNumber(value.bucketAdminsCrud) ||
    !isString(value.status) ||
    !isString(value.expiresAt)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    token: value.token,
    bucketCrud: value.bucketCrud,
    bucketMessagesCrud: value.bucketMessagesCrud,
    bucketAdminsCrud: value.bucketAdminsCrud,
    status: value.status,
    expiresAt: value.expiresAt,
  };
}

export function parseInvitationsEnvelope(
  value: unknown
): { invitations: ManagementBucketAdminInvitation[] } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const invitations = parseArray(value.invitations, parseInvitation);
  return invitations === undefined ? undefined : { invitations };
}

export function parseInvitationEnvelope(
  value: unknown
): { invitation: ManagementBucketAdminInvitation } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const invitation = parseInvitation(value.invitation);
  return invitation === undefined ? undefined : { invitation };
}

function parseManagementBucketMessage(value: unknown): ManagementBucketMessage | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isString(value.bucketId) ||
    !isStringOrNull(value.senderName) ||
    !isString(value.body) ||
    !isString(value.createdAt)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    bucketId: value.bucketId,
    senderName: value.senderName,
    body: value.body,
    createdAt: value.createdAt,
  };
}

export function parseManagementBucketMessages(
  value: unknown
): ListBucketMessagesResponse | undefined {
  if (
    !isObjectRecord(value) ||
    !isNumber(value.page) ||
    !isNumber(value.limit) ||
    !isNumber(value.total) ||
    !isNumber(value.totalPages)
  ) {
    return undefined;
  }
  const messages = parseArray(value.messages, parseManagementBucketMessage);
  if (messages === undefined) {
    return undefined;
  }
  return {
    messages,
    page: value.page,
    limit: value.limit,
    total: value.total,
    totalPages: value.totalPages,
  };
}

export function parseManagementBucketMessageEnvelope(
  value: unknown
): { message: ManagementBucketMessage } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const message = parseManagementBucketMessage(value.message);
  return message === undefined ? undefined : { message };
}

function parseRegistryApp(value: unknown): ManagementRegistryAppItem | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.appId) ||
    !isString(value.displayName) ||
    (value.status !== 'active' && value.status !== 'suspended' && value.status !== 'revoked') ||
    !isBoolean(value.globallyBlocked) ||
    !(value.globalBlockedId === null || isString(value.globalBlockedId)) ||
    !isStringOrNull(value.globalBlockNote) ||
    !isBoolean(value.blockedEverywhere)
  ) {
    return undefined;
  }
  return {
    appId: value.appId,
    displayName: value.displayName,
    status: value.status,
    globallyBlocked: value.globallyBlocked,
    globalBlockedId: value.globalBlockedId,
    globalBlockNote: value.globalBlockNote,
    blockedEverywhere: value.blockedEverywhere,
    blockedEverywhereReason:
      value.blockedEverywhereReason === 'registry' ||
      value.blockedEverywhereReason === 'global_override'
        ? value.blockedEverywhereReason
        : null,
  };
}

export function parseManagementRegistryApps(
  value: unknown
): { apps: ManagementRegistryAppItem[] } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const apps = parseArray(value.apps, parseRegistryApp);
  return apps === undefined ? undefined : { apps };
}

export function parseGlobalBlockedAppEnvelope(value: unknown):
  | {
      blockedApp: {
        id: string;
        appId: string;
        note: string | null;
        createdAt: string;
      };
    }
  | undefined {
  if (!isObjectRecord(value) || !isObjectRecord(value.blockedApp)) {
    return undefined;
  }
  const blockedApp = value.blockedApp;
  if (
    !isString(blockedApp.id) ||
    !isString(blockedApp.appId) ||
    !isStringOrNull(blockedApp.note) ||
    !isString(blockedApp.createdAt)
  ) {
    return undefined;
  }
  return {
    blockedApp: {
      id: blockedApp.id,
      appId: blockedApp.appId,
      note: blockedApp.note,
      createdAt: blockedApp.createdAt,
    },
  };
}

function parseCustomAdminRole(value: unknown): CustomManagementAdminRoleItem | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.id) ||
    !isString(value.name) ||
    !isNumber(value.adminsCrud) ||
    !isNumber(value.usersCrud) ||
    !isNumber(value.bucketsCrud) ||
    !isNumber(value.bucketMessagesCrud) ||
    !isNumber(value.bucketAdminsCrud) ||
    !isNumber(value.billingPricesCrud) ||
    (value.eventVisibility !== 'own' &&
      value.eventVisibility !== 'all_admins' &&
      value.eventVisibility !== 'all') ||
    value.isPredefined !== false ||
    !isString(value.createdAt)
  ) {
    return undefined;
  }
  return {
    id: value.id,
    name: value.name,
    adminsCrud: value.adminsCrud,
    usersCrud: value.usersCrud,
    bucketsCrud: value.bucketsCrud,
    bucketMessagesCrud: value.bucketMessagesCrud,
    bucketAdminsCrud: value.bucketAdminsCrud,
    billingPricesCrud: value.billingPricesCrud,
    eventVisibility: value.eventVisibility,
    isPredefined: false,
    createdAt: value.createdAt,
  };
}

function parseAdminRole(value: unknown): ManagementAdminRoleItem | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  if (value.isPredefined === true) {
    if (
      !isString(value.id) ||
      !isString(value.nameKey) ||
      !isNumber(value.adminsCrud) ||
      !isNumber(value.usersCrud) ||
      !isNumber(value.bucketsCrud) ||
      !isNumber(value.bucketMessagesCrud) ||
      !isNumber(value.bucketAdminsCrud) ||
      !isNumber(value.billingPricesCrud) ||
      (value.eventVisibility !== 'own' &&
        value.eventVisibility !== 'all_admins' &&
        value.eventVisibility !== 'all') ||
      value.createdAt !== null
    ) {
      return undefined;
    }
    return {
      id: value.id,
      nameKey: value.nameKey,
      adminsCrud: value.adminsCrud,
      usersCrud: value.usersCrud,
      bucketsCrud: value.bucketsCrud,
      bucketMessagesCrud: value.bucketMessagesCrud,
      bucketAdminsCrud: value.bucketAdminsCrud,
      billingPricesCrud: value.billingPricesCrud,
      eventVisibility: value.eventVisibility,
      isPredefined: true,
      createdAt: null,
    };
  }
  return parseCustomAdminRole(value);
}

export function parseAdminRolesEnvelope(
  value: unknown
): { roles: ManagementAdminRoleItem[] } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const roles = parseArray(value.roles, parseAdminRole);
  return roles === undefined ? undefined : { roles };
}

export function parseCustomAdminRoleEnvelope(
  value: unknown
): { role: CustomManagementAdminRoleItem } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const role = parseCustomAdminRole(value.role);
  return role === undefined ? undefined : { role };
}

function parsePriceWindow(value: unknown): BillingPriceWindowDto | undefined {
  if (
    !isObjectRecord(value) ||
    !isNumber(value.id) ||
    !isNumber(value.billingProductId) ||
    !isString(value.productCode) ||
    !isString(value.currencyCode) ||
    (value.billingCadence !== 'monthly' && value.billingCadence !== 'annual') ||
    !isNumber(value.amountCents) ||
    !isString(value.effectiveFrom) ||
    !isStringOrNull(value.effectiveTo) ||
    !isString(value.source) ||
    (value.status !== 'active' && value.status !== 'scheduled' && value.status !== 'historical')
  ) {
    return undefined;
  }
  return {
    id: value.id,
    billingProductId: value.billingProductId,
    productCode: value.productCode,
    currencyCode: value.currencyCode,
    billingCadence: value.billingCadence,
    amountCents: value.amountCents,
    effectiveFrom: value.effectiveFrom,
    effectiveTo: value.effectiveTo,
    source: value.source,
    status: value.status,
  };
}

export function parseBillingPriceWindows(value: unknown): BillingPriceWindowsPayload | undefined {
  if (
    !isObjectRecord(value) ||
    !isObjectRecord(value.data) ||
    !isString(value.data.defaultCurrency)
  ) {
    return undefined;
  }
  const windows = parseArray(value.data.windows, parsePriceWindow);
  if (windows === undefined) {
    return undefined;
  }
  return { data: { windows, defaultCurrency: value.data.defaultCurrency } };
}

function parsePriceAudit(value: unknown): BillingPriceAuditEntryDto | undefined {
  if (!isObjectRecord(value) || !isNumber(value.id) || !isString(value.createdAt)) {
    return undefined;
  }
  return {
    id: value.id,
    billingPriceId: isNumber(value.billingPriceId) ? value.billingPriceId : null,
    changedByManagementUserId: isStringOrNull(value.changedByManagementUserId)
      ? value.changedByManagementUserId
      : null,
    changeReason: isStringOrNull(value.changeReason) ? value.changeReason : null,
    previousAmountCents: isNumber(value.previousAmountCents) ? value.previousAmountCents : null,
    newAmountCents: isNumber(value.newAmountCents) ? value.newAmountCents : null,
    previousEffectiveFrom: isStringOrNull(value.previousEffectiveFrom)
      ? value.previousEffectiveFrom
      : null,
    previousEffectiveTo: isStringOrNull(value.previousEffectiveTo)
      ? value.previousEffectiveTo
      : null,
    newEffectiveFrom: isStringOrNull(value.newEffectiveFrom) ? value.newEffectiveFrom : null,
    newEffectiveTo: isStringOrNull(value.newEffectiveTo) ? value.newEffectiveTo : null,
    createdAt: value.createdAt,
    currencyCode: isStringOrNull(value.currencyCode) ? value.currencyCode : null,
    billingCadence:
      value.billingCadence === 'monthly' || value.billingCadence === 'annual'
        ? value.billingCadence
        : null,
    productCode: isStringOrNull(value.productCode) ? value.productCode : null,
  };
}

export function parseBillingPriceAudit(value: unknown): BillingPriceAuditPayload | undefined {
  if (!isObjectRecord(value) || !isObjectRecord(value.data)) {
    return undefined;
  }
  const entries = parseArray(value.data.entries, parsePriceAudit);
  return entries === undefined ? undefined : { data: { entries } };
}

export function parseNewPriceId(value: unknown): { data: { newPriceId: number } } | undefined {
  if (!isObjectRecord(value) || !isObjectRecord(value.data) || !isNumber(value.data.newPriceId)) {
    return undefined;
  }
  return { data: { newPriceId: value.data.newPriceId } };
}

export type PublicAdminInvitation = {
  token: string;
  bucketId: string;
  bucketIdText?: string;
  bucketName?: string;
  bucketCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud: number;
  status: string;
};

export type AcceptAdminInvitationData = {
  message?: string;
  alreadyOwner?: boolean;
  alreadyAdmin?: boolean;
  accepted?: boolean;
  bucketIdText?: string;
};

export function parseManagementBucketBlockedAppEnvelope(value: unknown):
  | {
      blockedApp: {
        id: string;
        rootBucketId: string;
        appId: string;
        appNameSnapshot: string | null;
        createdAt: string;
      };
    }
  | undefined {
  if (!isObjectRecord(value) || !isObjectRecord(value.blockedApp)) {
    return undefined;
  }
  const blockedApp = value.blockedApp;
  if (
    !isString(blockedApp.id) ||
    !isString(blockedApp.rootBucketId) ||
    !isString(blockedApp.appId) ||
    !isStringOrNull(blockedApp.appNameSnapshot) ||
    !isString(blockedApp.createdAt)
  ) {
    return undefined;
  }
  return {
    blockedApp: {
      id: blockedApp.id,
      rootBucketId: blockedApp.rootBucketId,
      appId: blockedApp.appId,
      appNameSnapshot: blockedApp.appNameSnapshot,
      createdAt: blockedApp.createdAt,
    },
  };
}

function parsePublicAdminInvitation(value: unknown): PublicAdminInvitation | undefined {
  if (
    !isObjectRecord(value) ||
    !isString(value.token) ||
    !isString(value.bucketId) ||
    !isNumber(value.bucketCrud) ||
    !isNumber(value.bucketMessagesCrud) ||
    !isNumber(value.bucketAdminsCrud) ||
    !isString(value.status)
  ) {
    return undefined;
  }
  const invitation: PublicAdminInvitation = {
    token: value.token,
    bucketId: value.bucketId,
    bucketCrud: value.bucketCrud,
    bucketMessagesCrud: value.bucketMessagesCrud,
    bucketAdminsCrud: value.bucketAdminsCrud,
    status: value.status,
  };
  if (typeof value.bucketIdText === 'string') {
    invitation.bucketIdText = value.bucketIdText;
  }
  if (typeof value.bucketName === 'string') {
    invitation.bucketName = value.bucketName;
  }
  return invitation;
}

export function parsePublicAdminInvitationEnvelope(
  value: unknown
): { invitation: PublicAdminInvitation } | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const invitation = parsePublicAdminInvitation(value.invitation);
  return invitation === undefined ? undefined : { invitation };
}

export function parseAcceptAdminInvitation(value: unknown): AcceptAdminInvitationData | undefined {
  if (!isObjectRecord(value)) {
    return undefined;
  }
  const data: AcceptAdminInvitationData = {};
  if (typeof value.message === 'string') {
    data.message = value.message;
  }
  if (value.alreadyOwner === true) {
    data.alreadyOwner = true;
  }
  if (value.alreadyAdmin === true) {
    data.alreadyAdmin = true;
  }
  if (value.accepted === true) {
    data.accepted = true;
  }
  if (typeof value.bucketIdText === 'string') {
    data.bucketIdText = value.bucketIdText;
  }
  return data;
}
