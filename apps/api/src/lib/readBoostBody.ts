import type { Request } from 'express';

import { MBRSS_V1_ACTION_VALUES } from '@metaboost/helpers';

import type { CreateMbrssV1BoostBody } from '../schemas/mbrssV1.js';
import type { CreateMbV1BoostBody } from '../schemas/mbV1.js';
import {
  readOptionalNullableString,
  readOptionalNumber,
  readOptionalString,
  readRequestBody,
  readRequiredString,
} from './requestFields.js';

function isBoostAction(value: string): value is CreateMbV1BoostBody['action'] {
  return MBRSS_V1_ACTION_VALUES.some((action) => action === value);
}

function readSharedBoostFields(req: Request): {
  currency: string;
  amount: number;
  amount_unit: string;
  action: CreateMbV1BoostBody['action'];
  app_name: string;
  app_version?: string;
  sender_name?: string;
  sender_guid: string;
  message?: string | null;
  time_position?: number;
} | null {
  const raw = readRequestBody(req);
  const amount = readOptionalNumber(raw, 'amount');
  const actionRaw = readRequiredString(raw, 'action');
  if (amount === undefined || !isBoostAction(actionRaw)) {
    return null;
  }
  const body: {
    currency: string;
    amount: number;
    amount_unit: string;
    action: CreateMbV1BoostBody['action'];
    app_name: string;
    app_version?: string;
    sender_name?: string;
    sender_guid: string;
    message?: string | null;
    time_position?: number;
  } = {
    currency: readRequiredString(raw, 'currency'),
    amount,
    amount_unit: readRequiredString(raw, 'amount_unit'),
    action: actionRaw,
    app_name: readRequiredString(raw, 'app_name'),
    sender_guid: readRequiredString(raw, 'sender_guid'),
  };
  const appVersion = readOptionalString(raw, 'app_version');
  if (appVersion !== undefined) {
    body.app_version = appVersion;
  }
  const senderName = readOptionalString(raw, 'sender_name');
  if (senderName !== undefined) {
    body.sender_name = senderName;
  }
  const message = readOptionalNullableString(raw, 'message');
  if (message !== undefined) {
    body.message = message;
  }
  const timePosition = readOptionalNumber(raw, 'time_position');
  if (timePosition !== undefined) {
    body.time_position = timePosition;
  }
  return body;
}

export function readMbV1BoostBody(req: Request): CreateMbV1BoostBody | null {
  return readSharedBoostFields(req);
}

export function readMbrssV1BoostBody(req: Request): CreateMbrssV1BoostBody | null {
  const shared = readSharedBoostFields(req);
  if (shared === null) {
    return null;
  }
  const raw = readRequestBody(req);
  const body: CreateMbrssV1BoostBody = {
    ...shared,
    feed_guid: readRequiredString(raw, 'feed_guid'),
    feed_title: readRequiredString(raw, 'feed_title'),
  };
  const podcastIndexFeedId = readOptionalNumber(raw, 'podcast_index_feed_id');
  if (podcastIndexFeedId !== undefined) {
    body.podcast_index_feed_id = podcastIndexFeedId;
  }
  const itemGuid = readOptionalString(raw, 'item_guid');
  if (itemGuid !== undefined) {
    body.item_guid = itemGuid;
  }
  const itemTitle = readOptionalString(raw, 'item_title');
  if (itemTitle !== undefined) {
    body.item_title = itemTitle;
  }
  return body;
}
