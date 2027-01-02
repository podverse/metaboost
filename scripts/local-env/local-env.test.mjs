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

function sharedCredentialEnv(overrides = {}) {
  return {
    DB_APP_OWNER_PASSWORD: 'ownerpass',
    DB_APP_MIGRATOR_PASSWORD: 'migratorpass',
    DB_APP_READ_WRITE_PASSWORD: 'rwpass',
    DB_APP_READ_PASSWORD: 'ropass',
    DB_MANAGEMENT_OWNER_PASSWORD: 'mgmtownerpass',
    DB_MANAGEMENT_MIGRATOR_PASSWORD: 'mgmtmigratorpass',
    DB_MANAGEMENT_READ_WRITE_PASSWORD: 'mgmtrwpass',
    DB_MANAGEMENT_READ_PASSWORD: 'mgmtropass',
    KEYVALDB_PASSWORD: 'valkeypass',
    ...overrides,
  };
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
  const childEnv = { ...process.env, ...env };
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR']) {
    delete childEnv[key];
  }
  return spawnSync('bash', args, {
    cwd,
    encoding: 'utf8',
    env: childEnv,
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

    const env = {
      ...process.env,
      CI: '',
      METABOOST_ENV_RUNTIME: 'host',
      ORG_SANDBOX_CONTAINER: '',
      WORKTREE_SLOT: '',
      WORKTREE_DB_SUFFIX: '',
      WORKTREE_STATE_DIR: '',
    };
    const shell = execFileSync('bash', ['scripts/local-env/resolve-slot-env.sh'], {
      cwd: root,
      encoding: 'utf8',
      env,
    });
    assert.match(shell, /export STORYBOOK_PORT='14280'/);

    const dotenv = execFileSync(
      'bash',
      ['scripts/local-env/resolve-slot-env.sh', '--format', 'dotenv'],
      {
        cwd: root,
        encoding: 'utf8',
        env,
      }
    );
    assert.match(dotenv, /STORYBOOK_PORT="14280"/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('resolve-slot-env uses container WORKTREE_SLOT over a stale registry and does not rewrite it', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'metaboost-container-slot-env-'));
  try {
    copyFile('scripts/local-env/resolve-slot-env.sh', root);
    const cli = path.join(root, 'org-shared/worktree-env/bin/worktree-slot.mjs');
    fs.mkdirSync(path.dirname(cli), { recursive: true });
    fs.writeFileSync(cli, '#!/usr/bin/env node\nprocess.exit(99);\n');
    fs.chmodSync(cli, 0o755);

    const stateDir = path.join(root, 'state');
    const registryPath = path.join(stateDir, 'slots/metaboost.json');
    fs.mkdirSync(path.dirname(registryPath), { recursive: true });
    const registry = {
      version: 1,
      slots: {
        1: { worktreePath: root, branch: 'stale' },
        3: { worktreePath: root, branch: 'feature/containerized-dev-flow' },
      },
    };
    const registryText = `${JSON.stringify(registry, null, 2)}\n`;
    fs.writeFileSync(registryPath, registryText);

    const env = {
      ...process.env,
      CI: '',
      METABOOST_ENV_RUNTIME: 'container',
      ORG_SANDBOX_CONTAINER: '1',
      WORKTREE_SLOT: '3',
      WORKTREE_DB_SUFFIX: '_s3',
      WORKTREE_STATE_DIR: stateDir,
    };
    const shell = execFileSync('bash', ['scripts/local-env/resolve-slot-env.sh'], {
      cwd: root,
      encoding: 'utf8',
      env,
    });
    assert.match(shell, /export WORKTREE_SLOT='3'/);
    assert.match(shell, /export DB_APP_NAME='metaboost_app_s3'/);
    assert.match(shell, /export DB_MANAGEMENT_NAME='metaboost_management_s3'/);
    assert.match(shell, /export KEYVALDB_DB='6'/);
    assert.match(shell, /export TEST_KEYVALDB_DB='7'/);
    assert.match(shell, /export API_PORT='14300'/);
    assert.match(shell, /export WEB_PORT='14302'/);
    assert.match(shell, /export MANAGEMENT_WEB_PORT='14312'/);
    assert.match(shell, /export STORYBOOK_PORT='14380'/);
    assert.equal(fs.readFileSync(registryPath, 'utf8'), registryText);

    const dotenv = execFileSync(
      'bash',
      ['scripts/local-env/resolve-slot-env.sh', '--format', 'dotenv'],
      {
        cwd: root,
        encoding: 'utf8',
        env,
      }
    );
    assert.match(dotenv, /WORKTREE_SLOT="3"/);
    assert.match(dotenv, /DB_APP_NAME="metaboost_app_s3"/);
    assert.match(dotenv, /STORYBOOK_PORT="14380"/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('resolve-slot-env reads the active container slot from the worktree registry', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'metaboost-container-registry-'));
  try {
    copyFile('scripts/local-env/resolve-slot-env.sh', root);
    const stateDir = path.join(root, 'state');
    const registryPath = path.join(stateDir, 'slots/metaboost.json');
    fs.mkdirSync(path.dirname(registryPath), { recursive: true });
    fs.writeFileSync(
      registryPath,
      JSON.stringify({
        version: 1,
        slots: {
          3: { worktreePath: root, branch: 'feature/containerized-dev-flow' },
        },
      })
    );

    const output = execFileSync('bash', ['scripts/local-env/resolve-slot-env.sh'], {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        CI: '',
        METABOOST_ENV_RUNTIME: 'container',
        ORG_SANDBOX_CONTAINER: '1',
        WORKTREE_SLOT: '',
        WORKTREE_STATE_DIR: stateDir,
      },
    });
    assert.match(output, /export WORKTREE_SLOT='3'/);
    assert.match(output, /export DB_APP_NAME='metaboost_app_s3'/);
    assert.match(output, /export TEST_DB_NAME='metaboost_app_test_s3'/);
    assert.match(output, /export KEYVALDB_DB='6'/);
    assert.match(output, /export API_PORT='14300'/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('setup.sh keeps browser URLs on localhost but writes backing-service DNS in container mode', () => {
  const root = makeEnvSetupRepo();
  try {
    const result = runBash(root, ['scripts/local-env/setup.sh'], {
      ...sharedCredentialEnv(),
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
    assert.equal(web.NEXT_PUBLIC_SESSION_REFRESH_INTERVAL_MS, '600000');
    assert.equal(web.NEXT_PUBLIC_API_PUBLIC_BASE_URL, 'http://localhost:4000');
    assert.equal(web.NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE, 'admin_only_username');
    const mgmtWeb = readDotEnv(path.join(root, 'apps/management-web/.env.local'));
    assert.equal(mgmtWeb.NEXT_PUBLIC_MANAGEMENT_SESSION_REFRESH_INTERVAL_MS, '1800000');
    const db = readDotEnv(path.join(root, 'infra/config/local/db.env'));
    assert.equal(db.DB_APP_OWNER_PASSWORD, 'ownerpass');
    const valkey = readDotEnv(path.join(root, 'infra/config/local/valkey.env'));
    assert.equal(valkey.KEYVALDB_PASSWORD, 'valkeypass');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('setup.sh normalizes host-published backing ports in container mode', () => {
  const root = makeEnvSetupRepo();
  try {
    const result = runBash(root, ['scripts/local-env/setup.sh'], {
      ...sharedCredentialEnv(),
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

test('setup.sh fails clearly in container mode when shared Postgres/Valkey credentials are unavailable', () => {
  const root = makeEnvSetupRepo();
  try {
    const result = runBash(root, ['scripts/local-env/setup.sh'], {
      CI: 'true',
      METABOOST_ENV_RUNTIME: 'container',
      ORG_SANDBOX_CONTAINER: '1',
      METABOOST_PRIMARY_ROOT: '',
      DB_APP_OWNER_PASSWORD: '',
      DB_APP_MIGRATOR_PASSWORD: '',
      DB_APP_READ_WRITE_PASSWORD: '',
      DB_APP_READ_PASSWORD: '',
      DB_MANAGEMENT_OWNER_PASSWORD: '',
      DB_MANAGEMENT_MIGRATOR_PASSWORD: '',
      DB_MANAGEMENT_READ_WRITE_PASSWORD: '',
      DB_MANAGEMENT_READ_PASSWORD: '',
      KEYVALDB_PASSWORD: '',
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /cannot resolve the shared Postgres\/Valkey credentials/);
    assert.match(result.stderr, /METABOOST_PRIMARY_ROOT/);
    assert.match(result.stderr, /--with-dev-secrets/);
    const db = readDotEnv(path.join(root, 'infra/config/local/db.env'));
    assert.equal(db.DB_APP_OWNER_PASSWORD, '');
    const valkey = readDotEnv(path.join(root, 'infra/config/local/valkey.env'));
    assert.equal(valkey.KEYVALDB_PASSWORD, '');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('setup.sh prefers injected container credentials over primary and stale worktree env files', () => {
  const root = makeEnvSetupRepo();
  const primary = makeEnvSetupRepo();
  try {
    writeDbEnv(root);
    fs.mkdirSync(path.join(root, 'infra/config/local'), { recursive: true });
    fs.writeFileSync(
      path.join(root, 'infra/config/local/valkey.env'),
      'KEYVALDB_HOST="valkey"\nKEYVALDB_PORT="6379"\nKEYVALDB_PASSWORD="stalevalkey"\n'
    );
    writeDbEnv(primary);
    fs.mkdirSync(path.join(primary, 'infra/config/local'), { recursive: true });
    fs.writeFileSync(
      path.join(primary, 'infra/config/local/valkey.env'),
      'KEYVALDB_HOST="valkey"\nKEYVALDB_PORT="6379"\nKEYVALDB_PASSWORD="primaryvalkey"\n'
    );
    const result = runBash(root, ['scripts/local-env/setup.sh'], {
      ...sharedCredentialEnv({
        DB_APP_OWNER_PASSWORD: 'injectedowner',
        KEYVALDB_PASSWORD: 'injectedvalkey',
      }),
      CI: 'true',
      METABOOST_ENV_RUNTIME: 'container',
      ORG_SANDBOX_CONTAINER: '1',
      METABOOST_PRIMARY_ROOT: primary,
    });
    assert.equal(result.status, 0, result.stderr);
    const db = readDotEnv(path.join(root, 'infra/config/local/db.env'));
    assert.equal(db.DB_APP_OWNER_PASSWORD, 'injectedowner');
    assert.equal(db.DB_APP_READ_PASSWORD, 'ropass');
    const valkey = readDotEnv(path.join(root, 'infra/config/local/valkey.env'));
    assert.equal(valkey.KEYVALDB_PASSWORD, 'injectedvalkey');
    const api = readDotEnv(path.join(root, 'apps/api/.env'));
    assert.equal(api.DB_APP_READ_PASSWORD, 'ropass');
    assert.equal(api.KEYVALDB_PASSWORD, 'injectedvalkey');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(primary, { recursive: true, force: true });
  }
});

test('setup.sh falls back to existing worktree credentials in container mode when none are injected or in primary', () => {
  const root = makeEnvSetupRepo();
  const primary = makeEnvSetupRepo();
  try {
    writeDbEnv(root);
    fs.mkdirSync(path.join(root, 'infra/config/local'), { recursive: true });
    fs.writeFileSync(
      path.join(root, 'infra/config/local/valkey.env'),
      'KEYVALDB_HOST="valkey"\nKEYVALDB_PORT="6379"\nKEYVALDB_PASSWORD="worktreevalkey"\n'
    );
    const result = runBash(root, ['scripts/local-env/setup.sh'], {
      ...sharedCredentialEnv({
        DB_APP_OWNER_PASSWORD: '',
        DB_APP_MIGRATOR_PASSWORD: '',
        DB_APP_READ_WRITE_PASSWORD: '',
        DB_APP_READ_PASSWORD: '',
        DB_MANAGEMENT_OWNER_PASSWORD: '',
        DB_MANAGEMENT_MIGRATOR_PASSWORD: '',
        DB_MANAGEMENT_READ_WRITE_PASSWORD: '',
        DB_MANAGEMENT_READ_PASSWORD: '',
        KEYVALDB_PASSWORD: '',
      }),
      CI: 'true',
      METABOOST_ENV_RUNTIME: 'container',
      ORG_SANDBOX_CONTAINER: '1',
      METABOOST_PRIMARY_ROOT: primary,
    });
    assert.equal(result.status, 0, result.stderr);
    const db = readDotEnv(path.join(root, 'infra/config/local/db.env'));
    assert.equal(db.DB_APP_OWNER_PASSWORD, 'ownerpass');
    assert.equal(db.DB_MANAGEMENT_READ_WRITE_PASSWORD, 'mgmtrwpass');
    const valkey = readDotEnv(path.join(root, 'infra/config/local/valkey.env'));
    assert.equal(valkey.KEYVALDB_PASSWORD, 'worktreevalkey');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(primary, { recursive: true, force: true });
  }
});

test('setup.sh reuses shared credentials from METABOOST_PRIMARY_ROOT', () => {
  const root = makeEnvSetupRepo();
  const primary = makeEnvSetupRepo();
  try {
    writeDbEnv(primary);
    fs.mkdirSync(path.join(primary, 'infra/config/local'), { recursive: true });
    fs.writeFileSync(
      path.join(primary, 'infra/config/local/valkey.env'),
      'KEYVALDB_HOST="valkey"\nKEYVALDB_PORT="6379"\nKEYVALDB_PASSWORD="primaryvalkey"\n'
    );
    const result = runBash(root, ['scripts/local-env/setup.sh'], {
      CI: 'true',
      METABOOST_ENV_RUNTIME: 'container',
      ORG_SANDBOX_CONTAINER: '1',
      METABOOST_PRIMARY_ROOT: primary,
    });
    assert.equal(result.status, 0, result.stderr);
    const db = readDotEnv(path.join(root, 'infra/config/local/db.env'));
    assert.equal(db.DB_APP_OWNER_PASSWORD, 'ownerpass');
    assert.equal(db.DB_MANAGEMENT_READ_WRITE_PASSWORD, 'mgmtrwpass');
    const valkey = readDotEnv(path.join(root, 'infra/config/local/valkey.env'));
    assert.equal(valkey.KEYVALDB_PASSWORD, 'primaryvalkey');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(primary, { recursive: true, force: true });
  }
});

test('setup.sh keeps host connection defaults and generates missing secrets in host mode', () => {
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
    const db = readDotEnv(path.join(root, 'infra/config/local/db.env'));
    assert.match(db.DB_APP_OWNER_PASSWORD, /^[0-9a-f]{64}$/);
    assert.match(db.DB_APP_READ_PASSWORD, /^[0-9a-f]{64}$/);
    const valkey = readDotEnv(path.join(root, 'infra/config/local/valkey.env'));
    assert.match(valkey.KEYVALDB_PASSWORD, /^[0-9a-f]{64}$/);
    const web = readDotEnv(path.join(root, 'apps/web/.env.local'));
    assert.equal(web.NEXT_PUBLIC_SESSION_REFRESH_INTERVAL_MS, '600000');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

function makeDbSetupRepo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'metaboost-db-setup-'));
  for (const rel of [
    'scripts/local-env/runtime-mode.sh',
    'scripts/local-env/worktree-slot-db-setup.sh',
    'scripts/local-env/local-db-init.sh',
    'scripts/local-env/resolve-slot-env.sh',
    'scripts/database/local-postgres-lib.sh',
    'scripts/database/run-linear-migrations.sh',
    'scripts/database/run-postgres-bootstrap-in-container.sh',
    'scripts/database/verify-bootstrap-contract.sh',
    'infra/k8s/base/ops/source/database/runner/run-linear-migrations.sh',
    'infra/k8s/base/ops/source/database/runner/verify-bootstrap-contract.sh',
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

function writeFakePsql(root, stub = path.join(root, 'stub')) {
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

function writeContractPsql(root, stub = path.join(root, 'stub')) {
  writeFakePsql(root, stub);
  const psql = path.join(stub, 'psql');
  fs.writeFileSync(
    psql,
    [
      '#!/usr/bin/env bash',
      'printf "PGHOST=%s PGPORT=%s PGPASSWORD=%s %s\\n" "$PGHOST" "$PGPORT" "$PGPASSWORD" "$*" >> "$PSQL_LOG"',
      'args="$*"',
      'if [[ "$args" == *"SELECT 1 FROM pg_database WHERE datname"* ]]; then',
      '  printf "1\\n"',
      '  exit 0',
      'fi',
      'if [[ "$args" == *"pg_get_userbyid(datdba)"* ]]; then',
      '  if [[ "$args" == *"metaboost_management"* ]]; then',
      '    printf "metaboost_management_migrator\\n"',
      '  else',
      '    printf "metaboost_app_owner\\n"',
      '  fi',
      '  exit 0',
      'fi',
      'if [[ "$args" == *"SELECT EXISTS"* || "$args" == *"to_regclass"* || "$args" == *"has_schema_privilege"* || "$args" == *"has_table_privilege"* ]]; then',
      '  printf "t\\n"',
      '  exit 0',
      'fi',
      'if [[ "$args" == *"user_credentials"* ]]; then',
      '  printf "1\\n"',
      '  exit 0',
      'fi',
      'if [[ "$args" == *"SELECT count(*)"* ]]; then',
      '  printf "1\\n"',
      '  exit 0',
      'fi',
      'exit 0',
      '',
    ].join('\n')
  );
  fs.chmodSync(psql, 0o755);
  return stub;
}

function writeFakeDocker(root, stub = path.join(root, 'stub')) {
  fs.mkdirSync(stub, { recursive: true });
  const docker = path.join(stub, 'docker');
  fs.writeFileSync(
    docker,
    [
      '#!/usr/bin/env bash',
      'printf "DOCKER %s\\n" "$*" >> "$DOCKER_LOG"',
      'if [ "${1:-}" = "ps" ]; then',
      '  case "$*" in',
      '    *"{{.Names}}"*) echo "metaboost_local_postgres" ;;',
      '    *) echo "cid" ;;',
      '  esac',
      '  exit 0',
      'fi',
      'if [ "${1:-}" = "exec" ]; then',
      '  shift',
      '  while [ $# -gt 0 ]; do',
      '    case "$1" in',
      '      -i) shift ;;',
      '      -e)',
      '        shift',
      '        case "${1:-}" in',
      '          *=*) export "$1" ;;',
      '        esac',
      '        shift',
      '        ;;',
      '      --) shift; break ;;',
      '      -*) shift ;;',
      '      *) break ;;',
      '    esac',
      '  done',
      '  shift',
      '  if [ -n "${DOCKER_CONTAINER_BIN:-}" ]; then',
      '    export PATH="${DOCKER_CONTAINER_BIN}:$PATH"',
      '  fi',
      '  if [ "${1:-}" = "psql" ] || { [ "${1:-}" = "bash" ] && [ "${2:-}" = "-s" ]; }; then',
      '    exec "$@"',
      '  fi',
      '  exit 0',
      'fi',
      'exit 0',
      '',
    ].join('\n')
  );
  fs.chmodSync(docker, 0o755);
  return stub;
}

function findExecutable(name) {
  const pathDirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  for (const dir of pathDirs) {
    const candidate = path.join(dir, name);
    try {
      fs.accessSync(candidate, fs.constants.X_OK);
      return candidate;
    } catch {
      // Try the next PATH entry.
    }
  }
  return null;
}

function writeHostToolBin(root) {
  const bin = path.join(root, 'host-bin');
  fs.mkdirSync(bin, { recursive: true });
  for (const name of [
    'awk',
    'bash',
    'basename',
    'cat',
    'dirname',
    'grep',
    'head',
    'node',
    'sed',
    'sha256sum',
    'shasum',
    'sort',
  ]) {
    const target = findExecutable(name);
    if (target) fs.symlinkSync(target, path.join(bin, name));
  }
  return bin;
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
      WORKTREE_SLOT: '',
      WORKTREE_STATE_DIR: path.join(root, 'missing-state'),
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
      /PGPASSWORD=ownerpass -h metaboost_local_postgres -p 5432 -U metaboost_app_owner .*CREATE DATABASE "metaboost_management_s2" OWNER "metaboost_management_owner"/
    );
    assert.match(
      sql,
      /PGPASSWORD=ownerpass -h metaboost_local_postgres -p 5432 -U metaboost_app_owner .*CREATE EXTENSION IF NOT EXISTS "uuid-ossp"/
    );
    assert.match(
      sql,
      /PGPASSWORD=mgmtownerpass -h metaboost_local_postgres -p 5432 -U metaboost_management_owner .*CREATE EXTENSION IF NOT EXISTS "uuid-ossp"/
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

for (const mode of ['container', 'host']) {
  test(`local DB init ensures uuid-ossp for existing slot DBs in ${mode} mode`, () => {
    const root = makeDbSetupRepo();
    try {
      const stub = writeContractPsql(root);
      if (mode === 'host') writeFakeDocker(root);
      const log = path.join(root, 'psql.log');
      const dockerLog = path.join(root, 'docker.log');
      const result = runBash(root, ['scripts/local-env/local-db-init.sh'], {
        PATH: `${stub}:${process.env.PATH}`,
        PSQL_LOG: log,
        DOCKER_LOG: dockerLog,
        CI: 'true',
        METABOOST_ENV_RUNTIME: mode,
        ORG_SANDBOX_CONTAINER: mode === 'container' ? '1' : '',
        DB_HOST: mode === 'container' ? 'metaboost_local_postgres' : '127.0.0.1',
        DB_PORT: mode === 'container' ? '5432' : '5532',
        PGHOST: '',
        PGPORT: '',
        PGPASSWORD: '',
      });
      assert.equal(result.status, 0, result.stderr);
      const sql = fs.readFileSync(log, 'utf8');
      if (mode === 'container') {
        assert.match(
          sql,
          /PGPASSWORD=ownerpass -h metaboost_local_postgres -p 5432 -U metaboost_app_owner .*ALTER DATABASE "metaboost_management" OWNER TO "metaboost_management_owner"/
        );
        assert.match(
          sql,
          /PGPASSWORD=ownerpass -h metaboost_local_postgres -p 5432 -U metaboost_app_owner .*CREATE EXTENSION IF NOT EXISTS "uuid-ossp"/
        );
        assert.match(
          sql,
          /PGPASSWORD=mgmtownerpass -h metaboost_local_postgres -p 5432 -U metaboost_management_owner .*CREATE EXTENSION IF NOT EXISTS "uuid-ossp"/
        );
      } else {
        assert.match(
          sql,
          /PGPASSWORD= -U metaboost_app_owner -d postgres .*ALTER DATABASE "metaboost_management" OWNER TO "metaboost_management_owner"/
        );
        assert.match(
          sql,
          /PGPASSWORD= -U metaboost_app_owner -d metaboost_app .*CREATE EXTENSION IF NOT EXISTS "uuid-ossp"/
        );
        assert.match(
          sql,
          /PGPASSWORD= -U metaboost_management_owner -d metaboost_management .*CREATE EXTENSION IF NOT EXISTS "uuid-ossp"/
        );
      }
      const extensionLines = sql
        .split('\n')
        .map((line, index) => ({ line, index }))
        .filter(({ line }) => line.includes('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"'));
      assert.equal(extensionLines.length, 2);
      const verifyIndex = sql.indexOf("pg_extension WHERE extname = 'uuid-ossp'");
      assert.ok(verifyIndex > extensionLines[1].index, 'extension setup must precede verification');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
}

function assertLogLineContains(sql, expectedParts) {
  const found = sql.split('\n').some((line) => expectedParts.every((part) => line.includes(part)));
  assert.ok(found, `expected log line containing: ${expectedParts.join(' | ')}\n${sql}`);
}

for (const mode of ['container', 'host']) {
  test(`local DB init verifies slot 3 app/management owner, read_write, and read credentials in ${mode} mode`, () => {
    const root = makeDbSetupRepo();
    try {
      const cli = path.join(root, 'org-shared/worktree-env/bin/worktree-slot.mjs');
      fs.mkdirSync(path.dirname(cli), { recursive: true });
      fs.writeFileSync(
        cli,
        [
          'console.log("export WORKTREE_REPO=\'metaboost\'")',
          'console.log("export WORKTREE_SLOT=\'3\'")',
          'console.log("export DB_APP_NAME=\'metaboost_app_s3\'")',
          'console.log("export DB_MANAGEMENT_NAME=\'metaboost_management_s3\'")',
          '',
        ].join('\n')
      );
      fs.chmodSync(cli, 0o755);

      let pathEnv;
      const extraEnv = {};
      if (mode === 'host') {
        const hostBin = writeHostToolBin(root);
        writeFakeDocker(root, hostBin);
        const containerBin = path.join(root, 'container-bin');
        writeContractPsql(root, containerBin);
        assert.equal(fs.existsSync(path.join(hostBin, 'psql')), false);
        pathEnv = hostBin;
        extraEnv.DOCKER_CONTAINER_BIN = containerBin;
      } else {
        const stub = writeContractPsql(root);
        pathEnv = `${stub}:${process.env.PATH}`;
      }

      const log = path.join(root, 'psql.log');
      const dockerLog = path.join(root, 'docker.log');
      const result = runBash(root, ['scripts/local-env/local-db-init.sh'], {
        ...extraEnv,
        PATH: pathEnv,
        PSQL_LOG: log,
        DOCKER_LOG: dockerLog,
        CI: '',
        METABOOST_ENV_RUNTIME: mode,
        ORG_SANDBOX_CONTAINER: mode === 'container' ? '1' : '',
        WORKTREE_SLOT: mode === 'container' ? '3' : '',
        WORKTREE_STATE_DIR: path.join(root, 'missing-state'),
        DB_HOST: mode === 'container' ? 'metaboost_local_postgres' : '127.0.0.1',
        DB_PORT: mode === 'container' ? '5432' : '5532',
        PGHOST: '',
        PGPORT: '',
        PGPASSWORD: '',
      });
      assert.equal(result.status, 0, result.stderr);

      const sql = fs.readFileSync(log, 'utf8');
      const contractHost = mode === 'container' ? 'metaboost_local_postgres' : 'localhost';
      const contractPort = '5432';
      for (const expectedParts of [
        [
          'PGPASSWORD=ownerpass',
          `-h ${contractHost}`,
          `-p ${contractPort}`,
          '-U metaboost_app_owner',
          '-d metaboost_app_s3',
          "pg_extension WHERE extname = 'uuid-ossp'",
        ],
        [
          'PGPASSWORD=ownerpass',
          '-U metaboost_app_owner',
          '-d metaboost_app_s3',
          "has_table_privilege('metaboost_app_read_write', 'public.linear_migration_history', 'SELECT')",
        ],
        [
          'PGPASSWORD=rwpass',
          '-U metaboost_app_read_write',
          '-d metaboost_app_s3',
          'SELECT count(*) FROM linear_migration_history;',
        ],
        [
          'PGPASSWORD=ropass',
          '-U metaboost_app_read',
          '-d metaboost_app_s3',
          'SELECT count(*) FROM linear_migration_history;',
        ],
        [
          'PGPASSWORD=mgmtownerpass',
          `-h ${contractHost}`,
          `-p ${contractPort}`,
          '-U metaboost_management_owner',
          '-d metaboost_management_s3',
          "pg_extension WHERE extname = 'uuid-ossp'",
        ],
        [
          'PGPASSWORD=mgmtownerpass',
          '-U metaboost_management_owner',
          '-d metaboost_management_s3',
          "has_table_privilege('metaboost_management_read_write', 'public.linear_migration_history', 'DELETE')",
        ],
        [
          'PGPASSWORD=mgmtrwpass',
          '-U metaboost_management_read_write',
          '-d metaboost_management_s3',
          'SELECT count(*) FROM management_user;',
        ],
        [
          'PGPASSWORD=mgmtropass',
          '-U metaboost_management_read',
          '-d metaboost_management_s3',
          'SELECT count(*) FROM linear_migration_history;',
        ],
      ]) {
        assertLogLineContains(sql, expectedParts);
      }

      if (mode === 'host') {
        const dockerLogText = fs.readFileSync(dockerLog, 'utf8');
        assert.match(
          dockerLogText,
          /DOCKER exec -i .*-e DB_HOST .*-e DB_PORT .*metaboost_local_postgres bash -s/
        );
        for (const envName of [
          'DB_APP_NAME',
          'DB_MANAGEMENT_NAME',
          'DB_APP_OWNER_USER',
          'DB_APP_OWNER_PASSWORD',
          'DB_APP_READ_WRITE_USER',
          'DB_APP_READ_WRITE_PASSWORD',
          'DB_APP_READ_USER',
          'DB_APP_READ_PASSWORD',
          'DB_MANAGEMENT_OWNER_USER',
          'DB_MANAGEMENT_OWNER_PASSWORD',
          'DB_MANAGEMENT_READ_WRITE_USER',
          'DB_MANAGEMENT_READ_WRITE_PASSWORD',
          'DB_MANAGEMENT_READ_USER',
          'DB_MANAGEMENT_READ_PASSWORD',
        ]) {
          assert.ok(dockerLogText.includes(`-e ${envName}`), `expected docker -e ${envName}`);
        }
      }
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
}

test('test DB sequence ownership SQL transfers remaining public sequences to read_write', () => {
  const result = spawnSync(
    'bash',
    ['scripts/local-env/test-db-sequence-ownership-sql.sh', 'metaboost_app_read_write'],
    { cwd: repoRoot, encoding: 'utf8' }
  );
  assert.equal(result.status, 0, result.stderr);
  const sql = result.stdout;
  assert.match(sql, /DO \$do\$/);
  assert.match(sql, /FROM pg_class c/);
  assert.match(sql, /JOIN pg_namespace n ON n\.oid = c\.relnamespace/);
  assert.match(sql, /JOIN pg_roles r ON r\.oid = c\.relowner/);
  assert.match(sql, /WHERE n\.nspname = 'public'/);
  assert.match(sql, /AND c\.relkind = 'S'/);
  assert.match(sql, /AND r\.rolname <> 'metaboost_app_read_write'/);
  assert.match(sql, /'ALTER SEQUENCE %I\.%I OWNER TO %I'/);
  assert.match(sql, /seq\.nspname,\s*seq\.relname,\s*'metaboost_app_read_write'/);
  assert.doesNotMatch(sql, /\b(DROP|GRANT|REVOKE)\b/i);

  const quoted = spawnSync(
    'bash',
    ['scripts/local-env/test-db-sequence-ownership-sql.sh', "role'quoted"],
    { cwd: repoRoot, encoding: 'utf8' }
  );
  assert.equal(quoted.status, 0, quoted.stderr);
  assert.match(quoted.stdout, /AND r\.rolname <> 'role''quoted'/);
  assert.match(quoted.stdout, /seq\.relname,\s*'role''quoted'/);
});

test('Makefile test DB init targets align ownership and sequences before grants', () => {
  const makefile = fs.readFileSync(
    path.join(repoRoot, 'makefiles/local/Makefile.local.test.mk'),
    'utf8'
  );

  function targetBlock(target) {
    const start = makefile.indexOf(`\n${target}:`);
    assert.notEqual(start, -1, `missing make target ${target}`);
    const end = makefile.indexOf('\n\n', start + 1);
    return makefile.slice(start, end === -1 ? undefined : end);
  }

  for (const { target, database, migrator, rw } of [
    {
      target: 'test_db_init',
      database: 'app',
      migrator: 'APP_MIGRATOR_USER',
      rw: 'APP_RW_USER',
    },
    {
      target: 'test_db_init_management',
      database: 'management',
      migrator: 'MGMT_MIGRATOR_USER',
      rw: 'MGMT_RW_USER',
    },
  ]) {
    const block = targetBlock(target);
    const migration = block.indexOf(`run-linear-migrations.sh --database ${database};`);
    const reassign = block.indexOf(`REASSIGN OWNED BY \\"$$${migrator}\\" TO \\"$$${rw}\\";`);
    const sequences = block.indexOf(
      `$$(bash scripts/local-env/test-db-sequence-ownership-sql.sh "$$${rw}")`
    );
    const grants = block.indexOf('GRANT SELECT ON ALL TABLES IN SCHEMA public');

    assert.ok(migration >= 0, `${target} must run ${database} migrations`);
    assert.ok(reassign > migration, `${target} must REASSIGN OWNED after migrations`);
    assert.ok(
      sequences > reassign,
      `${target} must transfer remaining sequence ownership after REASSIGN OWNED`
    );
    assert.ok(grants > sequences, `${target} must apply grants after ownership alignment`);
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
