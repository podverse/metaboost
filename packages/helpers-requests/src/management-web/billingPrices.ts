import {
  parseBillingPriceAudit,
  parseBillingPriceWindows,
  parseNewPriceId,
  parseUnknown,
} from '../parseJson.js';
import type { ApiResponse } from '../request.js';
import { managementAuthOptions, mapOkData, request } from '../request.js';

export type BillingPriceWindowStatus = 'active' | 'scheduled' | 'historical';

export type BillingPriceWindowDto = {
  id: number;
  billingProductId: number;
  productCode: string;
  currencyCode: string;
  billingCadence: 'monthly' | 'annual';
  amountCents: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  source: string;
  status: BillingPriceWindowStatus;
};

export type BillingPriceAuditEntryDto = {
  id: number;
  billingPriceId: number | null;
  changedByManagementUserId: string | null;
  changeReason: string | null;
  previousAmountCents: number | null;
  newAmountCents: number | null;
  previousEffectiveFrom: string | null;
  previousEffectiveTo: string | null;
  newEffectiveFrom: string | null;
  newEffectiveTo: string | null;
  createdAt: string;
  currencyCode: string | null;
  billingCadence: 'monthly' | 'annual' | null;
  productCode: string | null;
};

export type BillingPriceWindowsPayload = {
  data: {
    windows: BillingPriceWindowDto[];
    defaultCurrency: string;
  };
};

export type BillingPriceAuditPayload = {
  data: {
    entries: BillingPriceAuditEntryDto[];
  };
};

export async function listBillingPriceWindows(
  baseUrl: string,
  token?: string | null
): Promise<ApiResponse<BillingPriceWindowsPayload>> {
  return mapOkData(
    await request(baseUrl, '/billing-prices/windows', {
      ...managementAuthOptions(token),
    }),
    parseBillingPriceWindows
  );
}

export async function listBillingPriceAudit(
  baseUrl: string,
  options?: { token?: string | null; limit?: number }
): Promise<ApiResponse<BillingPriceAuditPayload>> {
  const limit = options?.limit;
  const path =
    limit !== undefined && limit > 0
      ? `/billing-prices/audit?limit=${encodeURIComponent(String(limit))}`
      : '/billing-prices/audit';
  return mapOkData(
    await request(baseUrl, path, {
      ...managementAuthOptions(options?.token),
    }),
    parseBillingPriceAudit
  );
}

export async function scheduleBillingPriceChange(
  baseUrl: string,
  body: {
    currencyCode: string;
    billingCadence: 'monthly' | 'annual';
    amountCents: number;
    effectiveFrom: string;
    changeReason?: string | null;
  },
  token?: string | null
): Promise<ApiResponse<{ data: { newPriceId: number } }>> {
  return mapOkData(
    await request(baseUrl, '/billing-prices', {
      method: 'POST',
      body: JSON.stringify(body),
      ...managementAuthOptions(token),
    }),
    parseNewPriceId
  );
}

export async function deprecateBillingPrice(
  baseUrl: string,
  priceId: number,
  body: { changeReason?: string | null },
  token?: string | null
): Promise<ApiResponse<unknown>> {
  return mapOkData(
    await request(baseUrl, `/billing-prices/${priceId}/deprecate`, {
      method: 'POST',
      body: JSON.stringify(body),
      ...managementAuthOptions(token),
    }),
    parseUnknown
  );
}
