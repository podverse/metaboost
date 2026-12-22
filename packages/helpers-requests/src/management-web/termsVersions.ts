import { parseListTermsVersions, parseTermsVersionEnvelope } from '../parseJson.js';
import type { ApiResponse } from '../request.js';
import { managementAuthOptions, mapOkData, request } from '../request.js';
import type {
  CreateTermsVersionBody,
  ListTermsVersionsData,
  ManagementTermsVersion,
  UpdateTermsVersionBody,
} from '../types/management-terms-types.js';

export async function reqListTermsVersions(
  baseUrl: string,
  token?: string | null,
  cookieHeader?: string
): Promise<ApiResponse<ListTermsVersionsData>> {
  return mapOkData(
    await request(baseUrl, '/terms-versions', managementAuthOptions(token, cookieHeader)),
    parseListTermsVersions
  );
}

export async function reqGetTermsVersion(
  baseUrl: string,
  id: string,
  token?: string | null,
  cookieHeader?: string
): Promise<ApiResponse<{ termsVersion: ManagementTermsVersion }>> {
  return mapOkData(
    await request(
      baseUrl,
      `/terms-versions/${encodeURIComponent(id)}`,
      managementAuthOptions(token, cookieHeader)
    ),
    parseTermsVersionEnvelope
  );
}

export async function reqCreateTermsVersion(
  baseUrl: string,
  body: CreateTermsVersionBody,
  token?: string | null
): Promise<ApiResponse<{ termsVersion: ManagementTermsVersion }>> {
  return mapOkData(
    await request(baseUrl, '/terms-versions', {
      method: 'POST',
      token: token ?? undefined,
      body: JSON.stringify(body),
    }),
    parseTermsVersionEnvelope
  );
}

export async function reqUpdateTermsVersion(
  baseUrl: string,
  id: string,
  body: UpdateTermsVersionBody,
  token?: string | null
): Promise<ApiResponse<{ termsVersion: ManagementTermsVersion }>> {
  return mapOkData(
    await request(baseUrl, `/terms-versions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      token: token ?? undefined,
      body: JSON.stringify(body),
    }),
    parseTermsVersionEnvelope
  );
}

export async function reqPromoteTermsVersionToCurrent(
  baseUrl: string,
  id: string,
  token?: string | null
): Promise<ApiResponse<{ termsVersion: ManagementTermsVersion }>> {
  return mapOkData(
    await request(baseUrl, `/terms-versions/${encodeURIComponent(id)}/promote-to-current`, {
      method: 'POST',
      token: token ?? undefined,
    }),
    parseTermsVersionEnvelope
  );
}
