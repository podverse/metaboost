import { v4 as uuidv4 } from 'uuid';

import type { AscDescSortOrder, SqlSortDirection } from '@metaboost/helpers';

import { managementDataSource } from '../data-source.js';
import type { EventVisibility } from '../entities/AdminPermissions.js';
import { AdminPermissions } from '../entities/AdminPermissions.js';
import { ManagementUser } from '../entities/ManagementUser.js';
import { ManagementUserBio } from '../entities/ManagementUserBio.js';
import { ManagementUserCredentials } from '../entities/ManagementUserCredentials.js';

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

async function revokeManagementRefreshTokens(managementUserId: string): Promise<void> {
  const { ManagementRefreshTokenService } = await import('./ManagementRefreshTokenService.js');
  await ManagementRefreshTokenService.revokeAllForUser(managementUserId);
}

export type CreateAdminData = {
  username: string;
  passwordHash: string;
  displayName: string;
  createdBy: string;
  adminsCrud: number;
  usersCrud: number;
  bucketsCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud: number;
  billingPricesCrud: number;
  eventVisibility: EventVisibility;
};

export type UpdateAdminData = {
  username?: string;
  displayName?: string;
  passwordHash?: string;
  adminsCrud?: number;
  usersCrud?: number;
  bucketsCrud?: number;
  bucketMessagesCrud?: number;
  bucketAdminsCrud?: number;
  billingPricesCrud?: number;
  eventVisibility?: EventVisibility;
};

export class ManagementUserService {
  static async findByUsername(username: string): Promise<ManagementUser | null> {
    const repo = managementDataSource.getRepository(ManagementUser);
    return repo.findOne({
      where: { credentials: { username } },
      relations: { credentials: true, bio: true, permissions: true },
    });
  }

  static async findByDisplayName(displayName: string): Promise<ManagementUser | null> {
    const repo = managementDataSource.getRepository(ManagementUser);
    return repo.findOne({
      where: { bio: { displayName } },
      relations: { credentials: true, bio: true, permissions: true },
    });
  }

  static async findSuperAdmin(): Promise<ManagementUser | null> {
    const repo = managementDataSource.getRepository(ManagementUser);
    return repo.findOne({
      where: { isSuperAdmin: true },
      relations: { credentials: true, bio: true, permissions: true },
    });
  }

  static async findById(id: string): Promise<ManagementUser | null> {
    const repo = managementDataSource.getRepository(ManagementUser);
    return repo.findOne({
      where: { id },
      relations: { credentials: true, bio: true, permissions: true },
    });
  }

  /** All management users that are not super admin (i.e. admins). */
  static async listAdmins(): Promise<ManagementUser[]> {
    const repo = managementDataSource.getRepository(ManagementUser);
    return repo.find({
      where: { isSuperAdmin: false },
      relations: { credentials: true, bio: true, permissions: true },
      order: { createdAt: 'ASC' },
    });
  }

  /** Allowed sort fields for listAdminsPaginated. */
  static readonly LIST_ADMINS_SORT_FIELDS = ['username', 'displayName', 'createdAt'] as const;

  /** Paginated list of all management users (super admin and admins) and total count. Optional ILIKE search over username and display_name. */
  static async listAdminsPaginated(
    limit: number,
    offset: number,
    search?: string,
    sortBy?: string,
    sortOrder?: AscDescSortOrder
  ): Promise<{ admins: ManagementUser[]; total: number }> {
    const repo = managementDataSource.getRepository(ManagementUser);
    const searchTrim = search?.trim();
    const hasSearch = searchTrim !== undefined && searchTrim !== '';
    const orderBy = sortBy !== undefined && isListAdminsSortField(sortBy) ? sortBy : 'username';
    const orderDir: SqlSortDirection =
      sortOrder === 'asc'
        ? 'ASC'
        : sortOrder === 'desc'
          ? 'DESC'
          : orderBy === 'createdAt'
            ? 'DESC'
            : 'ASC';

    if (!hasSearch) {
      if (orderBy === 'createdAt') {
        const [admins, total] = await repo.findAndCount({
          relations: { credentials: true, bio: true, permissions: true },
          order: { createdAt: orderDir },
          take: limit,
          skip: offset,
        });
        return { admins, total };
      }
      const qb = repo
        .createQueryBuilder('u')
        .leftJoinAndSelect('u.credentials', 'credentials')
        .leftJoinAndSelect('u.bio', 'bio')
        .leftJoinAndSelect('u.permissions', 'permissions')
        .take(limit)
        .skip(offset);
      if (orderBy === 'username') {
        qb.orderBy('credentials.username', orderDir);
      } else if (orderBy === 'displayName') {
        qb.orderBy('bio.displayName', orderDir);
      } else {
        qb.orderBy('u.createdAt', orderDir);
      }
      const [admins, total] = await qb.getManyAndCount();
      return { admins, total };
    }
    const qb = repo
      .createQueryBuilder('u')
      .leftJoinAndSelect('u.credentials', 'credentials')
      .leftJoinAndSelect('u.bio', 'bio')
      .leftJoinAndSelect('u.permissions', 'permissions')
      .where(
        '(credentials.username ILIKE :searchPattern OR bio.display_name ILIKE :searchPattern)',
        {
          searchPattern: `%${searchTrim}%`,
        }
      )
      .take(limit)
      .skip(offset);
    if (orderBy === 'username') {
      qb.orderBy('credentials.username', orderDir);
    } else if (orderBy === 'displayName') {
      qb.orderBy('bio.displayName', orderDir);
    } else {
      qb.orderBy('u.createdAt', orderDir);
    }
    const [admins, total] = await qb.getManyAndCount();
    return { admins, total };
  }

  /**
   * Create an admin (non–super-admin). Always creates management_user, credentials,
   * management_user_bio (display_name required), and admin_permissions in a single transaction.
   * Atomicity is enforced at the application layer; FK ON DELETE CASCADE on
   * management_user_credentials and management_user_bio handles cleanup when a management_user
   * row is deleted.
   */
  static async createAdmin(data: CreateAdminData): Promise<ManagementUser> {
    const qr = managementDataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    try {
      const userRepo = qr.manager.getRepository(ManagementUser);
      const credRepo = qr.manager.getRepository(ManagementUserCredentials);
      const bioRepo = qr.manager.getRepository(ManagementUserBio);
      const permRepo = qr.manager.getRepository(AdminPermissions);

      const id = uuidv4();
      const user = userRepo.create({
        id,
        isSuperAdmin: false, // Only seed/migration can create super admin; API cannot.
        createdBy: data.createdBy,
      });
      await userRepo.save(user);

      const cred = credRepo.create({
        managementUserId: id,
        username: data.username,
        passwordHash: data.passwordHash,
        authGeneration: 0,
      });
      await credRepo.save(cred);

      const bio = bioRepo.create({
        managementUserId: id,
        displayName: data.displayName,
      });
      await bioRepo.save(bio);

      const perm = permRepo.create({
        adminId: id,
        adminsCrud: data.adminsCrud,
        usersCrud: data.usersCrud,
        bucketsCrud: data.bucketsCrud,
        bucketMessagesCrud: data.bucketMessagesCrud,
        bucketAdminsCrud: data.bucketAdminsCrud,
        billingPricesCrud: data.billingPricesCrud,
        eventVisibility: data.eventVisibility,
      });
      await permRepo.save(perm);

      await qr.commitTransaction();
      const withRelations = await this.findById(id);
      if (withRelations !== null) return withRelations;
      throw new Error('Admin created but failed to load with relations');
    } catch (e) {
      await qr.rollbackTransaction();
      throw e;
    } finally {
      await qr.release();
    }
  }

  static async updateAdmin(id: string, data: UpdateAdminData): Promise<ManagementUser | null> {
    const existing = await this.findById(id);
    if (existing === null) return null;

    const qr = managementDataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    try {
      if (data.username !== undefined) {
        await qr.manager
          .getRepository(ManagementUserCredentials)
          .update({ managementUserId: id }, { username: data.username });
      }
      if (data.displayName !== undefined && data.displayName.trim() !== '') {
        await qr.manager
          .getRepository(ManagementUserBio)
          .update({ managementUserId: id }, { displayName: data.displayName.trim() });
      }
      if (data.passwordHash !== undefined) {
        await qr.manager.query(
          `UPDATE management_user_credentials
           SET password_hash = $1, auth_generation = auth_generation + 1
           WHERE management_user_id = $2`,
          [data.passwordHash, id]
        );
      }
      const permRepo = qr.manager.getRepository(AdminPermissions);
      const perm = existing.permissions;
      const allowPermissionUpdates = !existing.isSuperAdmin && perm !== undefined && perm !== null;
      if (allowPermissionUpdates) {
        const updates: {
          adminsCrud?: number;
          usersCrud?: number;
          bucketsCrud?: number;
          bucketMessagesCrud?: number;
          bucketAdminsCrud?: number;
          billingPricesCrud?: number;
          eventVisibility?: EventVisibility;
        } = {};
        if (data.adminsCrud !== undefined) updates.adminsCrud = data.adminsCrud;
        if (data.usersCrud !== undefined) updates.usersCrud = data.usersCrud;
        if (data.bucketsCrud !== undefined) updates.bucketsCrud = data.bucketsCrud;
        if (data.bucketMessagesCrud !== undefined)
          updates.bucketMessagesCrud = data.bucketMessagesCrud;
        if (data.bucketAdminsCrud !== undefined) updates.bucketAdminsCrud = data.bucketAdminsCrud;
        if (data.billingPricesCrud !== undefined)
          updates.billingPricesCrud = data.billingPricesCrud;
        if (data.eventVisibility !== undefined) updates.eventVisibility = data.eventVisibility;
        if (Object.keys(updates).length > 0) {
          await permRepo.update({ adminId: id }, updates);
        }
      }
      await qr.commitTransaction();
      if (data.passwordHash !== undefined) {
        await revokeManagementRefreshTokens(id);
      }
      return this.findById(id);
    } catch (e) {
      await qr.rollbackTransaction();
      throw e;
    } finally {
      await qr.release();
    }
  }

  static async deleteById(id: string): Promise<boolean> {
    const existing = await this.findById(id);
    if (existing === null || existing.isSuperAdmin) return false; // Super admin is never deletable.
    const repo = managementDataSource.getRepository(ManagementUser);
    const result = await repo.delete(id);
    return (result.affected ?? 0) > 0;
  }

  static async updatePassword(managementUserId: string, passwordHash: string): Promise<number> {
    const result: unknown = await managementDataSource.query(
      `UPDATE management_user_credentials
       SET password_hash = $1, auth_generation = auth_generation + 1
       WHERE management_user_id = $2
       RETURNING auth_generation`,
      [passwordHash, managementUserId]
    );
    const authGeneration = authGenerationFromUpdate(result);
    await revokeManagementRefreshTokens(managementUserId);
    return authGeneration;
  }

  /** Update the logged-in user's display name (for profile page). */
  static async updateDisplayName(managementUserId: string, displayName: string): Promise<void> {
    const repo = managementDataSource.getRepository(ManagementUserBio);
    await repo.update({ managementUserId }, { displayName: displayName.trim() });
  }

  /** Update the logged-in user's username (for profile page). */
  static async updateUsername(managementUserId: string, username: string): Promise<void> {
    const repo = managementDataSource.getRepository(ManagementUserCredentials);
    await repo.update({ managementUserId }, { username: username.trim() });
  }
}

function isListAdminsSortField(
  value: string
): value is (typeof ManagementUserService.LIST_ADMINS_SORT_FIELDS)[number] {
  return ManagementUserService.LIST_ADMINS_SORT_FIELDS.some((item) => item === value);
}
