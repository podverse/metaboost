import fs from 'node:fs';
import path from 'node:path';

import { TEST_JWT_SECRET_API } from '@metaboost/helpers';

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
const localValkeyEnv = readLocalEnvFile('infra/config/local/valkey.env');

/**
 * Vitest setup: set test env before any module that reads process.env (config, orm) is loaded.
 * Uses a dedicated slot-scoped test database (DB_APP_NAME / TEST_DB_NAME) on the shared
 * metaboost_local_postgres (:5532) and metaboost_local_valkey (:6479) containers.
 * Non-empty test-specific env vars (TEST_DB_NAME, TEST_DB_HOST, TEST_DB_PORT,
 * TEST_KEYVALDB_*, VITEST_API_PORT, etc.) win over ambient dev values (DB_APP_NAME,
 * DB_HOST, DB_PORT, KEYVALDB_*, API_PORT), then local db.env/valkey.env fallbacks, then defaults.
 */
const testEnv: Record<string, string> = {
  NODE_ENV: 'test',
  API_PORT: firstNonEmpty(process.env.VITEST_API_PORT, process.env.API_PORT) ?? '3999',
  API_RELEASE: 'test-release',
  API_MESSAGES_TERMS_OF_SERVICE_URL: 'http://localhost:4002/terms',
  API_EXCHANGE_RATES_FIAT_BASE_CURRENCY: 'USD',
  API_EXCHANGE_RATES_FIAT_PROVIDER_URL: 'https://api.frankfurter.app/latest?from=USD',
  API_EXCHANGE_RATES_BTC_PROVIDER_URL:
    'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd',
  API_EXCHANGE_RATES_FETCH_ENABLED: 'true',
  API_RSS_FEED_FETCH_ENABLED: 'true',
  STANDARD_ENDPOINT_REGISTRY_URL:
    'https://raw.githubusercontent.com/v4v-io/metaboost-registry/main/registry/apps',
  API_EXCHANGE_RATES_CACHE_TTL_MS: '600000',
  API_PUBLIC_BASE_URL: 'https://example.invalid',
  RSS_PARSE_MIN_INTERVAL_MS: '600000',
  WEB_BRAND_NAME: 'metaboost-api-test',
  API_USER_AGENT: 'metaboost-api-test Bot Local/API/1',
  ACCOUNT_SIGNUP_MODE: 'admin_only_username',
  AUTH_JWT_SECRET: TEST_JWT_SECRET_API,
  API_SESSION_COOKIE_NAME: 'api_session',
  API_REFRESH_COOKIE_NAME: 'api_refresh',
  API_CORS_ORIGINS: 'http://localhost:4002',
  API_JWT_ACCESS_EXPIRATION: '900',
  API_JWT_REFRESH_EXPIRATION: '604800',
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
  KEYVALDB_HOST:
    firstNonEmpty(process.env.TEST_KEYVALDB_HOST, process.env.KEYVALDB_HOST) ?? 'localhost',
  KEYVALDB_PORT: firstNonEmpty(process.env.TEST_KEYVALDB_PORT, process.env.KEYVALDB_PORT) ?? '6479',
  KEYVALDB_DB: firstNonEmpty(process.env.TEST_KEYVALDB_DB, process.env.KEYVALDB_DB) ?? '1',
  KEYVALDB_PASSWORD:
    firstNonEmpty(process.env.KEYVALDB_PASSWORD, localValkeyEnv.KEYVALDB_PASSWORD) ?? 'test',
};

for (const [key, value] of Object.entries(testEnv)) {
  process.env[key] = value;
}
