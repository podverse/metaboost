import { describe, expect, it } from 'vitest';

import { parseValkeyConnectionFromEnv } from './env.js';

describe('parseValkeyConnectionFromEnv', () => {
  it('uses defaults and treats empty password as undefined', () => {
    const env: NodeJS.ProcessEnv = {
      KEYVALDB_HOST: undefined,
      KEYVALDB_PORT: undefined,
      KEYVALDB_PASSWORD: '',
      KEYVALDB_DB: undefined,
    };

    const result = parseValkeyConnectionFromEnv(env);
    expect(result.host).toBe('localhost');
    expect(result.port).toBe(6379);
    expect(result.password).toBeUndefined();
    expect(result.db).toBe(0);
  });

  it('parses host, port, password, and db when set', () => {
    const env: NodeJS.ProcessEnv = {
      KEYVALDB_HOST: 'valkey.internal',
      KEYVALDB_PORT: '6380',
      KEYVALDB_PASSWORD: 'secret',
      KEYVALDB_DB: '3',
    };

    expect(parseValkeyConnectionFromEnv(env)).toEqual({
      host: 'valkey.internal',
      port: 6380,
      password: 'secret',
      db: 3,
    });
  });

  it('falls back to db 0 for empty or invalid KEYVALDB_DB values', () => {
    expect(parseValkeyConnectionFromEnv({ KEYVALDB_DB: '' }).db).toBe(0);
    expect(parseValkeyConnectionFromEnv({ KEYVALDB_DB: '-1' }).db).toBe(0);
    expect(parseValkeyConnectionFromEnv({ KEYVALDB_DB: 'not-a-number' }).db).toBe(0);
  });
});
