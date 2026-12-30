import fs from 'node:fs';
import path from 'node:path';

import { TEST_JWT_SECRET_MANAGEMENT_API } from '@metaboost/helpers';

import { clearAmbientManagementApiValkeyEnv } from './isolateValkeyEnv.js';

function firstNonEmpty(...values: Array<string | undefined>): string | undefined {
  for (const value of values) {
    if (value !== undefined && value.trim() !== '') return value;
  }
  return undefined;
}

function readLocalEnvFile(relPath: string): Record<string, string> {
  const repoRoot = path.resolve(import.meta.dirname, '../../../..');
  const filePath = path.join(repoRoot, relPath);
  if (!fs.existsSync(filePath)) return {};
  const out: Record<string, string> = {};
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

const localDbEnv = readLocalEnvFile('infra/config/local/db.env');

/**
 * Vitest setup: set test env before any module that reads process.env is loaded.
 * Uses slot-scoped test databases (main and management) on the shared metaboost_local_postgres (:5532).
 * Non-empty test-specific env vars (TEST_DB_NAME, TEST_DB_HOST, TEST_DB_PORT,
 * TEST_MANAGEMENT_DB_NAME, VITEST_MANAGEMENT_API_PORT, etc.) win over ambient dev values
 * (DB_APP_NAME, DB_HOST, DB_PORT, DB_MANAGEMENT_NAME, MANAGEMENT_API_PORT), then local
 * db.env fallbacks, then defaults. Ambient KEYVALDB_* and Valkey rate-limit flags are cleared
 * because management-api tests do not exercise Valkey and /health/ready should skip it.
 */
clearAmbientManagementApiValkeyEnv();

const testEnv: Record<string, string> = {
  NODE_ENV: 'test',
  ACCOUNT_SIGNUP_MODE: 'admin_only_username',
  MANAGEMENT_API_PORT:
    firstNonEmpty(process.env.VITEST_MANAGEMENT_API_PORT, process.env.MANAGEMENT_API_PORT) ??
    '4199',
  MANAGEMENT_API_RELEASE: 'test-release',
  MANAGEMENT_API_USER_AGENT: 'metaboost-management-api-test Bot Local/Management-API/1',
  AUTH_JWT_SECRET: TEST_JWT_SECRET_MANAGEMENT_API,
  MANAGEMENT_API_SESSION_COOKIE_NAME: 'management_api_session',
  MANAGEMENT_API_REFRESH_COOKIE_NAME: 'management_api_refresh',
  MANAGEMENT_API_JWT_ACCESS_EXPIRATION: '900',
  MANAGEMENT_API_JWT_REFRESH_EXPIRATION: '604800',
  MANAGEMENT_API_USER_INVITATION_EXPIRATION: '86400',
  STANDARD_ENDPOINT_REGISTRY_URL:
    'https://raw.githubusercontent.com/v4v-io/metaboost-registry/main/registry/apps',
  DB_MANAGEMENT_NAME:
    firstNonEmpty(process.env.TEST_MANAGEMENT_DB_NAME, process.env.DB_MANAGEMENT_NAME) ??
    'metaboost_management_test',
  DB_MANAGEMENT_READ_WRITE_USER:
    firstNonEmpty(
      process.env.DB_MANAGEMENT_READ_WRITE_USER,
      localDbEnv.DB_MANAGEMENT_READ_WRITE_USER
    ) ?? 'metaboost_management_read_write',
  DB_MANAGEMENT_READ_WRITE_PASSWORD:
    firstNonEmpty(
      process.env.DB_MANAGEMENT_READ_WRITE_PASSWORD,
      localDbEnv.DB_MANAGEMENT_READ_WRITE_PASSWORD
    ) ?? 'test',
  DB_HOST: firstNonEmpty(process.env.TEST_DB_HOST, process.env.DB_HOST) ?? 'localhost',
  DB_PORT: firstNonEmpty(process.env.TEST_DB_PORT, process.env.DB_PORT) ?? '5532',
  DB_APP_NAME:
    firstNonEmpty(process.env.TEST_DB_NAME, process.env.DB_APP_NAME) ?? 'metaboost_app_test',
  DB_APP_READ_USER:
    firstNonEmpty(process.env.DB_APP_READ_USER, localDbEnv.DB_APP_READ_USER) ??
    'metaboost_app_read',
  DB_APP_READ_PASSWORD:
    firstNonEmpty(process.env.DB_APP_READ_PASSWORD, localDbEnv.DB_APP_READ_PASSWORD) ?? 'test',
  DB_APP_READ_WRITE_USER:
    firstNonEmpty(process.env.DB_APP_READ_WRITE_USER, localDbEnv.DB_APP_READ_WRITE_USER) ??
    'metaboost_app_read_write',
  DB_APP_READ_WRITE_PASSWORD:
    firstNonEmpty(process.env.DB_APP_READ_WRITE_PASSWORD, localDbEnv.DB_APP_READ_WRITE_PASSWORD) ??
    'test',
};

for (const [key, value] of Object.entries(testEnv)) {
  process.env[key] = value;
}

declare global {
  var __MANAGEMENT_API_TEST_DIAGNOSTICS_INSTALLED__: boolean | undefined;
}

if (!globalThis.__MANAGEMENT_API_TEST_DIAGNOSTICS_INSTALLED__) {
  globalThis.__MANAGEMENT_API_TEST_DIAGNOSTICS_INSTALLED__ = true;

  process.on('unhandledRejection', (reason) => {
    console.error('[management-api test] unhandledRejection:', reason);
  });

  process.on('uncaughtException', (error) => {
    console.error('[management-api test] uncaughtException:', error);
  });
}
