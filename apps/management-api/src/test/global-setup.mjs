/**
 * Vitest globalSetup: truncate management and main app tables so each test run starts clean.
 * Runs once before any test file; does not load setup.ts—defaults must match make test_db_init and setup.ts.
 * Requires both management and main slot test DBs to exist and be initialized.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

function firstNonEmpty(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim() !== '') return value;
  }
  return undefined;
}

function readLocalEnvFile(relPath) {
  const filePath = path.join(REPO_ROOT, relPath);
  if (!fs.existsSync(filePath)) return {};
  const out = {};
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

/**
 * Resolve both test DB connections deterministically: non-empty test-specific values always win
 * over ambient dev values (for example DB_APP_NAME/DB_MANAGEMENT_NAME from app .env files),
 * then local db.env fallbacks and hard-coded defaults.
 */
export function resolveTestEnv(env = process.env, localDbEnv = {}) {
  const host = firstNonEmpty(env.TEST_DB_HOST, env.DB_HOST) ?? 'localhost';
  const port = firstNonEmpty(env.TEST_DB_PORT, env.DB_PORT) ?? '5532';
  return {
    DB_HOST: host,
    DB_PORT: port,
    DB_APP_NAME: firstNonEmpty(env.TEST_DB_NAME, env.DB_APP_NAME) ?? 'metaboost_app_test',
    DB_APP_READ_USER:
      firstNonEmpty(env.DB_APP_READ_USER, localDbEnv.DB_APP_READ_USER) ?? 'metaboost_app_read',
    DB_APP_READ_PASSWORD:
      firstNonEmpty(env.DB_APP_READ_PASSWORD, localDbEnv.DB_APP_READ_PASSWORD) ?? 'test',
    DB_APP_READ_WRITE_USER:
      firstNonEmpty(env.DB_APP_READ_WRITE_USER, localDbEnv.DB_APP_READ_WRITE_USER) ??
      'metaboost_app_read_write',
    DB_APP_READ_WRITE_PASSWORD:
      firstNonEmpty(env.DB_APP_READ_WRITE_PASSWORD, localDbEnv.DB_APP_READ_WRITE_PASSWORD) ??
      'test',
    DB_MANAGEMENT_NAME:
      firstNonEmpty(env.TEST_MANAGEMENT_DB_NAME, env.DB_MANAGEMENT_NAME) ??
      'metaboost_management_test',
    DB_MANAGEMENT_READ_WRITE_USER:
      firstNonEmpty(env.DB_MANAGEMENT_READ_WRITE_USER, localDbEnv.DB_MANAGEMENT_READ_WRITE_USER) ??
      'metaboost_management_read_write',
    DB_MANAGEMENT_READ_WRITE_PASSWORD:
      firstNonEmpty(
        env.DB_MANAGEMENT_READ_WRITE_PASSWORD,
        localDbEnv.DB_MANAGEMENT_READ_WRITE_PASSWORD
      ) ?? 'test',
  };
}

export default async function globalSetup() {
  const localDbEnv = readLocalEnvFile('infra/config/local/db.env');
  const testEnv = resolveTestEnv(process.env, localDbEnv);
  Object.assign(process.env, testEnv);

  const port = Number(testEnv.DB_PORT, 10);
  const mainClientConfig = {
    host: testEnv.DB_HOST,
    port,
    database: testEnv.DB_APP_NAME,
    user: testEnv.DB_APP_READ_WRITE_USER,
    password: testEnv.DB_APP_READ_WRITE_PASSWORD,
  };
  const managementClientConfig = {
    host: testEnv.DB_HOST,
    port,
    database: testEnv.DB_MANAGEMENT_NAME,
    user: testEnv.DB_MANAGEMENT_READ_WRITE_USER,
    password: testEnv.DB_MANAGEMENT_READ_WRITE_PASSWORD,
  };

  const pg = (await import('pg')).default;
  const mainClient = new pg.Client(mainClientConfig);
  const managementClient = new pg.Client(managementClientConfig);
  try {
    await mainClient.connect();
    await mainClient.query('TRUNCATE "user" RESTART IDENTITY CASCADE;');
  } catch (err) {
    console.error('global-setup (main DB): failed to truncate:', err.message);
    throw err;
  } finally {
    await mainClient.end();
  }
  try {
    await managementClient.connect();
    await managementClient.query('TRUNCATE management_event;');
    await managementClient.query('TRUNCATE management_user CASCADE;');
  } catch (err) {
    console.error('global-setup (management DB): failed to truncate:', err.message);
    throw err;
  } finally {
    await managementClient.end();
  }
}
