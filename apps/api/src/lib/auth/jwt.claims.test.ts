import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';

import { TEST_JWT_SECRET_API } from '@metaboost/helpers';
import type { UserWithRelations } from '@metaboost/orm';
import { User, UserBio, UserCredentials, UserMembership } from '@metaboost/orm';

import { signAccessToken, signToken, verifyToken } from './jwt.js';

function jwtTestUser(): UserWithRelations {
  const id = '00000000-0000-4000-8000-000000000099';
  const user = new User();
  user.id = id;
  user.idText = 'jwttestu1x0';
  user.emailVerifiedAt = null;
  user.createdAt = new Date(0);
  user.updatedAt = new Date(0);

  const credentials = new UserCredentials();
  credentials.userId = id;
  credentials.email = 'jwt-policy-test@invalid';
  credentials.username = 'jwt_policy_test';
  credentials.passwordHash = 'p'.repeat(60);
  credentials.authGeneration = 0;
  credentials.user = user;
  user.credentials = credentials;

  const bio = new UserBio();
  bio.userId = id;
  bio.displayName = null;
  bio.preferredCurrency = null;
  bio.user = user;
  user.bio = bio;

  const membership = new UserMembership();
  membership.userId = id;
  membership.membershipTier = 'trial';
  membership.membershipExpiresAt = null;
  membership.autoRenew = false;
  membership.billingCadence = null;
  membership.autoRenewMode = 'off';
  membership.nextRenewalAttemptAt = null;
  membership.lastRenewalAttemptAt = null;
  membership.lastRenewalStatus = 'none';
  membership.lastExtensionIdempotencyKey = null;
  membership.lastRenewalIdempotencyKey = null;
  membership.renewalRetryCount = 0;
  membership.renewalRetryBackoffUntil = null;
  membership.createdAt = new Date(0);
  membership.updatedAt = new Date(0);
  membership.user = user;
  user.membership = membership;

  return user;
}

describe('API JWT core sign/verify', () => {
  it('signs and verifies access token with core claims', () => {
    const user = jwtTestUser();
    const secret = TEST_JWT_SECRET_API;
    const token = signAccessToken(user, secret, 900);
    expect(token.length).toBeGreaterThan(10);
    const payload = verifyToken(token, secret);
    expect(payload?.sub).toBe(user.id);
    expect(payload?.id_text).toBe(user.idText);
    expect(payload?.ver).toBe(0);
  });

  it('treats a token without ver as generation 0', () => {
    const user = jwtTestUser();
    const token = jwt.sign({ sub: user.id, id_text: user.idText }, TEST_JWT_SECRET_API, {
      expiresIn: 60,
    });
    expect(verifyToken(token, TEST_JWT_SECRET_API)?.ver).toBe(0);
  });

  it('includes the stored auth generation as ver', () => {
    const user = jwtTestUser();
    user.credentials.authGeneration = 4;
    const payload = verifyToken(
      signAccessToken(user, TEST_JWT_SECRET_API, 900),
      TEST_JWT_SECRET_API
    );
    expect(payload?.ver).toBe(4);
  });

  it('signs and verifies generic token payloads', () => {
    const user = jwtTestUser();
    const secret = TEST_JWT_SECRET_API;
    const token = signToken(user, secret, 900);
    const payload = verifyToken(token, secret);
    expect(payload?.sub).toBe(user.id);
    expect(payload?.id_text).toBe(user.idText);
  });

  it('returns null for malformed tokens', () => {
    const secret = TEST_JWT_SECRET_API;
    expect(verifyToken('not-a-token', secret)).toBeNull();
  });

  it('returns null when id_text length is outside nano_id_v2 bounds (9–15)', () => {
    const user = jwtTestUser();
    const secret = TEST_JWT_SECRET_API;
    const tooShort = jwt.sign(
      { sub: user.id, id_text: '12345678', email: null, username: null },
      secret,
      { expiresIn: 60 }
    );
    const tooLong = jwt.sign(
      { sub: user.id, id_text: '1234567890123456', email: null, username: null },
      secret,
      { expiresIn: 60 }
    );
    expect(verifyToken(tooShort, secret)).toBeNull();
    expect(verifyToken(tooLong, secret)).toBeNull();
  });

  it('returns null when token signature does not match provided secret', () => {
    const user = jwtTestUser();
    const token = signAccessToken(user, TEST_JWT_SECRET_API, 900);
    expect(verifyToken(token, 'wrong-secret')).toBeNull();
  });
});
