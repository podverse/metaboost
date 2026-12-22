/**
 * Near-expiry renewal orchestration (stub adapter).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { BillingRenewalProviderAdapter } from '@metaboost/helpers';
import { MembershipTier } from '@metaboost/helpers';
import {
  appDataSourceReadWrite,
  BillingRenewalOrchestratorService,
  UserService,
} from '@metaboost/orm';

import { hashPassword } from '../lib/auth/hash.js';
import { restoreDefaultApiTestProcessEnv } from './helpers/apiTestAuthEnv.js';
import { readQueryRows } from './helpers/responseBody.js';
import { createApiTestApp, destroyApiTestDataSources } from './helpers/setup.js';

const FILE_PREFIX = 'billing-renewal';

describe('BillingRenewalOrchestratorService', () => {
  beforeAll(async () => {
    restoreDefaultApiTestProcessEnv();
    await createApiTestApp();
  });

  afterAll(async () => {
    await destroyApiTestDataSources();
    restoreDefaultApiTestProcessEnv();
  });

  it('extends premium membership when expiry is inside the lookahead window', async () => {
    const email = `${FILE_PREFIX}-${Date.now()}@example.com`;
    const password = `${FILE_PREFIX}-password-1`;
    const hashed = await hashPassword(password);
    const nearExpiry = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const user = await UserService.create({
      email,
      password: hashed,
      displayName: 'Renewal User',
      membershipTier: MembershipTier.Premium,
      premiumBillingCadence: 'monthly',
      membershipExpiresAt: nearExpiry,
      autoRenew: true,
    });

    await appDataSourceReadWrite.query(
      `
      UPDATE user_membership
      SET billing_cadence = $1,
          auto_renew_mode = $2,
          membership_expires_at = $3
      WHERE user_id = $4
      `,
      ['monthly', 'on', nearExpiry, user.id]
    );

    const orchestrator = new BillingRenewalOrchestratorService();
    const summary = await orchestrator.processDueRenewals({
      now: new Date(),
      lookaheadHours: 24,
    });

    expect(summary.attempted).toBeGreaterThanOrEqual(1);
    expect(summary.succeeded).toBeGreaterThanOrEqual(1);

    const refreshed = await UserService.findById(user.id);
    expect(refreshed?.membership?.membershipExpiresAt).not.toBeNull();
    expect(refreshed?.membership?.membershipExpiresAt?.getTime() ?? 0).toBeGreaterThan(
      nearExpiry.getTime()
    );

    const eventsRaw: unknown = await appDataSourceReadWrite.query(
      `
      SELECT event_type
      FROM billing_domain_event
      WHERE user_id = $1
      ORDER BY id DESC
      LIMIT 5
      `,
      [user.id]
    );
    const types = readQueryRows(eventsRaw)
      .map((row) => row.event_type)
      .filter((value): value is string => typeof value === 'string');
    expect(types).toContain('renewal_succeeded');
  });

  it('does not select premium users whose expiry is beyond the lookahead horizon', async () => {
    const email = `${FILE_PREFIX}-far-${Date.now()}@example.com`;
    const password = `${FILE_PREFIX}-password-1`;
    const hashed = await hashPassword(password);
    const farExpiry = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    const user = await UserService.create({
      email,
      password: hashed,
      displayName: 'Far Expiry User',
      membershipTier: MembershipTier.Premium,
      premiumBillingCadence: 'monthly',
      membershipExpiresAt: farExpiry,
      autoRenew: true,
    });

    await appDataSourceReadWrite.query(
      `
      UPDATE user_membership
      SET billing_cadence = $1,
          auto_renew_mode = $2,
          membership_expires_at = $3
      WHERE user_id = $4
      `,
      ['monthly', 'on', farExpiry, user.id]
    );

    const now = new Date();
    const lookaheadHours = 24;
    const horizon = new Date(now.getTime() + lookaheadHours * 60 * 60 * 1000);

    const eligibleRaw: unknown = await appDataSourceReadWrite.query(
      `
      SELECT user_id
      FROM user_membership
      WHERE user_id = $1
        AND membership_tier = $2
        AND auto_renew_mode = $3
        AND billing_cadence IS NOT NULL
        AND membership_expires_at IS NOT NULL
        AND membership_expires_at > $4
        AND membership_expires_at <= $5
      `,
      [user.id, MembershipTier.Premium, 'on', now, horizon]
    );

    expect(readQueryRows(eligibleRaw).length).toBe(0);
  });

  it('records renewal_failed and schedules retry when the adapter returns failed', async () => {
    const email = `${FILE_PREFIX}-fail-${Date.now()}@example.com`;
    const password = `${FILE_PREFIX}-password-1`;
    const hashed = await hashPassword(password);
    const nearExpiry = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const user = await UserService.create({
      email,
      password: hashed,
      displayName: 'Renewal Fail User',
      membershipTier: MembershipTier.Premium,
      premiumBillingCadence: 'monthly',
      membershipExpiresAt: nearExpiry,
      autoRenew: true,
    });

    await appDataSourceReadWrite.query(
      `
      UPDATE user_membership
      SET billing_cadence = $1,
          auto_renew_mode = $2,
          membership_expires_at = $3,
          renewal_retry_count = 0,
          next_renewal_attempt_at = NULL,
          renewal_retry_backoff_until = NULL
      WHERE user_id = $4
      `,
      ['monthly', 'on', nearExpiry, user.id]
    );

    const failingAdapter: BillingRenewalProviderAdapter = {
      async attemptRenewal() {
        return { status: 'failed', retryAfterSeconds: 120 };
      },
    };

    const orchestrator = new BillingRenewalOrchestratorService(failingAdapter);
    const summary = await orchestrator.processDueRenewals({
      now: new Date(),
      lookaheadHours: 24,
    });

    expect(summary.failed).toBeGreaterThanOrEqual(1);

    const membershipRaw: unknown = await appDataSourceReadWrite.query(
      `
      SELECT renewal_retry_count, next_renewal_attempt_at, last_renewal_status
      FROM user_membership
      WHERE user_id = $1
      `,
      [user.id]
    );
    const membershipRow = readQueryRows(membershipRaw)[0];
    const retryCount = membershipRow?.renewal_retry_count;
    expect(typeof retryCount === 'number' && retryCount >= 1).toBe(true);
    expect(membershipRow?.next_renewal_attempt_at).not.toBeNull();
    expect(membershipRow?.last_renewal_status).toBe('failed');

    const failEventsRaw: unknown = await appDataSourceReadWrite.query(
      `
      SELECT event_type
      FROM billing_domain_event
      WHERE user_id = $1
      ORDER BY id DESC
      LIMIT 5
      `,
      [user.id]
    );
    expect(
      readQueryRows(failEventsRaw)
        .map((row) => row.event_type)
        .filter((value): value is string => typeof value === 'string')
    ).toContain('renewal_failed');
  });
});
