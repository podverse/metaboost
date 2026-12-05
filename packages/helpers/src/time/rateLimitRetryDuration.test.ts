import { describe, expect, it } from 'vitest';

import { rateLimitRetryDuration } from './rateLimitRetryDuration.js';

describe('rateLimitRetryDuration', () => {
  it('returns undefined when the wait is absent, not finite, or not positive', () => {
    expect(rateLimitRetryDuration(undefined)).toBeUndefined();
    expect(rateLimitRetryDuration(null)).toBeUndefined();
    expect(rateLimitRetryDuration(NaN)).toBeUndefined();
    expect(rateLimitRetryDuration(Infinity)).toBeUndefined();
    expect(rateLimitRetryDuration(-Infinity)).toBeUndefined();
    expect(rateLimitRetryDuration(0)).toBeUndefined();
    expect(rateLimitRetryDuration(-1)).toBeUndefined();
  });

  it('returns seconds when the ceiled wait is under one minute', () => {
    expect(rateLimitRetryDuration(0.1)).toEqual({ unit: 'seconds', count: 1 });
    expect(rateLimitRetryDuration(1)).toEqual({ unit: 'seconds', count: 1 });
    expect(rateLimitRetryDuration(59)).toEqual({ unit: 'seconds', count: 59 });
  });

  it('returns minutes once the ceiled wait reaches one minute', () => {
    expect(rateLimitRetryDuration(59.1)).toEqual({ unit: 'minutes', count: 1 });
    expect(rateLimitRetryDuration(60)).toEqual({ unit: 'minutes', count: 1 });
    expect(rateLimitRetryDuration(61)).toEqual({ unit: 'minutes', count: 2 });
    expect(rateLimitRetryDuration(120)).toEqual({ unit: 'minutes', count: 2 });
    expect(rateLimitRetryDuration(120.1)).toEqual({ unit: 'minutes', count: 3 });
  });
});
