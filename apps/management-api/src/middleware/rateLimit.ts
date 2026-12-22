import type { RequestHandler } from 'express';
import type { Store } from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';

/**
 * Auth rate limit middleware for management-api. Strict applies to login; moderate applies to
 * POST /refresh, POST /logout, and POST /change-password.
 * Limits and key strategy are defined in @metaboost/helpers-backend-api.
 *
 * When **`MANAGEMENT_API_AUTH_RATE_LIMIT_USE_KEYVALDB`** is **`true`**, counters use Valkey (`KEYVALDB_*`)
 * via `rate-limit-redis` so multi-instance deployments share limits.
 */
import { parseEnvBooleanToken } from '@metaboost/helpers';
import {
  createModerateAuthRateLimiter,
  createStrictAuthRateLimiter,
} from '@metaboost/helpers-backend-api';
import { createValkeyRedisClient } from '@metaboost/helpers-valkey';

async function redisRateLimitCommand(
  redis: { call: (command: string, ...args: string[]) => Promise<unknown> },
  cmd: string,
  rest: string[]
): Promise<boolean | number | string | Array<boolean | number | string>> {
  const result: unknown = await redis.call(cmd, ...rest);
  if (typeof result === 'boolean' || typeof result === 'number' || typeof result === 'string') {
    return result;
  }
  if (Array.isArray(result)) {
    const items: Array<boolean | number | string> = [];
    for (const item of result) {
      if (typeof item === 'boolean' || typeof item === 'number' || typeof item === 'string') {
        items.push(item);
      } else {
        throw new Error('rate-limit-redis sendCommand: unexpected Redis reply item');
      }
    }
    return items;
  }
  throw new Error('rate-limit-redis sendCommand: unexpected Redis reply');
}

function resolveValkeyRateLimitStore(): Store | undefined {
  const raw = process.env.MANAGEMENT_API_AUTH_RATE_LIMIT_USE_KEYVALDB?.trim();
  if (raw === undefined || raw === '') {
    return undefined;
  }
  if (parseEnvBooleanToken(raw) !== true) {
    return undefined;
  }
  const redis = createValkeyRedisClient();
  return new RedisStore({
    prefix: 'rl:management-api:auth:',
    sendCommand: (...args: string[]) => {
      const [cmd, ...rest] = args;
      if (typeof cmd !== 'string' || cmd === '') {
        return Promise.reject(new Error('rate-limit-redis sendCommand: missing Redis command'));
      }
      return redisRateLimitCommand(redis, cmd, rest);
    },
  });
}

const sharedAuthRateLimitStore = resolveValkeyRateLimitStore();

export const loginRateLimiter: RequestHandler = createStrictAuthRateLimiter(
  sharedAuthRateLimitStore !== undefined ? { store: sharedAuthRateLimitStore } : {}
);

export const moderateAuthRateLimiter: RequestHandler = createModerateAuthRateLimiter(
  sharedAuthRateLimitStore !== undefined ? { store: sharedAuthRateLimitStore } : {}
);
