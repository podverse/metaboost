import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CRUD_BITS } from '@metaboost/helpers';
import type { ApiResponse } from '@metaboost/helpers-requests';
import { webBucketAdmins } from '@metaboost/helpers-requests';

import {
  canCreateBucketRoles,
  canCreateChildBuckets,
  canDeleteBucket,
  canDeleteBucketMessages,
  canEditBucketMessages,
  canEditBucketRoles,
  canViewBucketSettings,
} from './bucket-authz';
import type { ServerUser } from './server-auth';
import { getCookieHeader, getServerApiBaseUrl } from './server-request';

vi.mock('@metaboost/helpers-requests', () => ({
  webBucketAdmins: {
    reqFetchBucketAdmin: vi.fn(),
  },
}));

vi.mock('./server-request', () => ({
  getCookieHeader: vi.fn(),
  getServerApiBaseUrl: vi.fn(),
}));

function makeServerUser(input: { id: string; idText?: string }): ServerUser {
  return {
    id: input.id,
    idText: input.idText ?? input.id,
    email: 'user@example.invalid',
    username: 'user_name',
    displayName: 'User',
    preferredCurrency: 'USD',
    termsAcceptedAt: null,
    acceptedTermsEnforcementStartsAt: null,
    termsEnforcementStartsAt: '2026-01-01T00:00:00.000Z',
    hasAcceptedLatestTerms: true,
    currentTermsVersionKey: 'v1',
    termsPolicyPhase: 'enforced',
    acceptedCurrentTerms: true,
    acceptedUpcomingTerms: false,
    needsUpcomingTermsAcceptance: false,
    upcomingTermsAcceptanceBy: null,
    mustAcceptTermsNow: false,
    termsBlockerMessage: null,
    currentTerms: {
      id: 'terms-v1',
      versionKey: 'v1',
      title: 'Terms',
      contentText: 'Terms body',
      announcementStartsAt: null,
      enforcementStartsAt: '2026-01-01T00:00:00.000Z',
      status: 'current',
    },
    upcomingTerms: null,
    acceptedTerms: null,
  };
}

const emptyHeaders = new Headers();

const mockApiNotFound: ApiResponse<{ admin: never }> = {
  ok: false,
  status: 404,
  error: { status: 404, message: 'Not found' },
  headers: emptyHeaders,
};

describe('bucket authz frontend helpers', () => {
  const fetchAdminMock = vi.mocked(webBucketAdmins.reqFetchBucketAdmin);
  const getCookieHeaderMock = vi.mocked(getCookieHeader);
  const getServerApiBaseUrlMock = vi.mocked(getServerApiBaseUrl);

  beforeEach(() => {
    fetchAdminMock.mockReset();
    getCookieHeaderMock.mockReset();
    getServerApiBaseUrlMock.mockReset();
    getCookieHeaderMock.mockResolvedValue('api_session=test');
    getServerApiBaseUrlMock.mockReturnValue('http://api.local');
  });

  it('owner gets full access without admin fetch calls', async () => {
    const owner = makeServerUser({ id: 'owner-user' });
    await expect(canDeleteBucket('bucket-1', 'owner-user', owner)).resolves.toBe(true);
    await expect(canViewBucketSettings('bucket-1', 'owner-user', owner)).resolves.toBe(true);
    await expect(canCreateChildBuckets('bucket-1', 'owner-user', owner)).resolves.toBe(true);
    await expect(canEditBucketRoles('bucket-1', 'owner-user', owner)).resolves.toBe(true);
    expect(fetchAdminMock).not.toHaveBeenCalled();
  });

  it('returns false for non-owner when no bucket-admin record is found', async () => {
    const viewer = makeServerUser({ id: 'viewer-user', idText: 'viewer-short' });
    fetchAdminMock.mockResolvedValue(mockApiNotFound);

    await expect(canDeleteBucket('bucket-1', 'owner-user', viewer)).resolves.toBe(false);
    await expect(canCreateBucketRoles('bucket-1', 'owner-user', viewer)).resolves.toBe(false);
    await expect(canEditBucketMessages('bucket-1', 'owner-user', viewer)).resolves.toBe(false);
    await expect(canDeleteBucketMessages('bucket-1', 'owner-user', viewer)).resolves.toBe(false);
    await expect(canEditBucketRoles('bucket-1', 'owner-user', viewer)).resolves.toBe(false);
  });

  it('falls back from idText lookup to id lookup and honors CRUD bits', async () => {
    const viewer = makeServerUser({ id: 'viewer-user', idText: 'viewer-short' });

    fetchAdminMock.mockImplementation((_base, _bucketId, userId) => {
      if (userId === 'viewer-short') {
        return Promise.resolve(mockApiNotFound);
      }
      if (userId === 'viewer-user') {
        return Promise.resolve({
          ok: true,
          status: 200,
          headers: emptyHeaders,
          data: {
            admin: {
              id: 'admin-1',
              bucketId: 'bucket-1',
              userId: 'viewer-user',
              bucketCrud: CRUD_BITS.create | CRUD_BITS.update,
              bucketMessagesCrud: CRUD_BITS.read | CRUD_BITS.delete,
              bucketAdminsCrud: CRUD_BITS.read,
              createdAt: '2026-01-01T00:00:00.000Z',
              user: null,
            },
          },
        });
      }
      return Promise.resolve(mockApiNotFound);
    });

    await expect(canCreateChildBuckets('bucket-1', 'owner-user', viewer)).resolves.toBe(true);
    await expect(canViewBucketSettings('bucket-1', 'owner-user', viewer)).resolves.toBe(true);
    await expect(canDeleteBucket('bucket-1', 'owner-user', viewer)).resolves.toBe(false);
    await expect(canDeleteBucketMessages('bucket-1', 'owner-user', viewer)).resolves.toBe(true);
    await expect(canEditBucketMessages('bucket-1', 'owner-user', viewer)).resolves.toBe(false);
    await expect(canEditBucketRoles('bucket-1', 'owner-user', viewer)).resolves.toBe(false);

    expect(fetchAdminMock.mock.calls[0]?.[2]).toBe('viewer-short');
    expect(fetchAdminMock.mock.calls[1]?.[2]).toBe('viewer-user');
  });
});
