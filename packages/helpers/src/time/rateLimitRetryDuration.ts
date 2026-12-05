import { SECONDS_PER_MINUTE } from './constants.js';

/**
 * Unit and count for a rate-limit wait sentence. Undefined when the wait is absent, not finite,
 * or not positive.
 */
export type RateLimitRetryDuration = {
  unit: 'minutes' | 'seconds';
  count: number;
};

export function rateLimitRetryDuration(
  retryAfterSeconds: number | null | undefined
): RateLimitRetryDuration | undefined {
  if (
    retryAfterSeconds === undefined ||
    retryAfterSeconds === null ||
    !Number.isFinite(retryAfterSeconds) ||
    retryAfterSeconds <= 0
  ) {
    return undefined;
  }
  const secs = Math.ceil(retryAfterSeconds);
  if (secs >= SECONDS_PER_MINUTE) {
    return { unit: 'minutes', count: Math.ceil(secs / SECONDS_PER_MINUTE) };
  }
  return { unit: 'seconds', count: secs };
}
