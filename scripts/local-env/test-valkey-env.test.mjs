import assert from 'node:assert/strict';
import test from 'node:test';

import { clearAmbientManagementApiValkeyEnv } from '../../apps/management-api/src/test/isolateValkeyEnv.ts';

test('management-api test env clears ambient KEYVALDB_* and Valkey rate-limit flag', () => {
  const env = {
    KEYVALDB_HOST: 'metaboost_local_valkey',
    KEYVALDB_PORT: '6379',
    KEYVALDB_PASSWORD: 'test-secret',
    KEYVALDB_DB: '6',
    KEYVALDB_FUTURE_OPTION: 'leaked',
    MANAGEMENT_API_AUTH_RATE_LIMIT_USE_KEYVALDB: 'true',
    TEST_KEYVALDB_HOST: 'metaboost_local_valkey',
    DB_HOST: 'localhost',
    KEEP_ME: '1',
  };

  clearAmbientManagementApiValkeyEnv(env);

  assert.deepEqual(env, {
    TEST_KEYVALDB_HOST: 'metaboost_local_valkey',
    DB_HOST: 'localhost',
    KEEP_ME: '1',
  });
});

test('management-api test env cleanup defaults to process.env', () => {
  const originalEnv = { ...process.env };
  try {
    process.env.KEYVALDB_HOST = 'ambient-valkey';
    process.env.KEYVALDB_PORT = '6379';
    process.env.MANAGEMENT_API_AUTH_RATE_LIMIT_USE_KEYVALDB = 'true';
    process.env.KEEP_ME = '1';

    clearAmbientManagementApiValkeyEnv();

    assert.equal(process.env.KEYVALDB_HOST, undefined);
    assert.equal(process.env.KEYVALDB_PORT, undefined);
    assert.equal(process.env.MANAGEMENT_API_AUTH_RATE_LIMIT_USE_KEYVALDB, undefined);
    assert.equal(process.env.KEEP_ME, '1');
  } finally {
    process.env = originalEnv;
  }
});
