/**
 * Vitest globalSetup: truncate app tables so each test run starts with a clean DB.
 * Runs once before any test file. Uses same slot-aware test env defaults as setup.ts (this
 * process does not run setupFiles). Defaults must match make test_db_init and setup.ts.
 * Requires shared Postgres and this slot's test DB to exist (e.g. make test_deps).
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
 * Resolve the test DB connection deterministically: non-empty test-specific values always win
 * over ambient dev values (for example DB_APP_NAME from apps/api/.env in a worktree),
 * then local db.env fallbacks and hard-coded defaults.
 */
export function resolveTestEnv(env = process.env, localDbEnv = {}) {
  return {
    DB_HOST: firstNonEmpty(env.TEST_DB_HOST, env.DB_HOST) ?? 'localhost',
    DB_PORT: firstNonEmpty(env.TEST_DB_PORT, env.DB_PORT) ?? '5532',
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
  };
}

export default async function globalSetup() {
  const localDbEnv = readLocalEnvFile('infra/config/local/db.env');
  const testEnv = resolveTestEnv(process.env, localDbEnv);
  Object.assign(process.env, testEnv);

  const pg = (await import('pg')).default;
  const client = new pg.Client({
    host: testEnv.DB_HOST,
    port: Number(testEnv.DB_PORT, 10),
    database: testEnv.DB_APP_NAME,
    user: testEnv.DB_APP_READ_WRITE_USER,
    password: testEnv.DB_APP_READ_WRITE_PASSWORD,
  });
  try {
    await client.connect();
    await client.query('TRUNCATE "user" RESTART IDENTITY CASCADE;');
  } catch (err) {
    console.error('global-setup: failed to truncate test database:', err.message);
    throw err;
  } finally {
    await client.end();
  }
}
