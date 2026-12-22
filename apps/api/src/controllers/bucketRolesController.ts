import type { Request, Response } from 'express';

import { PREDEFINED_BUCKET_ROLES } from '@metaboost/helpers';
import type { BucketRole } from '@metaboost/orm';
import { BucketRoleService } from '@metaboost/orm';

import { normalizeBucketMessageCrud } from '../lib/bucket-admin-permissions.js';
import { getBucketContext } from '../lib/bucket-context.js';
import { canManageBucketRoles } from '../lib/bucket-policy.js';
import {
  readOptionalNumber,
  readOptionalString,
  readParam,
  readRequestBody,
  readRequiredString,
} from '../lib/requestFields.js';

function predefinedToJson(role: (typeof PREDEFINED_BUCKET_ROLES)[number]): {
  id: string;
  nameKey: string;
  bucketCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud: number;
  isPredefined: true;
  createdAt: string | null;
} {
  return {
    id: role.id,
    nameKey: role.nameKey,
    bucketCrud: role.bucketCrud,
    bucketMessagesCrud: role.bucketMessagesCrud,
    bucketAdminsCrud: role.bucketAdminsCrud,
    isPredefined: true as const,
    createdAt: null,
  };
}

function customRoleToJson(role: BucketRole) {
  return {
    id: role.id,
    name: role.name,
    bucketCrud: role.bucketCrud,
    bucketMessagesCrud: role.bucketMessagesCrud,
    bucketAdminsCrud: role.bucketAdminsCrud,
    isPredefined: false as const,
    createdAt: role.createdAt.toISOString(),
  };
}

const ROLES_ROOT_MESSAGE = 'Roles are managed on the root bucket only.';

export async function listBucketRoles(req: Request, res: Response): Promise<void> {
  const ctx = await getBucketContext(req, res, {
    paramKey: 'bucketId',
    can: canManageBucketRoles,
  });
  if (ctx === null) return;
  const { effectiveBucket } = ctx.resolved;
  const customRoles = await BucketRoleService.findByBucketId(effectiveBucket.id);
  const predefined = PREDEFINED_BUCKET_ROLES.map(predefinedToJson);
  const custom = customRoles.map(customRoleToJson);
  res.status(200).json({
    roles: [...predefined, ...custom],
  });
}

export async function createBucketRole(req: Request, res: Response): Promise<void> {
  const ctx = await getBucketContext(req, res, {
    paramKey: 'bucketId',
    can: canManageBucketRoles,
    requireRoot: true,
    requireRootMessage: ROLES_ROOT_MESSAGE,
  });
  if (ctx === null) return;
  const { effectiveBucket } = ctx.resolved;
  const raw = readRequestBody(req);
  const { bucketCrud, bucketMessagesCrud } = normalizeBucketMessageCrud(
    readOptionalNumber(raw, 'bucketCrud') ?? 0,
    readOptionalNumber(raw, 'bucketMessagesCrud') ?? 0
  );
  const role = await BucketRoleService.create({
    bucketId: effectiveBucket.id,
    name: readRequiredString(raw, 'name'),
    bucketCrud,
    bucketMessagesCrud,
    bucketAdminsCrud: readOptionalNumber(raw, 'bucketAdminsCrud') ?? 0,
  });
  res.status(201).json({ role: customRoleToJson(role) });
}

export async function updateBucketRole(req: Request, res: Response): Promise<void> {
  const ctx = await getBucketContext(req, res, {
    paramKey: 'bucketId',
    can: canManageBucketRoles,
    requireRoot: true,
    requireRootMessage: ROLES_ROOT_MESSAGE,
  });
  if (ctx === null) return;
  const roleId = readParam(req, 'roleId');
  const { effectiveBucket } = ctx.resolved;
  const role = await BucketRoleService.findByBucketAndId(effectiveBucket.id, roleId);
  if (role === null) {
    res.status(404).json({ message: 'Role not found' });
    return;
  }
  const raw = readRequestBody(req);
  const bodyName = readOptionalString(raw, 'name');
  const bodyBucketCrud = readOptionalNumber(raw, 'bucketCrud');
  const bodyBucketMessagesCrud = readOptionalNumber(raw, 'bucketMessagesCrud');
  const bodyBucketAdminsCrud = readOptionalNumber(raw, 'bucketAdminsCrud');
  const update: {
    name?: string;
    bucketCrud?: number;
    bucketMessagesCrud?: number;
    bucketAdminsCrud?: number;
  } = {};
  if (bodyName !== undefined) update.name = bodyName;
  if (bodyBucketCrud !== undefined || bodyBucketMessagesCrud !== undefined) {
    const { bucketCrud, bucketMessagesCrud } = normalizeBucketMessageCrud(
      bodyBucketCrud ?? role.bucketCrud,
      bodyBucketMessagesCrud ?? role.bucketMessagesCrud
    );
    update.bucketCrud = bucketCrud;
    update.bucketMessagesCrud = bucketMessagesCrud;
  }
  if (bodyBucketAdminsCrud !== undefined) update.bucketAdminsCrud = bodyBucketAdminsCrud;
  if (Object.keys(update).length > 0) {
    await BucketRoleService.update(roleId, update);
  }
  const updated = await BucketRoleService.findByBucketAndId(effectiveBucket.id, roleId);
  if (updated === null) {
    res.status(500).json({ message: 'Failed to load updated role' });
    return;
  }
  res.status(200).json({ role: customRoleToJson(updated) });
}

export async function deleteBucketRole(req: Request, res: Response): Promise<void> {
  const ctx = await getBucketContext(req, res, {
    paramKey: 'bucketId',
    can: canManageBucketRoles,
    requireRoot: true,
    requireRootMessage: ROLES_ROOT_MESSAGE,
  });
  if (ctx === null) return;
  const roleId = readParam(req, 'roleId');
  const { effectiveBucket } = ctx.resolved;
  const role = await BucketRoleService.findByBucketAndId(effectiveBucket.id, roleId);
  if (role === null) {
    res.status(404).json({ message: 'Role not found' });
    return;
  }
  await BucketRoleService.delete(roleId);
  res.status(204).send();
}
