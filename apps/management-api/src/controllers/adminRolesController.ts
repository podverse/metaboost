import type { Request, Response } from 'express';

import {
  getPredefinedManagementAdminRoleById,
  PREDEFINED_MANAGEMENT_ADMIN_ROLES,
} from '@metaboost/helpers';
import type { ManagementAdminRole } from '@metaboost/management-orm';
import { ManagementAdminRoleService } from '@metaboost/management-orm';

import {
  readOptionalNumber,
  readOptionalString,
  readParam,
  readRequestBody,
  readRequiredString,
} from '../lib/requestFields.js';

function isEventVisibility(value: unknown): value is 'own' | 'all_admins' | 'all' {
  return value === 'own' || value === 'all_admins' || value === 'all';
}

function predefinedRoleToJson(role: (typeof PREDEFINED_MANAGEMENT_ADMIN_ROLES)[number]): {
  id: string;
  nameKey: string;
  adminsCrud: number;
  usersCrud: number;
  bucketsCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud: number;
  billingPricesCrud: number;
  eventVisibility: string;
  isPredefined: true;
  createdAt: string | null;
} {
  return {
    id: role.id,
    nameKey: role.nameKey,
    adminsCrud: role.adminsCrud,
    usersCrud: role.usersCrud,
    bucketsCrud: role.bucketsCrud,
    bucketMessagesCrud: role.bucketMessagesCrud,
    bucketAdminsCrud: role.bucketAdminsCrud,
    billingPricesCrud: role.billingPricesCrud,
    eventVisibility: role.eventVisibility,
    isPredefined: true as const,
    createdAt: null,
  };
}

function customRoleToJson(role: ManagementAdminRole) {
  return {
    id: role.id,
    name: role.name,
    adminsCrud: role.adminsCrud,
    usersCrud: role.usersCrud,
    bucketsCrud: role.bucketsCrud,
    bucketMessagesCrud: role.bucketMessagesCrud,
    bucketAdminsCrud: role.bucketAdminsCrud,
    billingPricesCrud: role.billingPricesCrud,
    eventVisibility: role.eventVisibility,
    isPredefined: false as const,
    createdAt:
      role.createdAt !== null && role.createdAt !== undefined ? role.createdAt.toISOString() : null,
  };
}

export async function listManagementAdminRoles(_req: Request, res: Response): Promise<void> {
  const customRoles = await ManagementAdminRoleService.listAll();
  const predefined = PREDEFINED_MANAGEMENT_ADMIN_ROLES.map(predefinedRoleToJson);
  res.status(200).json({ roles: [...predefined, ...customRoles.map(customRoleToJson)] });
}

export async function createManagementAdminRole(req: Request, res: Response): Promise<void> {
  const raw = readRequestBody(req);
  const eventVisibilityRaw = raw.eventVisibility;
  const role = await ManagementAdminRoleService.create({
    name: readRequiredString(raw, 'name').trim(),
    adminsCrud: readOptionalNumber(raw, 'adminsCrud') ?? 0,
    usersCrud: readOptionalNumber(raw, 'usersCrud') ?? 0,
    bucketsCrud: readOptionalNumber(raw, 'bucketsCrud') ?? 0,
    bucketMessagesCrud: readOptionalNumber(raw, 'bucketMessagesCrud') ?? 0,
    bucketAdminsCrud: readOptionalNumber(raw, 'bucketAdminsCrud') ?? 0,
    billingPricesCrud: readOptionalNumber(raw, 'billingPricesCrud') ?? 0,
    eventVisibility: isEventVisibility(eventVisibilityRaw) ? eventVisibilityRaw : 'all_admins',
  });
  res.status(201).json({ role: customRoleToJson(role) });
}

export async function updateManagementAdminRole(req: Request, res: Response): Promise<void> {
  const roleId = readParam(req, 'roleId');
  const existing = await ManagementAdminRoleService.findById(roleId);
  if (existing === null) {
    res.status(404).json({ message: 'Role not found' });
    return;
  }
  const raw = readRequestBody(req);
  const updates: {
    name?: string;
    adminsCrud?: number;
    usersCrud?: number;
    bucketsCrud?: number;
    bucketMessagesCrud?: number;
    bucketAdminsCrud?: number;
    billingPricesCrud?: number;
    eventVisibility?: 'own' | 'all_admins' | 'all';
  } = {};
  const name = readOptionalString(raw, 'name');
  if (name !== undefined) updates.name = name.trim();
  const adminsCrud = readOptionalNumber(raw, 'adminsCrud');
  if (adminsCrud !== undefined) updates.adminsCrud = adminsCrud;
  const usersCrud = readOptionalNumber(raw, 'usersCrud');
  if (usersCrud !== undefined) updates.usersCrud = usersCrud;
  const bucketsCrud = readOptionalNumber(raw, 'bucketsCrud');
  if (bucketsCrud !== undefined) updates.bucketsCrud = bucketsCrud;
  const bucketMessagesCrud = readOptionalNumber(raw, 'bucketMessagesCrud');
  if (bucketMessagesCrud !== undefined) updates.bucketMessagesCrud = bucketMessagesCrud;
  const bucketAdminsCrud = readOptionalNumber(raw, 'bucketAdminsCrud');
  if (bucketAdminsCrud !== undefined) updates.bucketAdminsCrud = bucketAdminsCrud;
  const billingPricesCrud = readOptionalNumber(raw, 'billingPricesCrud');
  if (billingPricesCrud !== undefined) updates.billingPricesCrud = billingPricesCrud;
  if (isEventVisibility(raw.eventVisibility)) updates.eventVisibility = raw.eventVisibility;
  if (Object.keys(updates).length > 0) {
    await ManagementAdminRoleService.update(roleId, updates);
  }
  const updated = await ManagementAdminRoleService.findById(roleId);
  if (updated === null) {
    res.status(500).json({ message: 'Failed to load updated role' });
    return;
  }
  res.status(200).json({ role: customRoleToJson(updated) });
}

export async function deleteManagementAdminRole(req: Request, res: Response): Promise<void> {
  const roleId = readParam(req, 'roleId');
  const existing = await ManagementAdminRoleService.findById(roleId);
  if (existing === null) {
    res.status(404).json({ message: 'Role not found' });
    return;
  }
  await ManagementAdminRoleService.delete(roleId);
  res.status(204).send();
}

export async function resolveManagementAdminRole(roleId: string): Promise<{
  adminsCrud: number;
  usersCrud: number;
  bucketsCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud: number;
  billingPricesCrud: number;
  eventVisibility: 'own' | 'all_admins' | 'all';
} | null> {
  const predefined = getPredefinedManagementAdminRoleById(roleId);
  if (predefined !== undefined) {
    return {
      adminsCrud: predefined.adminsCrud,
      usersCrud: predefined.usersCrud,
      bucketsCrud: predefined.bucketsCrud,
      bucketMessagesCrud: predefined.bucketMessagesCrud,
      bucketAdminsCrud: predefined.bucketAdminsCrud,
      billingPricesCrud: predefined.billingPricesCrud,
      eventVisibility: predefined.eventVisibility,
    };
  }
  const custom = await ManagementAdminRoleService.findById(roleId);
  if (custom === null) return null;
  return {
    adminsCrud: custom.adminsCrud,
    usersCrud: custom.usersCrud,
    bucketsCrud: custom.bucketsCrud,
    bucketMessagesCrud: custom.bucketMessagesCrud,
    bucketAdminsCrud: custom.bucketAdminsCrud,
    billingPricesCrud: custom.billingPricesCrud,
    eventVisibility: custom.eventVisibility,
  };
}
