import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';

import type { ManagementUser } from '@metaboost/management-orm';
import {
  ManagementUser as ManagementUserEntity,
  ManagementUserBio,
  ManagementUserCredentials,
} from '@metaboost/management-orm';

import { signManagementAccessToken, signManagementToken, verifyManagementToken } from './jwt.js';

function managementJwtTestUser(): ManagementUser {
  const id = '00000000-0000-4000-8000-000000000123';
  const user = new ManagementUserEntity();
  user.id = id;
  user.isSuperAdmin = false;
  user.createdAt = new Date(0);
  user.createdBy = null;

  const credentials = new ManagementUserCredentials();
  credentials.managementUserId = id;
  credentials.username = 'management_jwt_user';
  credentials.passwordHash = 'p'.repeat(60);
  credentials.authGeneration = 0;
  credentials.managementUser = user;
  user.credentials = credentials;

  const bio = new ManagementUserBio();
  bio.managementUserId = id;
  bio.displayName = 'management_jwt_user';
  bio.managementUser = user;
  user.bio = bio;

  return user;
}

describe('Management JWT core sign/verify', () => {
  const secret = 'management-jwt-test-secret';

  it('signs and verifies management token with core claims', () => {
    const user = managementJwtTestUser();
    const token = signManagementToken(user, secret, 900);
    const payload = verifyManagementToken(token, secret);
    expect(payload?.sub).toBe(user.id);
    expect(payload?.id_text).toBe(user.credentials.username);
    expect(payload?.ver).toBe(0);
  });

  it('treats a token without ver as generation 0', () => {
    const user = managementJwtTestUser();
    const token = jwt.sign({ sub: user.id, id_text: user.credentials.username }, secret, {
      expiresIn: 60,
    });
    expect(verifyManagementToken(token, secret)?.ver).toBe(0);
  });

  it('includes the stored auth generation as ver', () => {
    const user = managementJwtTestUser();
    user.credentials.authGeneration = 4;
    const payload = verifyManagementToken(signManagementToken(user, secret, 900), secret);
    expect(payload?.ver).toBe(4);
  });

  it('signs and verifies short-lived access token', () => {
    const user = managementJwtTestUser();
    const token = signManagementAccessToken(user, secret, 900);
    const payload = verifyManagementToken(token, secret);
    expect(payload?.sub).toBe(user.id);
    expect(payload?.id_text).toBe(user.credentials.username);
  });

  it('returns null for malformed token input', () => {
    expect(verifyManagementToken('bad.token.value', secret)).toBeNull();
  });

  it('returns null when id_text (username) length is outside 1..USERNAME_MAX_LENGTH', () => {
    const user = managementJwtTestUser();
    const id = user.id;
    const longUser = 'u'.repeat(51);
    const badLong = jwt.sign({ sub: id, id_text: longUser }, secret, { expiresIn: 60 });
    expect(verifyManagementToken(badLong, secret)).toBeNull();
    const badEmpty = jwt.sign({ sub: id, id_text: '' }, secret, { expiresIn: 60 });
    expect(verifyManagementToken(badEmpty, secret)).toBeNull();
  });

  it('returns null when token signature does not match provided secret', () => {
    const user = managementJwtTestUser();
    const token = signManagementAccessToken(user, secret, 900);
    expect(verifyManagementToken(token, 'wrong-secret')).toBeNull();
  });
});
