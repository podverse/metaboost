import type { UserWithRelations } from '@metaboost/orm';

import { isRecord } from './requestFields.js';

export function isUserWithRelations(value: unknown): value is UserWithRelations {
  if (!isRecord(value)) {
    return false;
  }
  return typeof value.id === 'string' && isRecord(value.credentials);
}
