import { describe, expect, it, vi } from 'vitest';

import type { UserWithRelations } from '@metaboost/orm';
import { User, UserBio, UserCredentials, UserMembership } from '@metaboost/orm';

import { requireUser } from '../middleware/auth.js';

function makeUserWithRelations(id: string): UserWithRelations {
  const user = new User();
  user.id = id;
  user.idText = 'requireusr1';
  user.emailVerifiedAt = null;
  user.createdAt = new Date(0);
  user.updatedAt = new Date(0);

  const credentials = new UserCredentials();
  credentials.userId = id;
  credentials.email = 'require-user@invalid';
  credentials.username = 'require_user';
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

describe('requireUser', () => {
  it('returns null, sets 401 JSON when req.user is undefined', () => {
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    const res = { status };
    const req = { user: undefined };

    const user = requireUser(req, res);

    expect(user).toBeNull();
    expect(status).toHaveBeenCalledWith(401);
    expect(json).toHaveBeenCalledWith({ message: 'Authentication required' });
  });

  it('returns req.user when present', () => {
    const presentUser = makeUserWithRelations('user-1');
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    const res = { status };
    const req = { user: presentUser };

    const user = requireUser(req, res);

    expect(user).toBe(presentUser);
    expect(status).not.toHaveBeenCalled();
    expect(json).not.toHaveBeenCalled();
  });
});
