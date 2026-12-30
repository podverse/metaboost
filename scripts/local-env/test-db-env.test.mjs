import assert from 'node:assert/strict';
import test from 'node:test';

import { resolveTestEnv as resolveApiTestEnv } from '../../apps/api/src/test/global-setup.mjs';
import { resolveTestEnv as resolveManagementTestEnv } from '../../apps/management-api/src/test/global-setup.mjs';

test('api global-setup resolves slot test DB host/port/name over ambient dev values', () => {
  const resolved = resolveApiTestEnv(
    {
      DB_APP_NAME: 'metaboost_app_s3',
      TEST_DB_NAME: 'metaboost_app_test_s3',
      DB_HOST: 'dev-postgres',
      TEST_DB_HOST: 'test-postgres',
      DB_PORT: '5432',
      TEST_DB_PORT: '5632',
      DB_APP_READ_USER: 'dev-read',
      DB_APP_READ_PASSWORD: '',
      DB_APP_READ_WRITE_USER: '',
      DB_APP_READ_WRITE_PASSWORD: '',
    },
    {
      DB_APP_READ_USER: 'local-read',
      DB_APP_READ_PASSWORD: 'local-read-pass',
      DB_APP_READ_WRITE_USER: 'local-rw',
      DB_APP_READ_WRITE_PASSWORD: 'local-rw-pass',
    }
  );

  assert.deepEqual(resolved, {
    DB_HOST: 'test-postgres',
    DB_PORT: '5632',
    DB_APP_NAME: 'metaboost_app_test_s3',
    DB_APP_READ_USER: 'dev-read',
    DB_APP_READ_PASSWORD: 'local-read-pass',
    DB_APP_READ_WRITE_USER: 'local-rw',
    DB_APP_READ_WRITE_PASSWORD: 'local-rw-pass',
  });
});

test('api global-setup ignores empty TEST_DB_NAME and uses fallbacks/defaults', () => {
  const fallback = resolveApiTestEnv(
    {
      TEST_DB_NAME: ' ',
      DB_APP_NAME: 'metaboost_app_s3',
      TEST_DB_PORT: '',
      DB_PORT: '5432',
      DB_HOST: '',
    },
    {}
  );

  assert.equal(fallback.DB_APP_NAME, 'metaboost_app_s3');
  assert.equal(fallback.DB_PORT, '5432');
  assert.equal(fallback.DB_HOST, 'localhost');

  assert.deepEqual(resolveApiTestEnv({}, {}), {
    DB_HOST: 'localhost',
    DB_PORT: '5532',
    DB_APP_NAME: 'metaboost_app_test',
    DB_APP_READ_USER: 'metaboost_app_read',
    DB_APP_READ_PASSWORD: 'test',
    DB_APP_READ_WRITE_USER: 'metaboost_app_read_write',
    DB_APP_READ_WRITE_PASSWORD: 'test',
  });
});

test('management global-setup prefers both slot test DB names over ambient dev values', () => {
  const resolved = resolveManagementTestEnv(
    {
      DB_APP_NAME: 'metaboost_app_s3',
      TEST_DB_NAME: 'metaboost_app_test_s3',
      DB_MANAGEMENT_NAME: 'metaboost_management_s3',
      TEST_MANAGEMENT_DB_NAME: 'metaboost_management_test_s3',
      DB_HOST: 'dev-postgres',
      TEST_DB_HOST: 'test-postgres',
      DB_PORT: '5432',
      TEST_DB_PORT: '5632',
      DB_APP_READ_USER: '',
      DB_APP_READ_PASSWORD: '',
      DB_APP_READ_WRITE_USER: 'dev-app-rw',
      DB_APP_READ_WRITE_PASSWORD: '',
      DB_MANAGEMENT_READ_WRITE_USER: 'dev-management-rw',
      DB_MANAGEMENT_READ_WRITE_PASSWORD: '',
    },
    {
      DB_APP_READ_USER: 'local-app-read',
      DB_APP_READ_PASSWORD: 'local-app-read-pass',
      DB_APP_READ_WRITE_USER: 'local-app-rw',
      DB_APP_READ_WRITE_PASSWORD: 'local-app-rw-pass',
      DB_MANAGEMENT_READ_WRITE_USER: 'local-management-rw',
      DB_MANAGEMENT_READ_WRITE_PASSWORD: 'local-management-rw-pass',
    }
  );

  assert.deepEqual(resolved, {
    DB_HOST: 'test-postgres',
    DB_PORT: '5632',
    DB_APP_NAME: 'metaboost_app_test_s3',
    DB_APP_READ_USER: 'local-app-read',
    DB_APP_READ_PASSWORD: 'local-app-read-pass',
    DB_APP_READ_WRITE_USER: 'dev-app-rw',
    DB_APP_READ_WRITE_PASSWORD: 'local-app-rw-pass',
    DB_MANAGEMENT_NAME: 'metaboost_management_test_s3',
    DB_MANAGEMENT_READ_WRITE_USER: 'dev-management-rw',
    DB_MANAGEMENT_READ_WRITE_PASSWORD: 'local-management-rw-pass',
  });
});

test('management global-setup ignores empty test DB names and uses fallbacks/defaults', () => {
  const fallback = resolveManagementTestEnv(
    {
      TEST_DB_NAME: '',
      DB_APP_NAME: 'metaboost_app_s3',
      TEST_MANAGEMENT_DB_NAME: ' ',
      DB_MANAGEMENT_NAME: 'metaboost_management_s3',
      TEST_DB_PORT: '',
      DB_PORT: '5432',
    },
    {}
  );

  assert.equal(fallback.DB_APP_NAME, 'metaboost_app_s3');
  assert.equal(fallback.DB_MANAGEMENT_NAME, 'metaboost_management_s3');
  assert.equal(fallback.DB_PORT, '5432');

  assert.deepEqual(resolveManagementTestEnv({}, {}), {
    DB_HOST: 'localhost',
    DB_PORT: '5532',
    DB_APP_NAME: 'metaboost_app_test',
    DB_APP_READ_USER: 'metaboost_app_read',
    DB_APP_READ_PASSWORD: 'test',
    DB_APP_READ_WRITE_USER: 'metaboost_app_read_write',
    DB_APP_READ_WRITE_PASSWORD: 'test',
    DB_MANAGEMENT_NAME: 'metaboost_management_test',
    DB_MANAGEMENT_READ_WRITE_USER: 'metaboost_management_read_write',
    DB_MANAGEMENT_READ_WRITE_PASSWORD: 'test',
  });
});
