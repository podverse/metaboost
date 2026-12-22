import { randomBytes } from 'crypto';
import type { Request, Response } from 'express';

import {
  BUCKET_ADMIN_INVITATION_EXPIRY_DAYS,
  BUCKET_ADMIN_INVITATION_TOKEN_BYTES,
  CRUD_BITS,
} from '@metaboost/helpers';
import { BucketAdminInvitationService } from '@metaboost/orm';

import { normalizeBucketMessageCrud } from '../lib/bucket-admin-permissions.js';
import { getBucketResolved } from '../lib/bucket-context.js';
import { readOptionalNumber, readParam, readRequestBody } from '../lib/requestFields.js';

const ADMIN_CRUD_READ = CRUD_BITS.read;

function generateInvitationToken(): string {
  return randomBytes(BUCKET_ADMIN_INVITATION_TOKEN_BYTES).toString('base64url');
}

function invitationToJson(inv: {
  id: string;
  token: string;
  bucketCrud: number;
  bucketMessagesCrud: number;
  bucketAdminsCrud: number;
  status: string;
  expiresAt: Date;
}) {
  return {
    id: inv.id,
    token: inv.token,
    bucketCrud: inv.bucketCrud,
    bucketMessagesCrud: inv.bucketMessagesCrud,
    bucketAdminsCrud: inv.bucketAdminsCrud,
    status: inv.status,
    expiresAt: inv.expiresAt.toISOString(),
  };
}

export async function createBucketAdminInvitation(req: Request, res: Response): Promise<void> {
  const resolved = await getBucketResolved(req, res, {
    requireRoot: true,
    requireRootMessage: 'Admin invitations are managed on the root bucket only.',
  });
  if (resolved === null) return;
  const { effectiveBucket } = resolved;
  const raw = readRequestBody(req);
  const token = generateInvitationToken();
  const expiresAt = new Date(
    Date.now() + BUCKET_ADMIN_INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  );
  const bucketAdminsCrud =
    (readOptionalNumber(raw, 'bucketAdminsCrud') ?? ADMIN_CRUD_READ) | ADMIN_CRUD_READ;
  const { bucketCrud, bucketMessagesCrud } = normalizeBucketMessageCrud(
    readOptionalNumber(raw, 'bucketCrud') ?? 0,
    readOptionalNumber(raw, 'bucketMessagesCrud') ?? 0
  );
  const inv = await BucketAdminInvitationService.create({
    bucketId: effectiveBucket.id,
    token,
    bucketCrud,
    bucketMessagesCrud,
    bucketAdminsCrud,
    expiresAt,
  });
  res.status(201).json({
    invitation: {
      id: inv.id,
      token: inv.token,
      bucketCrud: inv.bucketCrud,
      bucketMessagesCrud: inv.bucketMessagesCrud,
      bucketAdminsCrud: inv.bucketAdminsCrud,
      status: inv.status,
      expiresAt: inv.expiresAt.toISOString(),
    },
  });
}

export async function listBucketAdminInvitations(req: Request, res: Response): Promise<void> {
  const resolved = await getBucketResolved(req, res);
  if (resolved === null) return;
  const { effectiveBucket } = resolved;
  const list = await BucketAdminInvitationService.findByBucketIdPending(effectiveBucket.id);
  res.status(200).json({
    invitations: list.map((inv) => invitationToJson(inv)),
  });
}

export async function deleteBucketAdminInvitation(req: Request, res: Response): Promise<void> {
  const invitationId = readParam(req, 'invitationId');
  const resolved = await getBucketResolved(req, res, {
    requireRoot: true,
    requireRootMessage: 'Admin invitations are managed on the root bucket only.',
  });
  if (resolved === null) return;
  const { effectiveBucket } = resolved;
  const list = await BucketAdminInvitationService.findByBucketIdPending(effectiveBucket.id);
  const inv = list.find((i) => i.id === invitationId);
  if (inv === undefined) {
    res.status(404).json({ message: 'Invitation not found or not pending' });
    return;
  }
  await BucketAdminInvitationService.remove(invitationId);
  res.status(204).send();
}
