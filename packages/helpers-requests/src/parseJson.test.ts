import { describe, expect, it } from 'vitest';

import { parseBucketAdminEnvelope, parseBucketAdminsEnvelope } from './parseJson.js';

function bucketAdminPayload(user: Record<string, unknown>) {
  return {
    id: 'bucket-admin-1',
    bucketId: 'bucket-1',
    userId: 'user-1',
    bucketCrud: 15,
    bucketMessagesCrud: 2,
    bucketAdminsCrud: 2,
    createdAt: '2026-01-01T00:00:00.000Z',
    user,
  };
}

describe('parseBucketAdminEnvelope', () => {
  it('accepts PublicUserSummary users without an email field', () => {
    const parsed = parseBucketAdminEnvelope({
      admin: bucketAdminPayload({
        id: 'user-1',
        idText: 'e2eusr000002',
        username: 'e2e-bucket-admin',
        displayName: 'E2E Bucket Admin',
      }),
    });

    expect(parsed).toEqual({
      admin: {
        id: 'bucket-admin-1',
        bucketId: 'bucket-1',
        userId: 'user-1',
        bucketCrud: 15,
        bucketMessagesCrud: 2,
        bucketAdminsCrud: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        user: {
          id: 'user-1',
          idText: 'e2eusr000002',
          email: null,
          username: 'e2e-bucket-admin',
          displayName: 'E2E Bucket Admin',
        },
      },
    });
  });

  it('preserves explicit email when present', () => {
    const parsed = parseBucketAdminsEnvelope({
      admins: [
        bucketAdminPayload({
          id: 'user-1',
          idText: 'e2eusr000002',
          email: 'e2e-bucket-admin@example.com',
          username: 'e2e-bucket-admin',
          displayName: 'E2E Bucket Admin',
        }),
      ],
    });

    expect(parsed?.admins[0]?.user?.email).toBe('e2e-bucket-admin@example.com');
  });

  it('rejects malformed users without idText', () => {
    const parsed = parseBucketAdminEnvelope({
      admin: bucketAdminPayload({
        id: 'user-1',
        username: 'e2e-bucket-admin',
        displayName: 'E2E Bucket Admin',
      }),
    });

    expect(parsed?.admin.user).toBeNull();
  });
});
