import { describe, expect, it } from 'vitest';

import { isRecord, readOptionalStringArray, readRequiredString } from './requestFields.js';

describe('requestFields', () => {
  it('rejects arrays as records and reads string fields', () => {
    expect(isRecord([])).toBe(false);
    expect(isRecord({ email: 'a@example.com' })).toBe(true);
    expect(readRequiredString({ email: 'a@example.com' }, 'email')).toBe('a@example.com');
    expect(readRequiredString({ email: 1 }, 'email')).toBe('');
  });

  it('returns undefined when a string array contains a non-string', () => {
    expect(readOptionalStringArray({ ids: ['a', 'b'] }, 'ids')).toEqual(['a', 'b']);
    expect(readOptionalStringArray({ ids: ['a', 1] }, 'ids')).toBeUndefined();
  });
});
