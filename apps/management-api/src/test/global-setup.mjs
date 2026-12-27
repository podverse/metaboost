/**
 * Vitest globalSetup: truncate management and main app tables so each test run starts clean.
 * Runs once before any test file; does not load setup.ts—defaults must match make test_db_init and setup.ts.
 * Requires both management and main slot test DBs to exist and be initialized.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import pg from 'pg';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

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

const localDbEnv = readLocalEnvFile('infra/config/local/db.env');
const dbPort = Number(process.env.TEST_DB_PORT ?? process.env.DB_PORT ?? '5532', 10);

const mainEnv = {
  host: process.env.DB_HOST ?? 'localhost',
  port: dbPort,
  database: process.env.TEST_DB_NAME ?? process.env.DB_APP_NAME ?? 'metaboost_app_test',
  user:
    process.env.DB_APP_READ_WRITE_USER ??
    localDbEnv.DB_APP_READ_WRITE_USER ??
    'metaboost_app_read_write',
  password:
    process.env.DB_APP_READ_WRITE_PASSWORD ?? localDbEnv.DB_APP_READ_WRITE_PASSWORD ?? 'test',
};

const managementEnv = {
  host: process.env.DB_HOST ?? 'localhost',
  port: dbPort,
  database:
    process.env.TEST_MANAGEMENT_DB_NAME ??
    process.env.DB_MANAGEMENT_NAME ??
    'metaboost_management_test',
  user:
    process.env.DB_MANAGEMENT_READ_WRITE_USER ??
    localDbEnv.DB_MANAGEMENT_READ_WRITE_USER ??
    'metaboost_management_read_write',
  password:
    process.env.DB_MANAGEMENT_READ_WRITE_PASSWORD ??
    localDbEnv.DB_MANAGEMENT_READ_WRITE_PASSWORD ??
    'test',
};

export default async function globalSetup() {
  const mainClient = new pg.Client(mainEnv);
  const managementClient = new pg.Client(managementEnv);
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
