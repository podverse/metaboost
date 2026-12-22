import crypto from 'crypto';
import type { Request, Response } from 'express';

import type { SqlSortDirection } from '@metaboost/helpers';
import {
  flagsToBitmask,
  MembershipTier,
  membershipTierFromStoredValue,
  parseSortOrderQueryParam,
  validatePassword,
} from '@metaboost/helpers';
import { getPasswordValidationMessages, resolveLocale } from '@metaboost/helpers-i18n';
import { EVENT_ACTIONS, EVENT_TARGET_TYPES, hasCrud } from '@metaboost/management-orm';
import type { PremiumBillingCadence, UserWithRelations } from '@metaboost/orm';
import {
  appDataSourceRead,
  appDataSourceReadWrite,
  BucketAdminService,
  User,
  UserBio,
  UserService,
  VerificationTokenService,
} from '@metaboost/orm';

import { config } from '../config/index.js';
import { hashPassword } from '../lib/auth/hash.js';
import { isUserWithRelations } from '../lib/isUserWithRelations.js';
import { recordEvent } from '../lib/recordEvent.js';
import {
  readOptionalBoolean,
  readOptionalNullableString,
  readOptionalString,
  readOptionalStringArray,
  readParam,
  readRequestBody,
  readRequiredString,
} from '../lib/requestFields.js';
import { generateToken, getSetPasswordExpiry, hashToken } from '../lib/set-password-token.js';

/**
 * Single place to serialize a main-app user for responses. Returns only safe, non-sensitive fields.
 * Never include passwordHash or pass user.credentials to res.json(). Use this for all user responses.
 */
function userToJson(user: UserWithRelations): {
  id: string;
  idText: string;
  email: string | null;
  username: string | null;
  displayName: string | null;
  membershipTier: MembershipTier | null;
  membershipExpiresAt: string | null;
  autoRenew: boolean;
} {
  return {
    id: user.id,
    idText: user.idText,
    email: user.credentials.email ?? null,
    username: user.credentials.username ?? null,
    displayName: user.bio?.displayName ?? null,
    membershipTier: membershipTierFromStoredValue(user.membership?.membershipTier),
    membershipExpiresAt: user.membership?.membershipExpiresAt?.toISOString() ?? null,
    autoRenew: user.membership?.autoRenew ?? false,
  };
}

const USER_SEARCH_COLUMN_IDS = ['email', 'displayName'] as const;

const USER_SORT_FIELDS = ['email', 'displayName', 'createdAt'] as const;

function isUserSearchColumnId(value: string): value is (typeof USER_SEARCH_COLUMN_IDS)[number] {
  return USER_SEARCH_COLUMN_IDS.some((id) => id === value);
}

function isUserSortField(value: string): value is (typeof USER_SORT_FIELDS)[number] {
  return USER_SORT_FIELDS.some((id) => id === value);
}

export async function listUsers(req: Request, res: Response): Promise<void> {
  const searchRaw =
    typeof req.query.search === 'string' && req.query.search.trim() !== ''
      ? req.query.search.trim()
      : undefined;
  const filterColumnsRaw =
    typeof req.query.filterColumns === 'string' && req.query.filterColumns.trim() !== ''
      ? req.query.filterColumns.trim()
      : undefined;
  const searchColumns =
    filterColumnsRaw !== undefined
      ? filterColumnsRaw
          .split(',')
          .map((s) => s.trim())
          .filter((id): id is (typeof USER_SEARCH_COLUMN_IDS)[number] => isUserSearchColumnId(id))
      : [...USER_SEARCH_COLUMN_IDS];
  const searchInEmail = searchColumns.length === 0 || searchColumns.includes('email');
  const searchInDisplayName = searchColumns.length === 0 || searchColumns.includes('displayName');

  const sortByRaw = typeof req.query.sortBy === 'string' ? req.query.sortBy.trim() : undefined;
  const sortBy = sortByRaw !== undefined && isUserSortField(sortByRaw) ? sortByRaw : 'email';
  const sortOrderParam = parseSortOrderQueryParam(req.query.sortOrder);
  const sortOrder: SqlSortDirection =
    sortOrderParam === 'asc'
      ? 'ASC'
      : sortOrderParam === 'desc'
        ? 'DESC'
        : sortBy === 'createdAt'
          ? 'DESC'
          : 'ASC';

  const repo = appDataSourceRead.getRepository(User);
  const qb = repo
    .createQueryBuilder('user')
    .leftJoinAndSelect('user.credentials', 'credentials')
    .leftJoinAndSelect('user.bio', 'bio')
    .leftJoinAndSelect('user.membership', 'membership');

  if (sortBy === 'email') {
    qb.orderBy('credentials.email', sortOrder);
  } else if (sortBy === 'displayName') {
    qb.orderBy('bio.displayName', sortOrder);
  } else {
    qb.orderBy('user.createdAt', sortOrder);
  }

  if (searchRaw !== undefined) {
    const escaped = searchRaw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
    const conditions: string[] = [];
    if (searchInEmail) {
      conditions.push("LOWER(credentials.email) LIKE LOWER(:search) ESCAPE '\\'");
    }
    if (searchInDisplayName) {
      conditions.push("LOWER(bio.display_name) LIKE LOWER(:search) ESCAPE '\\'");
    }
    if (conditions.length > 0) {
      qb.andWhere(`(${conditions.join(' OR ')})`, { search: `%${escaped}%` });
    }
  }
  const users = await qb.getMany();
  res.status(200).json({
    users: users.filter(isUserWithRelations).map((u) => userToJson(u)),
  });
}

export async function getUser(req: Request, res: Response): Promise<void> {
  const id = readParam(req, 'id');
  const user = await UserService.findById(id);
  if (user === null) {
    res.status(404).json({ message: 'User not found' });
    return;
  }
  res.status(200).json({ user: userToJson(user) });
}

export async function createUser(req: Request, res: Response): Promise<void> {
  const actor = req.managementUser;
  if (actor === undefined) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  const raw = readRequestBody(req);
  const initialBucketAdminIds = readOptionalStringArray(raw, 'initialBucketAdminIds') ?? [];
  if (
    initialBucketAdminIds.length > 0 &&
    !actor.isSuperAdmin &&
    !hasCrud(actor.permissions?.bucketAdminsCrud ?? 0, 'create')
  ) {
    res.status(403).json({ message: 'Insufficient permissions' });
    return;
  }

  const emailRaw = readOptionalString(raw, 'email');
  const usernameRaw = readOptionalString(raw, 'username');
  const email = emailRaw !== undefined && emailRaw.trim() !== '' ? emailRaw.trim() : null;
  const username =
    usernameRaw !== undefined && usernameRaw.trim() !== '' ? usernameRaw.trim() : null;
  if (email === null && username === null) {
    res.status(400).json({ message: 'At least one of email or username required' });
    return;
  }

  if (email !== null) {
    const existing = await UserService.findByEmail(email);
    if (existing !== null) {
      res.status(409).json({ message: 'Email already in use' });
      return;
    }
  }
  if (username !== null) {
    const existing = await UserService.findByUsername(username);
    if (existing !== null) {
      res.status(409).json({ message: 'Username already in use' });
      return;
    }
  }

  const passwordRaw = readOptionalString(raw, 'password');
  const passwordValue =
    passwordRaw !== undefined && passwordRaw.trim() !== '' ? passwordRaw.trim() : null;
  const canIssueInviteLink = config.accountSignupModeCapabilities.canIssueAdminInviteLink;
  let hashed: string;
  let useSetPasswordLink = false;

  if (passwordValue !== null) {
    const locale = resolveLocale(req.get('Accept-Language'));
    const passwordCheck = validatePassword(passwordValue, getPasswordValidationMessages(locale));
    if (!passwordCheck.valid) {
      res.status(400).json({ message: passwordCheck.message });
      return;
    }
    hashed = await hashPassword(passwordValue);
  } else {
    if (!canIssueInviteLink) {
      res.status(400).json({ message: 'Password is required when invitation links are disabled' });
      return;
    }
    const placeholderPassword = crypto.randomBytes(32).toString('hex');
    hashed = await hashPassword(placeholderPassword);
    useSetPasswordLink = true;
  }

  const membershipTierRaw = readOptionalString(raw, 'membershipTier');
  const requestedMembershipTier: MembershipTier =
    membershipTierRaw !== undefined
      ? (membershipTierFromStoredValue(membershipTierRaw) ?? MembershipTier.Trial)
      : MembershipTier.Trial;
  const membershipExpiresAtRaw = readOptionalNullableString(raw, 'membershipExpiresAt');
  const membershipExpiresAt =
    membershipExpiresAtRaw !== undefined && membershipExpiresAtRaw !== null
      ? new Date(membershipExpiresAtRaw)
      : undefined;

  const premiumBillingCadenceRaw = readOptionalString(raw, 'premiumBillingCadence');
  const premiumBillingCadence: PremiumBillingCadence | undefined =
    requestedMembershipTier === MembershipTier.Premium
      ? premiumBillingCadenceRaw === 'monthly'
        ? 'monthly'
        : 'annual'
      : undefined;

  const user = await UserService.create({
    email: email ?? undefined,
    username: username ?? undefined,
    password: hashed,
    displayName: readOptionalNullableString(raw, 'displayName') ?? null,
    membershipTier: requestedMembershipTier,
    membershipExpiresAt,
    autoRenew: readOptionalBoolean(raw, 'autoRenew'),
    premiumBillingCadence,
  });

  let setPasswordLink: string | undefined;
  if (useSetPasswordLink) {
    const rawToken = generateToken();
    const tokenHash = hashToken(rawToken);
    await VerificationTokenService.createToken(
      user.id,
      'set_password',
      tokenHash,
      getSetPasswordExpiry(config.userInvitationExpiration),
      null
    );
    const baseUrl = config.webAppUrl?.replace(/\/$/, '') ?? '';
    const setPasswordPath = `/auth/set-password?token=${rawToken}`;
    setPasswordLink = baseUrl !== '' ? `${baseUrl}${setPasswordPath}` : setPasswordPath;
  } else if (email !== null) {
    await UserService.setEmailVerifiedAt(user.id);
  }

  const fullCrud = flagsToBitmask({
    create: true,
    read: true,
    update: true,
    delete: true,
  });
  const bucketCrud = fullCrud;
  const bucketMessagesCrud = fullCrud;
  const bucketAdminsCrud = fullCrud;
  const bucketIds = initialBucketAdminIds;
  for (const bucketId of bucketIds) {
    await BucketAdminService.create({
      bucketId,
      userId: user.id,
      bucketCrud,
      bucketMessagesCrud,
      bucketAdminsCrud,
    });
  }

  await recordEvent({
    actor,
    action: EVENT_ACTIONS.user.created,
    targetType: EVENT_TARGET_TYPES.user,
    targetId: user.id,
    details: [email, username].filter(Boolean).join(', ') || 'user',
  });

  if (setPasswordLink !== undefined) {
    res.status(201).json({ user: userToJson(user), setPasswordLink });
  } else {
    res.status(201).json({ user: userToJson(user) });
  }
}

export async function updateUser(req: Request, res: Response): Promise<void> {
  const actor = req.managementUser;
  if (actor === undefined) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  const id = readParam(req, 'id');
  const user = await UserService.findById(id);
  if (user === null) {
    res.status(404).json({ message: 'User not found' });
    return;
  }
  const raw = readRequestBody(req);
  const email = readOptionalString(raw, 'email');
  const displayName = readOptionalNullableString(raw, 'displayName');
  const membershipTier = readOptionalString(raw, 'membershipTier');
  const membershipExpiresAt = readOptionalNullableString(raw, 'membershipExpiresAt');
  const autoRenew = readOptionalBoolean(raw, 'autoRenew');
  if (email !== undefined) {
    await UserService.updateEmail(id, email);
  }
  if (displayName !== undefined) {
    const bioRepo = appDataSourceReadWrite.getRepository(UserBio);
    await bioRepo.update({ userId: id }, { displayName });
  }
  if (
    membershipTier !== undefined ||
    membershipExpiresAt !== undefined ||
    autoRenew !== undefined
  ) {
    await UserService.upsertMembership({
      userId: id,
      membershipTier:
        membershipTier !== undefined
          ? (membershipTierFromStoredValue(membershipTier) ?? undefined)
          : undefined,
      membershipExpiresAt:
        membershipExpiresAt !== undefined && membershipExpiresAt !== null
          ? new Date(membershipExpiresAt)
          : membershipExpiresAt,
      autoRenew,
    });
  }
  await recordEvent({
    actor,
    action: EVENT_ACTIONS.user.updated,
    targetType: EVENT_TARGET_TYPES.user,
    targetId: id,
  });
  const updated = await UserService.findById(id);
  res.status(200).json({ user: updated !== null ? userToJson(updated) : userToJson(user) });
}

export async function deleteUser(req: Request, res: Response): Promise<void> {
  const actor = req.managementUser;
  if (actor === undefined) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  const id = readParam(req, 'id');
  const user = await UserService.findById(id);
  if (user === null) {
    res.status(404).json({ message: 'User not found' });
    return;
  }
  const userRepo = appDataSourceReadWrite.getRepository(User);
  await userRepo.delete(id);
  await recordEvent({
    actor,
    action: EVENT_ACTIONS.user.deleted,
    targetType: EVENT_TARGET_TYPES.user,
    targetId: id,
    details: user.credentials.email,
  });
  res.status(204).send();
}

export async function changeUserPassword(req: Request, res: Response): Promise<void> {
  const actor = req.managementUser;
  if (actor === undefined) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  if (!actor.isSuperAdmin) {
    const perm = actor.permissions;
    if (perm === undefined || perm === null || (perm.usersCrud & 4) === 0) {
      res.status(403).json({ message: 'Insufficient permissions to change user password' });
      return;
    }
  }
  const id = readParam(req, 'id');
  const user = await UserService.findById(id);
  if (user === null) {
    res.status(404).json({ message: 'User not found' });
    return;
  }
  const newPassword = readRequiredString(readRequestBody(req), 'newPassword');
  const locale = resolveLocale(req.get('Accept-Language'));
  const passwordCheck = validatePassword(newPassword, getPasswordValidationMessages(locale));
  if (!passwordCheck.valid) {
    res.status(400).json({ message: passwordCheck.message });
    return;
  }
  const hashed = await hashPassword(newPassword);
  await UserService.updatePassword(id, hashed);
  await recordEvent({
    actor,
    action: EVENT_ACTIONS.user.passwordChanged,
    targetType: EVENT_TARGET_TYPES.user,
    targetId: id,
  });
  res.status(204).send();
}
