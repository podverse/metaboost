import type { EntityManager } from 'typeorm';

import type { BillingDomainEventType } from '@metaboost/helpers';

import { appDataSourceReadWrite } from '../data-source.js';
import { BillingDomainEvent } from '../entities/BillingDomainEvent.js';
import { isPgUniqueViolation } from '../lib/pgError.js';

export class BillingDomainEventLogService {
  async append(params: {
    eventType: BillingDomainEventType;
    userId: string;
    idempotencyKey?: string | null;
    payload?: Record<string, unknown>;
    manager?: EntityManager;
  }): Promise<void> {
    const manager = params.manager ?? appDataSourceReadWrite.manager;
    const repo = manager.getRepository(BillingDomainEvent);
    try {
      await repo.save(
        repo.create({
          eventType: params.eventType,
          userId: params.userId,
          idempotencyKey: params.idempotencyKey ?? null,
          payload: params.payload ?? {},
        })
      );
    } catch (error) {
      if (
        isPgUniqueViolation(error) &&
        params.idempotencyKey !== null &&
        params.idempotencyKey !== undefined
      ) {
        return;
      }
      throw error;
    }
  }
}
