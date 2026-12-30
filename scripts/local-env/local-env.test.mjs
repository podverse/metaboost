import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function copyFile(rel, destRoot) {
  const src = path.join(repoRoot, rel);
  const dest = path.join(destRoot, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  if (rel.endsWith('.sh')) fs.chmodSync(dest, 0o755);
}

function writeDbEnv(root) {
  const file = path.join(root, 'infra/config/local/db.env');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    [
      'DB_HOST="postgres"',
      'DB_PORT="5432"',
      'DB_APP_OWNER_USER="metaboost_app_owner"',
      'DB_APP_OWNER_PASSWORD="ownerpass"',
      'DB_APP_MIGRATOR_USER="metaboost_app_migrator"',
      'DB_APP_MIGRATOR_PASSWORD="migratorpass"',
      'DB_APP_NAME="metaboost_app"',
      'DB_APP_READ_WRITE_USER="metaboost_app_read_write"',
      'DB_APP_READ_WRITE_PASSWORD="rwpass"',
      'DB_APP_READ_USER="metaboost_app_read"',
      'DB_APP_READ_PASSWORD="ropass"',
      'DB_MANAGEMENT_NAME="metaboost_management"',
      'DB_MANAGEMENT_OWNER_USER="metaboost_management_owner"',
      'DB_MANAGEMENT_OWNER_PASSWORD="mgmtownerpass"',
      'DB_MANAGEMENT_MIGRATOR_USER="metaboost_management_migrator"',
      'DB_MANAGEMENT_MIGRATOR_PASSWORD="mgmtmigratorpass"',
      'DB_MANAGEMENT_READ_WRITE_USER="metaboost_management_read_write"',
      'DB_MANAGEMENT_READ_WRITE_PASSWORD="mgmtrwpass"',
      'DB_MANAGEMENT_READ_USER="metaboost_management_read"',
      'DB_MANAGEMENT_READ_PASSWORD="mgmtropass"',
      '',
    ].join('\n')
  );
}

function makeEnvSetupRepo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'metaboost-env-setup-'));
  for (const rel of [
    'scripts/local-env/setup.sh',
    'scripts/local-env/resolve-slot-env.sh',
    'scripts/local-env/cleanup-slot.sh',
    'scripts/local-env/runtime-mode.sh',
    'scripts/local-env/link-local-env-overrides.sh',
    'scripts/env-setup-secrets.sh',
  ]) {
    copyFile(rel, root);
  }
  for (const name of fs.readdirSync(path.join(repoRoot, 'infra/config/env-templates'))) {
    if (!name.endsWith('.example')) continue;
    copyFile(`infra/config/env-templates/${name}`, root);
  }
  for (const rel of [
    'apps/api/.env.example',
    'apps/management-api/.env.example',
    'apps/web/.env.example',
    'apps/web/sidecar/.env.example',
    'apps/management-web/.env.example',
    'apps/management-web/sidecar/.env.example',
  ]) {
    copyFile(rel, root);
  }
  return root;
}

function readDotEnv(file) {
  const out = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line || line.startsWith('#') || !line.includes('=')) continue;
    const eq = line.indexOf('=');
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

function runBash(cwd, args, env = {}) {
  return spawnSync('bash', args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
}

test('resolve-slot-env adds the Storybook slot fallback when the pinned worktree-env omits it', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'metaboost-slot-env-'));
  try {
    copyFile('scripts/local-env/resolve-slot-env.sh', root);
    const cli = path.join(root, 'org-shared/worktree-env/bin/worktree-slot.mjs');
    fs.mkdirSync(path.dirname(cli), { recursive: true });
    fs.writeFileSync(
      cli,
      [
        "const formatArg = process.argv.indexOf('--format');",
        "const format = formatArg === -1 ? 'shell' : process.argv[formatArg + 1];",
        "const dotenv = format === 'dotenv';",
        'const lines = dotenv',
        '  ? [\'WORKTREE_REPO="metaboost"\', \'WORKTREE_SLOT="2"\', \'DB_APP_NAME="metaboost_app_s2"\', \'DB_MANAGEMENT_NAME="metaboost_management_s2"\']',
        '  : ["export WORKTREE_REPO=\'metaboost\'", "export WORKTREE_SLOT=\'2\'", "export DB_APP_NAME=\'metaboost_app_s2\'", "export DB_MANAGEMENT_NAME=\'metaboost_management_s2\'"];',
        'console.log(lines.join("\\n"));',
        '',
      ].join('\n')
    );
    fs.chmodSync(cli, 0o755);

    const shell = execFileSync('bash', ['scripts/local-env/resolve-slot-env.sh'], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, CI: '' },
    });
    assert.match(shell, /export STORYBOOK_PORT='14280'/);

    const dotenv = execFileSync(
      'bash',
      ['scripts/local-env/resolve-slot-env.sh', '--format', 'dotenv'],
      {
        cwd: root,
        encoding: 'utf8',
        env: { ...process.env, CI: '' },
      }
    );
    assert.match(dotenv, /STORYBOOK_PORT="14280"/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('setup.sh keeps browser URLs on localhost but writes backing-service DNS in container mode', () => {
  const root = makeEnvSetupRepo();
  try {
    const result = runBash(root, ['scripts/local-env/setup.sh'], {
      CI: 'true',
      METABOOST_ENV_RUNTIME: 'container',
      ORG_SANDBOX_CONTAINER: '1',
      DB_HOST: 'metaboost_local_postgres',
      DB_PORT: '5432',
      KEYVALDB_HOST: 'metaboost_local_valkey',
      KEYVALDB_PORT: '6379',
    });
    assert.equal(result.status, 0, result.stderr);
    const api = readDotEnv(path.join(root, 'apps/api/.env'));
    assert.equal(api.DB_HOST, 'metaboost_local_postgres');
    assert.equal(api.DB_PORT, '5432');
    assert.equal(api.KEYVALDB_HOST, 'metaboost_local_valkey');
    assert.equal(api.KEYVALDB_PORT, '6379');
    assert.equal(api.API_CORS_ORIGINS, 'http://localhost:4002');
    const mgmt = readDotEnv(path.join(root, 'apps/management-api/.env'));
    assert.equal(mgmt.DB_HOST, 'metaboost_local_postgres');
    assert.equal(mgmt.DB_PORT, '5432');
    const web = readDotEnv(path.join(root, 'apps/web/.env.local'));
    assert.equal(web.RUNTIME_CONFIG_URL, 'http://localhost:4001');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('setup.sh normalizes host-published backing ports in container mode', () => {
  const root = makeEnvSetupRepo();
  try {
    const result = runBash(root, ['scripts/local-env/setup.sh'], {
      CI: 'true',
      METABOOST_ENV_RUNTIME: 'container',
      ORG_SANDBOX_CONTAINER: '1',
      DB_HOST: 'localhost',
      DB_PORT: '5532',
      KEYVALDB_HOST: 'localhost',
      KEYVALDB_PORT: '6479',
    });
    assert.equal(result.status, 0, result.stderr);
    const api = readDotEnv(path.join(root, 'apps/api/.env'));
    assert.equal(api.DB_HOST, 'metaboost_local_postgres');
    assert.equal(api.DB_PORT, '5432');
    assert.equal(api.KEYVALDB_HOST, 'metaboost_local_valkey');
    assert.equal(api.KEYVALDB_PORT, '6379');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('setup.sh keeps host connection defaults in host mode', () => {
  const root = makeEnvSetupRepo();
  try {
    const result = runBash(root, ['scripts/local-env/setup.sh'], {
      CI: 'true',
      METABOOST_ENV_RUNTIME: 'host',
    });
    assert.equal(result.status, 0, result.stderr);
    const api = readDotEnv(path.join(root, 'apps/api/.env'));
    assert.equal(api.DB_HOST, 'localhost');
    assert.equal(api.DB_PORT, '5532');
    assert.equal(api.KEYVALDB_HOST, 'localhost');
    assert.equal(api.KEYVALDB_PORT, '6479');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

function makeDbSetupRepo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'metaboost-db-setup-'));
  for (const rel of [
    'scripts/local-env/runtime-mode.sh',
    'scripts/local-env/worktree-slot-db-setup.sh',
    'scripts/local-env/resolve-slot-env.sh',
    'scripts/database/local-postgres-lib.sh',
    'scripts/database/run-linear-migrations.sh',
    'scripts/database/run-postgres-bootstrap-in-container.sh',
    'infra/k8s/base/ops/source/database/runner/run-linear-migrations.sh',
    'infra/k8s/base/db/source/bootstrap/0008_seed_local_user.sql',
    'infra/k8s/base/db/source/bootstrap/0001_create_app_db_users.sh',
  ]) {
    copyFile(rel, root);
  }
  for (const dir of [
    'infra/k8s/base/ops/source/database/linear-migrations/app',
    'infra/k8s/base/ops/source/database/linear-migrations/management',
  ]) {
    const abs = path.join(root, dir);
    fs.mkdirSync(abs, { recursive: true });
    fs.writeFileSync(path.join(abs, '0001_init.sql'), 'SELECT 1;\n');
  }
  writeDbEnv(root);
  return root;
}

function writeFakePsql(root) {
  const stub = path.join(root, 'stub');
  fs.mkdirSync(stub, { recursive: true });
  const psql = path.join(stub, 'psql');
  fs.writeFileSync(
    psql,
    [
      '#!/usr/bin/env bash',
      'printf "PGHOST=%s PGPORT=%s PGPASSWORD=%s %s\\n" "$PGHOST" "$PGPORT" "$PGPASSWORD" "$*" >> "$PSQL_LOG"',
      'exit 0',
      '',
    ].join('\n')
  );
  fs.chmodSync(psql, 0o755);
  return stub;
}

test('worktree slot DB setup creates linked-slot DBs over container psql', () => {
  const root = makeDbSetupRepo();
  try {
    const cli = path.join(root, 'org-shared/worktree-env/bin/worktree-slot.mjs');
    fs.mkdirSync(path.dirname(cli), { recursive: true });
    fs.writeFileSync(
      cli,
      [
        'console.log("export WORKTREE_REPO=\'metaboost\'")',
        'console.log("export WORKTREE_SLOT=\'2\'")',
        'console.log("export DB_APP_NAME=\'metaboost_app_s2\'")',
        'console.log("export DB_MANAGEMENT_NAME=\'metaboost_management_s2\'")',
        '',
      ].join('\n')
    );
    fs.chmodSync(cli, 0o755);
    const stub = writeFakePsql(root);
    const log = path.join(root, 'psql.log');
    const result = runBash(root, ['scripts/local-env/worktree-slot-db-setup.sh'], {
      PATH: `${stub}:${process.env.PATH}`,
      PSQL_LOG: log,
      CI: '',
      METABOOST_ENV_RUNTIME: 'container',
      ORG_SANDBOX_CONTAINER: '1',
      DB_HOST: 'metaboost_local_postgres',
      DB_PORT: '5432',
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(
      result.stdout,
      /slot 2 dev databases \(metaboost_app_s2, metaboost_management_s2\)/
    );
    const sql = fs.readFileSync(log, 'utf8');
    assert.match(
      sql,
      /PGPASSWORD=ownerpass -h metaboost_local_postgres -p 5432 -U metaboost_app_owner .*CREATE DATABASE "metaboost_app_s2"/
    );
    assert.match(
      sql,
      /PGPASSWORD=ownerpass -h metaboost_local_postgres -p 5432 -U metaboost_app_owner .*CREATE DATABASE "metaboost_management_s2"/
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('bootstrap sync in container mode uses per-role passwords over psql TCP', () => {
  const root = makeDbSetupRepo();
  try {
    const stub = writeFakePsql(root);
    const log = path.join(root, 'psql.log');
    const result = runBash(
      root,
      [
        'scripts/database/run-postgres-bootstrap-in-container.sh',
        'metaboost_local_postgres',
        'infra/config/local/db.env',
        '1',
      ],
      {
        PATH: `${stub}:${process.env.PATH}`,
        PSQL_LOG: log,
        METABOOST_ENV_RUNTIME: 'container',
        ORG_SANDBOX_CONTAINER: '1',
        DB_HOST: 'metaboost_local_postgres',
        DB_PORT: '5432',
      }
    );
    assert.equal(result.status, 0, result.stderr);
    const sql = fs.readFileSync(log, 'utf8');
    assert.match(
      sql,
      /PGHOST=metaboost_local_postgres PGPORT=5432 PGPASSWORD=ownerpass .*--username metaboost_app_owner/
    );
    assert.match(
      sql,
      /PGHOST=metaboost_local_postgres PGPORT=5432 PGPASSWORD=migratorpass .*--username metaboost_app_migrator/
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
