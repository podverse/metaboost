import {
  generateRandomIdText,
  MembershipTier,
  membershipTierFromStoredValue,
  type PremiumBillingCadence,
} from '@metaboost/helpers';

import { appDataSourceRead, appDataSourceReadWrite } from '../data-source.js';
import { User } from '../entities/User.js';
import { UserBio } from '../entities/UserBio.js';
import { UserCredentials } from '../entities/UserCredentials.js';
import { UserMembership } from '../entities/UserMembership.js';
import { resolveDefaultMembershipExpiresAt } from '../lib/defaultMembershipExpiresAt.js';
import { isPgUniqueViolation } from '../lib/pgError.js';
import type { UserWithRelations } from '../types/UserWithRelations.js';
import { RefreshTokenService } from './RefreshTokenService.js';

const USER_RELATIONS = {
  credentials: true,
  bio: true,
  membership: true,
} as const;

function authGenerationFromUpdate(result: unknown): number {
  let rows: unknown = result;
  if (Array.isArray(result) && result.length > 0 && Array.isArray(result[0])) {
    rows = result[0];
  }
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('User credentials not found');
  }
  const row: unknown = rows[0];
  if (typeof row !== 'object' || row === null) {
    throw new Error('User credentials not found');
  }
  const value: unknown = Reflect.get(row, 'auth_generation');
  const numeric =
    typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN;
  if (!Number.isInteger(numeric) || numeric < 0) {
    throw new Error('User credentials not found');
  }
  return numeric;
}

function isUserWithRelations(user: User): user is UserWithRelations {
  const credentials: unknown = Reflect.get(user, 'credentials');
  return typeof credentials === 'object' && credentials !== null;
}

function userWithRelationsOrNull(user: User | null): UserWithRelations | null {
  if (user === null) {
    return null;
  }
  return isUserWithRelations(user) ? user : null;
}

export class UserService {
  static async findById(id: string): Promise<UserWithRelations | null> {
    const repo = appDataSourceRead.getRepository(User);
    const user = await repo.findOne({
      where: { id },
      relations: USER_RELATIONS,
    });
    return userWithRelationsOrNull(user);
  }

  static async findByIdText(idText: string): Promise<UserWithRelations | null> {
    const repo = appDataSourceRead.getRepository(User);
    const user = await repo.findOne({
      where: { idText },
      relations: USER_RELATIONS,
    });
    return userWithRelationsOrNull(user);
  }

  static async findByEmail(email: string): Promise<UserWithRelations | null> {
    const credRepo = appDataSourceRead.getRepository(UserCredentials);
    const cred = await credRepo.findOne({ where: { email } });
    if (cred === null) return null;
    return this.findById(cred.userId);
  }

  static async findByUsername(username: string): Promise<UserWithRelations | null> {
    const credRepo = appDataSourceRead.getRepository(UserCredentials);
    const cred = await credRepo.findOne({ where: { username } });
    if (cred === null) return null;
    return this.findById(cred.userId);
  }

  /**
   * Resolve user by email or username (single identifier for login).
   */
  static async findByEmailOrUsername(identifier: string): Promise<UserWithRelations | null> {
    const byEmail = await this.findByEmail(identifier);
    if (byEmail !== null) return byEmail;
    return this.findByUsername(identifier);
  }

  /**
   * Create a user with credentials (and optionally bio) in a single transaction.
   * At least one of email or username must be set. For username-only users (e.g. set-password
   * flow), caller may pass a placeholder password hash until the user sets a password.
   * Retries on id_text unique violation (up to 5 attempts).
   */
  static async create(data: {
    email?: string | null;
    username?: string | null;
    password: string;
    displayName?: string | null;
    preferredCurrency?: string | null;
    membershipTier?: MembershipTier;
    membershipExpiresAt?: Date | null;
    autoRenew?: boolean;
    /** When tier is Premium and `membershipExpiresAt` is omitted: monthly +1 month, else +12 months. */
    premiumBillingCadence?: PremiumBillingCadence;
  }): Promise<UserWithRelations> {
    const hasEmail = data.email !== undefined && data.email !== null && data.email !== '';
    const hasUsername =
      data.username !== undefined && data.username !== null && data.username !== '';
    if (!hasEmail && !hasUsername) {
      throw new Error('UserService.create: at least one of email or username is required');
    }
    const maxRetries = 5;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const idText = generateRandomIdText();
      const qr = appDataSourceReadWrite.createQueryRunner();
      await qr.connect();
      try {
        await qr.startTransaction();
        const userRepo = qr.manager.getRepository(User);
        const credRepo = qr.manager.getRepository(UserCredentials);
        const bioRepo = qr.manager.getRepository(UserBio);
        const membershipRepo = qr.manager.getRepository(UserMembership);

        const user = userRepo.create({
          idText,
        });
        const savedUser = await userRepo.save(user);

        const cred = credRepo.create({
          userId: savedUser.id,
          email: data.email ?? null,
          username: data.username ?? null,
          passwordHash: data.password,
          authGeneration: 0,
        });
        await credRepo.save(cred);

        const bio = bioRepo.create({
          userId: savedUser.id,
          displayName: data.displayName ?? null,
          preferredCurrency: data.preferredCurrency ?? null,
        });
        await bioRepo.save(bio);

        const membershipTier = data.membershipTier ?? MembershipTier.Trial;
        const defaultMembershipExpiresAt = resolveDefaultMembershipExpiresAt({
          membershipTier,
          premiumBillingCadence: data.premiumBillingCadence,
        });
        const autoRenewVal = data.autoRenew ?? membershipTier === MembershipTier.Premium;
        const membership = membershipRepo.create({
          userId: savedUser.id,
          membershipTier,
          membershipExpiresAt: data.membershipExpiresAt ?? defaultMembershipExpiresAt,
          autoRenew: autoRenewVal,
          autoRenewMode: autoRenewVal ? 'on' : 'off',
        });
        await membershipRepo.save(membership);

        await qr.commitTransaction();
        const withRelations = await userRepo.findOne({
          where: { id: savedUser.id },
          relations: USER_RELATIONS,
        });
        const loaded = userWithRelationsOrNull(withRelations);
        if (loaded !== null) return loaded;
        throw new Error('User created but failed to load with relations');
      } catch (e) {
        await qr.rollbackTransaction();
        if (!isPgUniqueViolation(e) || attempt === maxRetries - 1) {
          throw e;
        }
      } finally {
        await qr.release();
      }
    }
    throw new Error('UserService.create: failed after retries');
  }

  static async updatePassword(userId: string, hashedPassword: string): Promise<number> {
    const result: unknown = await appDataSourceReadWrite.query(
      `UPDATE user_credentials
       SET password_hash = $1, auth_generation = auth_generation + 1
       WHERE user_id = $2
       RETURNING auth_generation`,
      [hashedPassword, userId]
    );
    const authGeneration = authGenerationFromUpdate(result);
    await RefreshTokenService.revokeAllForUser(userId);
    return authGeneration;
  }

  static async setEmailVerifiedAt(userId: string): Promise<void> {
    const repo = appDataSourceReadWrite.getRepository(User);
    await repo.update(userId, { emailVerifiedAt: new Date() });
  }

  static async updateEmail(userId: string, newEmail: string | null): Promise<void> {
    const repo = appDataSourceReadWrite.getRepository(UserCredentials);
    await repo.update({ userId }, { email: newEmail });
  }

  static async updateUsername(userId: string, username: string | null): Promise<void> {
    const repo = appDataSourceReadWrite.getRepository(UserCredentials);
    await repo.update({ userId }, { username });
  }

  static async updateDisplayName(userId: string, displayName: string | null): Promise<void> {
    const repo = appDataSourceReadWrite.getRepository(UserBio);
    await repo.update({ userId }, { displayName });
  }

  static async updatePreferredCurrency(
    userId: string,
    preferredCurrency: string | null
  ): Promise<void> {
    const repo = appDataSourceReadWrite.getRepository(UserBio);
    await repo.update({ userId }, { preferredCurrency });
  }

  static async deleteById(userId: string): Promise<void> {
    const repo = appDataSourceReadWrite.getRepository(User);
    await repo.delete(userId);
  }

  static async upsertMembership(data: {
    userId: string;
    membershipTier?: MembershipTier;
    membershipExpiresAt?: Date | null;
    autoRenew?: boolean;
    premiumBillingCadence?: PremiumBillingCadence;
  }): Promise<void> {
    const repo = appDataSourceReadWrite.getRepository(UserMembership);
    const existing = await repo.findOne({ where: { userId: data.userId } });

    const prevTier =
      membershipTierFromStoredValue(existing?.membershipTier) ?? MembershipTier.Trial;
    const nextMembershipTier = data.membershipTier ?? prevTier;
    const membershipTierChanged =
      data.membershipTier !== undefined && data.membershipTier !== prevTier;
    const defaultExpiry = resolveDefaultMembershipExpiresAt({
      membershipTier: nextMembershipTier,
      premiumBillingCadence: data.premiumBillingCadence,
    });

    const resolvedAutoRenew =
      data.autoRenew !== undefined
        ? data.autoRenew
        : membershipTierChanged || existing === null
          ? nextMembershipTier === MembershipTier.Premium
          : existing.autoRenew;

    const autoRenewMode: 'off' | 'on' = resolvedAutoRenew ? 'on' : 'off';

    const payload = {
      membershipTier: nextMembershipTier,
      membershipExpiresAt:
        data.membershipExpiresAt !== undefined
          ? data.membershipExpiresAt
          : membershipTierChanged || existing?.membershipExpiresAt === null || existing === null
            ? defaultExpiry
            : existing.membershipExpiresAt,
      autoRenew: resolvedAutoRenew,
      autoRenewMode,
    };

    if (existing === null) {
      const created = repo.create({ userId: data.userId, ...payload });
      await repo.save(created);
      return;
    }

    await repo.update({ userId: data.userId }, payload);
  }
}
