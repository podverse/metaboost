#!/usr/bin/env node
/**
 * Check that test requirements (shared Postgres and Valkey reachable at test ports) are met.
 * If Postgres is up, verify this slot's app test DB schema matches current linear migrations
 * (guards against stale metaboost_app_test[_sN] after pulls).
 * If not, print instructions (e.g. make test_deps) and exit 1.
 * Used as the first step of `npm run test` from repo root.
 */

import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import pg from 'pg';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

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

const localDbEnv = readLocalEnvFile('infra/config/local/db.env');

const DB_HOST = firstNonEmpty(process.env.TEST_DB_HOST, process.env.DB_HOST) ?? 'localhost';
const DB_PORT = Number(firstNonEmpty(process.env.TEST_DB_PORT, process.env.DB_PORT) ?? '5532', 10);
const KEYVALDB_HOST =
  firstNonEmpty(process.env.TEST_KEYVALDB_HOST, process.env.KEYVALDB_HOST) ?? 'localhost';
const KEYVALDB_PORT = Number(
  firstNonEmpty(process.env.TEST_KEYVALDB_PORT, process.env.KEYVALDB_PORT) ?? '6479',
  10
);

/** Defaults match apps/api/src/test/setup.ts and makefiles/local/Makefile.local.test.mk */
const DB_APP_NAME =
  firstNonEmpty(process.env.TEST_DB_NAME, process.env.DB_APP_NAME) ?? 'metaboost_app_test';
const DB_APP_READ_WRITE_USER =
  firstNonEmpty(process.env.DB_APP_READ_WRITE_USER, localDbEnv.DB_APP_READ_WRITE_USER) ??
  'metaboost_app_read_write';
const DB_APP_READ_WRITE_PASSWORD =
  firstNonEmpty(process.env.DB_APP_READ_WRITE_PASSWORD, localDbEnv.DB_APP_READ_WRITE_PASSWORD) ??
  'test';

function checkPort(host, port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    const timeout = 1000;
    socket.setTimeout(timeout);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('error', () => resolve(false));
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, host);
  });
}

/**
 * Confirms a column the ORM expects exists — catches outdated test DBs without running Vitest.
 */
async function assertAppTestSchemaHasBoostDisplayFloorColumn() {
  const client = new pg.Client({
    host: DB_HOST,
    port: DB_PORT,
    database: DB_APP_NAME,
    user: DB_APP_READ_WRITE_USER,
    password: DB_APP_READ_WRITE_PASSWORD,
    connectionTimeoutMillis: 3000,
  });
  try {
    await client.connect();
    const { rows } = await client.query(
      `SELECT 1 AS ok
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'bucket_settings'
         AND column_name = 'public_boost_display_minimum_minor'
       LIMIT 1`
    );
    if (rows.length === 0) {
      console.error(
        `Test database "${DB_APP_NAME}" is missing column bucket_settings.public_boost_display_minimum_minor.`
      );
      console.error('The schema is older than the current linear migrations.');
      console.error('');
      console.error('Run from repo root:');
      console.error('  make test_deps');
      console.error('');
      console.error('See: make help_test');
      process.exit(1);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Could not verify test database schema (${DB_APP_NAME}): ${message}`);
    console.error('');
    console.error('Run from repo root:');
    console.error('  make test_deps');
    console.error('');
    console.error('See: make help_test');
    process.exit(1);
  } finally {
    await client.end().catch(() => {});
  }
}

async function main() {
  const dbOk = await checkPort(DB_HOST, DB_PORT);
  const valkeyOk = await checkPort(KEYVALDB_HOST, KEYVALDB_PORT);

  if (!dbOk || !valkeyOk) {
    const missing = [];
    if (!dbOk) missing.push(`Postgres at ${DB_HOST}:${DB_PORT}`);
    if (!valkeyOk) missing.push(`Valkey at ${KEYVALDB_HOST}:${KEYVALDB_PORT}`);

    console.error('Test requirements not met. The following are not reachable:');
    missing.forEach((m) => console.error('  - ' + m));
    console.error('');
    console.error('Run from repo root:');
    console.error('  make test_deps');
    console.error('');
    console.error(
      `This ensures shared Postgres (${DB_PORT}) and Valkey (${KEYVALDB_PORT}) are running, creates this slot's test databases (${DB_APP_NAME}), and applies their schemas.`
    );
    console.error('See: make help_test');
    process.exit(1);
  }

  await assertAppTestSchemaHasBoostDisplayFloorColumn();
}

main();
