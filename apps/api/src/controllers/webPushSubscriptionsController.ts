import type { Request, Response } from 'express';

import type { WebPushSubscriptionDto } from '@metaboost/helpers-requests';
import type { UserWebPushSubscription } from '@metaboost/orm';
import { UserWebPushSubscriptionService } from '@metaboost/orm';

import {
  readNestedRecord,
  readOptionalNullableString,
  readOptionalString,
  readRequestBody,
  readRequiredString,
} from '../lib/requestFields.js';
import { assertPublicHttpsUrl, PublicEndpointUrlError } from '../lib/rss-safe-fetch.js';
import { requireUser } from '../middleware/auth.js';

async function ensureAllowedEndpoint(res: Response, endpoint: string): Promise<boolean> {
  try {
    await assertPublicHttpsUrl(endpoint);
    return true;
  } catch (err) {
    if (err instanceof PublicEndpointUrlError) {
      res.status(400).json({ message: 'Endpoint URL is not allowed' });
      return false;
    }
    throw err;
  }
}

function subscriptionToJson(row: UserWebPushSubscription): WebPushSubscriptionDto {
  return {
    id: row.id,
    endpoint: row.endpoint,
    locale: row.locale,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listWebPushSubscriptions(req: Request, res: Response): Promise<void> {
  const user = requireUser(req, res);
  if (user === null) {
    return;
  }
  const rows = await UserWebPushSubscriptionService.listByUser(user.id);
  res.status(200).json({ subscriptions: rows.map(subscriptionToJson) });
}

export async function upsertWebPushSubscription(req: Request, res: Response): Promise<void> {
  const user = requireUser(req, res);
  if (user === null) {
    return;
  }
  const raw = readRequestBody(req);
  const endpoint = readRequiredString(raw, 'endpoint');
  const keys = readNestedRecord(raw, 'keys');
  if (keys === undefined) {
    res.status(400).json({ message: 'keys are required' });
    return;
  }
  if (!(await ensureAllowedEndpoint(res, endpoint))) {
    return;
  }
  const row = await UserWebPushSubscriptionService.upsert({
    userId: user.id,
    endpoint,
    keyP256dh: readRequiredString(keys, 'p256dh'),
    keyAuth: readRequiredString(keys, 'auth'),
    locale: readOptionalNullableString(raw, 'locale') ?? null,
  });
  res.status(200).json({ subscription: subscriptionToJson(row) });
}

export async function updateWebPushSubscription(req: Request, res: Response): Promise<void> {
  const user = requireUser(req, res);
  if (user === null) {
    return;
  }
  const subscriptionIdParam = req.params.subscriptionId;
  if (typeof subscriptionIdParam !== 'string') {
    res.status(400).json({ message: 'Invalid subscription id' });
    return;
  }
  const subscriptionId = subscriptionIdParam;
  const raw = readRequestBody(req);
  const patch: {
    endpoint?: string;
    keyP256dh?: string;
    keyAuth?: string;
    locale?: string | null;
  } = {};
  const endpoint = readOptionalString(raw, 'endpoint');
  if (endpoint !== undefined) {
    if (!(await ensureAllowedEndpoint(res, endpoint))) {
      return;
    }
    patch.endpoint = endpoint;
  }
  const keys = readNestedRecord(raw, 'keys');
  if (keys !== undefined) {
    patch.keyP256dh = readRequiredString(keys, 'p256dh');
    patch.keyAuth = readRequiredString(keys, 'auth');
  }
  const locale = readOptionalNullableString(raw, 'locale');
  if (locale !== undefined) {
    patch.locale = locale === '' ? null : locale;
  }
  const row = await UserWebPushSubscriptionService.updateForUser(subscriptionId, user.id, patch);
  if (row === null) {
    res.status(404).json({ message: 'Subscription not found' });
    return;
  }
  res.status(200).json({ subscription: subscriptionToJson(row) });
}

export async function deleteWebPushSubscription(req: Request, res: Response): Promise<void> {
  const user = requireUser(req, res);
  if (user === null) {
    return;
  }
  const subscriptionIdParam = req.params.subscriptionId;
  if (typeof subscriptionIdParam !== 'string') {
    res.status(400).json({ message: 'Invalid subscription id' });
    return;
  }
  const subscriptionId = subscriptionIdParam;
  const ok = await UserWebPushSubscriptionService.delete(subscriptionId, user.id);
  if (!ok) {
    res.status(404).json({ message: 'Subscription not found' });
    return;
  }
  res.status(204).send();
}
