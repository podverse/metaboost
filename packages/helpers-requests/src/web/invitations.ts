import {
  type AcceptAdminInvitationData,
  parseAcceptAdminInvitation,
  parsePublicAdminInvitationEnvelope,
  parseVoid,
  type PublicAdminInvitation,
} from '../parseJson.js';
import type { ApiResponse } from '../request.js';
import { mapOkData, request } from '../request.js';

export type { AcceptAdminInvitationData, PublicAdminInvitation };

/** GET /admin-invitations/:token */
export async function reqFetchAdminInvitation(
  baseUrl: string,
  token: string
): Promise<ApiResponse<{ invitation: PublicAdminInvitation }>> {
  return mapOkData(
    await request(baseUrl, `/admin-invitations/${encodeURIComponent(token)}`),
    parsePublicAdminInvitationEnvelope
  );
}

/** POST /admin-invitations/:token/accept */
export async function reqPostAcceptAdminInvitation(
  baseUrl: string,
  token: string
): Promise<ApiResponse<AcceptAdminInvitationData>> {
  return mapOkData(
    await request(baseUrl, `/admin-invitations/${encodeURIComponent(token)}/accept`, {
      method: 'POST',
    }),
    parseAcceptAdminInvitation
  );
}

/** POST /admin-invitations/:token/reject */
export async function reqPostRejectAdminInvitation(
  baseUrl: string,
  token: string
): Promise<ApiResponse<void>> {
  return mapOkData(
    await request(baseUrl, `/admin-invitations/${encodeURIComponent(token)}/reject`, {
      method: 'POST',
    }),
    parseVoid
  );
}
