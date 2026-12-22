import type { ResolvedProductMembership } from '@metaboost/helpers';

import { parseResolvedProductMembership } from '../parseJson.js';
import type { ApiResponse } from '../request.js';
import { managementAuthOptions, mapOkData, request } from '../request.js';

export type ResolvedProductMembershipResponse = {
  data: ResolvedProductMembership;
};

/** Requires `billingPrices` read permission (super admin bypasses); uses cookie auth when token omitted. */
export async function getResolvedProductMembership(
  baseUrl: string,
  token?: string | null
): Promise<ApiResponse<ResolvedProductMembershipResponse>> {
  return mapOkData(
    await request(baseUrl, '/product/membership', {
      ...managementAuthOptions(token),
    }),
    parseResolvedProductMembership
  );
}
