import { parseAuthenticatedBillingMembership, parsePublicProductMembership } from '../parseJson.js';
import type { ApiResponse } from '../request.js';
import { mapOkData, request } from '../request.js';
import type {
  AuthenticatedBillingMembershipReadModelData,
  PublicProductMembershipReadModelData,
} from '../types/billing-read-model-types.js';

export type PublicProductMembershipPayload = {
  data: PublicProductMembershipReadModelData;
};

export type AuthenticatedBillingMembershipPayload = {
  data: AuthenticatedBillingMembershipReadModelData;
};

/** GET /product/membership — public resolved pricing/trial and signup visibility (no auth). */
export async function getPublicProductMembership(
  baseUrl: string
): Promise<ApiResponse<PublicProductMembershipPayload>> {
  return mapOkData(await request(baseUrl, '/product/membership'), parsePublicProductMembership);
}

/** GET /auth/billing/membership-summary — session cookie or Bearer token. */
export async function getBillingMembershipSummary(
  baseUrl: string,
  token?: string | null
): Promise<ApiResponse<AuthenticatedBillingMembershipPayload>> {
  return mapOkData(
    await request(baseUrl, '/auth/billing/membership-summary', { token: token ?? undefined }),
    parseAuthenticatedBillingMembership
  );
}
