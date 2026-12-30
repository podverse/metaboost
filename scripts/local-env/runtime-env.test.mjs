import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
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

function makeRuntimeEnvRepo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'metaboost-runtime-env-'));
  for (const rel of [
    'scripts/local-env/runtime-env.sh',
    'scripts/local-env/resolve-slot-env.sh',
    'scripts/local-env/runtime-mode.sh',
  ]) {
    copyFile(rel, root);
  }
  return root;
}

function readRuntimeEnv(root, env = {}) {
  return execFileSync(
    'bash',
    [
      '-c',
      'eval "$(bash scripts/local-env/runtime-env.sh)"; ' +
        'printf "DB_HOST=%s\\nDB_PORT=%s\\nTEST_DB_HOST=%s\\nTEST_DB_PORT=%s\\n" "$DB_HOST" "$DB_PORT" "$TEST_DB_HOST" "$TEST_DB_PORT"; ' +
        'printf "KEYVALDB_HOST=%s\\nKEYVALDB_PORT=%s\\nTEST_KEYVALDB_HOST=%s\\nTEST_KEYVALDB_PORT=%s\\n" "$KEYVALDB_HOST" "$KEYVALDB_PORT" "$TEST_KEYVALDB_HOST" "$TEST_KEYVALDB_PORT"; ' +
        'printf "MAILER_HOST=%s\\nMAILER_PORT=%s\\nMAILPIT_HTTP_HOST=%s\\nMAILPIT_HTTP_PORT=%s\\n" "$MAILER_HOST" "$MAILER_PORT" "$MAILPIT_HTTP_HOST" "$MAILPIT_HTTP_PORT"; ' +
        'printf "WORKTREE_SLOT=%s\\nTEST_DB_NAME=%s\\nTEST_MANAGEMENT_DB_NAME=%s\\n" "$WORKTREE_SLOT" "$TEST_DB_NAME" "$TEST_MANAGEMENT_DB_NAME"; ' +
        'printf "KEYVALDB_DB=%s\\nTEST_KEYVALDB_DB=%s\\nE2E_WEB_PORT=%s\\nAPI_PORT=%s\\nSTORYBOOK_PORT=%s\\n" "$KEYVALDB_DB" "$TEST_KEYVALDB_DB" "$E2E_WEB_PORT" "$API_PORT" "$STORYBOOK_PORT"',
    ],
    {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        ...env,
      },
    }
  );
}

function parseOutput(output) {
  return Object.fromEntries(
    output
      .trim()
      .split('\n')
      .map((line) => {
        const eq = line.indexOf('=');
        return [line.slice(0, eq), line.slice(eq + 1)];
      })
  );
}

test('runtime-env keeps localhost and host-published ports in host mode', () => {
  const root = makeRuntimeEnvRepo();
  try {
    const output = parseOutput(
      readRuntimeEnv(root, {
        CI: 'true',
        METABOOST_ENV_RUNTIME: 'host',
        DB_HOST: '',
        TEST_DB_HOST: '',
        KEYVALDB_HOST: '',
        TEST_KEYVALDB_HOST: '',
        MAILER_HOST: '',
        MAILPIT_HTTP_HOST: '',
      })
    );
    assert.equal(output.DB_HOST, 'localhost');
    assert.equal(output.TEST_DB_HOST, 'localhost');
    assert.equal(output.DB_PORT, '5532');
    assert.equal(output.TEST_DB_PORT, '5532');
    assert.equal(output.KEYVALDB_HOST, 'localhost');
    assert.equal(output.TEST_KEYVALDB_HOST, 'localhost');
    assert.equal(output.KEYVALDB_PORT, '6479');
    assert.equal(output.TEST_KEYVALDB_PORT, '6479');
    assert.equal(output.MAILER_HOST, 'localhost');
    assert.equal(output.MAILER_PORT, '1026');
    assert.equal(output.MAILPIT_HTTP_HOST, 'localhost');
    assert.equal(output.MAILPIT_HTTP_PORT, '8026');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('runtime-env maps backing services to org-sandbox DNS and in-network ports', () => {
  const root = makeRuntimeEnvRepo();
  try {
    const output = parseOutput(
      readRuntimeEnv(root, {
        CI: 'true',
        METABOOST_ENV_RUNTIME: 'container',
        ORG_SANDBOX_CONTAINER: '1',
        DB_HOST: 'localhost',
        KEYVALDB_HOST: '127.0.0.1',
        MAILER_HOST: 'localhost',
        MAILPIT_HTTP_HOST: 'localhost',
      })
    );
    assert.equal(output.DB_HOST, 'metaboost_local_postgres');
    assert.equal(output.TEST_DB_HOST, 'metaboost_local_postgres');
    assert.equal(output.DB_PORT, '5432');
    assert.equal(output.TEST_DB_PORT, '5432');
    assert.equal(output.KEYVALDB_HOST, 'metaboost_local_valkey');
    assert.equal(output.TEST_KEYVALDB_HOST, 'metaboost_local_valkey');
    assert.equal(output.KEYVALDB_PORT, '6379');
    assert.equal(output.TEST_KEYVALDB_PORT, '6379');
    assert.equal(output.MAILER_HOST, 'metaboost_e2e_mailpit');
    assert.equal(output.MAILER_PORT, '1025');
    assert.equal(output.MAILPIT_HTTP_HOST, 'metaboost_e2e_mailpit');
    assert.equal(output.MAILPIT_HTTP_PORT, '8025');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('runtime-env preserves slot-isolated names and app ports in container mode', () => {
  const root = makeRuntimeEnvRepo();
  try {
    const cli = path.join(root, 'org-shared/worktree-env/bin/worktree-slot.mjs');
    fs.mkdirSync(path.dirname(cli), { recursive: true });
    fs.writeFileSync(
      cli,
      [
        'console.log("export WORKTREE_REPO=\'metaboost\'")',
        'console.log("export WORKTREE_SLOT=\'3\'")',
        'console.log("export DB_PORT=\'5532\'")',
        'console.log("export DB_APP_NAME=\'metaboost_app_s3\'")',
        'console.log("export DB_MANAGEMENT_NAME=\'metaboost_management_s3\'")',
        'console.log("export TEST_DB_PORT=\'5532\'")',
        'console.log("export TEST_DB_NAME=\'metaboost_app_test_s3\'")',
        'console.log("export TEST_MANAGEMENT_DB_NAME=\'metaboost_management_test_s3\'")',
        'console.log("export KEYVALDB_PORT=\'6479\'")',
        'console.log("export KEYVALDB_DB=\'6\'")',
        'console.log("export TEST_KEYVALDB_PORT=\'6479\'")',
        'console.log("export TEST_KEYVALDB_DB=\'7\'")',
        'console.log("export MAILER_PORT=\'1026\'")',
        'console.log("export MAILPIT_HTTP_PORT=\'8026\'")',
        'console.log("export E2E_WEB_PORT=\'14332\'")',
        'console.log("export API_PORT=\'14300\'")',
        'console.log("export STORYBOOK_PORT=\'14380\'")',
        '',
      ].join('\n')
    );
    fs.chmodSync(cli, 0o755);

    const output = parseOutput(
      readRuntimeEnv(root, {
        CI: '',
        METABOOST_ENV_RUNTIME: 'container',
        ORG_SANDBOX_CONTAINER: '1',
        WORKTREE_SLOT: '',
        WORKTREE_STATE_DIR: path.join(root, 'missing-state'),
        DB_HOST: 'metaboost_local_postgres',
        KEYVALDB_HOST: 'metaboost_local_valkey',
        MAILER_HOST: 'metaboost_e2e_mailpit',
        MAILPIT_HTTP_HOST: 'metaboost_e2e_mailpit',
      })
    );
    assert.equal(output.WORKTREE_SLOT, '3');
    assert.equal(output.TEST_DB_NAME, 'metaboost_app_test_s3');
    assert.equal(output.TEST_MANAGEMENT_DB_NAME, 'metaboost_management_test_s3');
    assert.equal(output.TEST_DB_PORT, '5432');
    assert.equal(output.TEST_KEYVALDB_PORT, '6379');
    assert.equal(output.KEYVALDB_DB, '6');
    assert.equal(output.TEST_KEYVALDB_DB, '7');
    assert.equal(output.E2E_WEB_PORT, '14332');
    assert.equal(output.API_PORT, '14300');
    assert.equal(output.STORYBOOK_PORT, '14380');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('runtime-env prefers container WORKTREE_SLOT over a stale slot-1 registry result', () => {
  const root = makeRuntimeEnvRepo();
  try {
    const cli = path.join(root, 'org-shared/worktree-env/bin/worktree-slot.mjs');
    fs.mkdirSync(path.dirname(cli), { recursive: true });
    fs.writeFileSync(
      cli,
      [
        'console.log("export WORKTREE_REPO=\'metaboost\'")',
        'console.log("export WORKTREE_SLOT=\'1\'")',
        'console.log("export DB_PORT=\'5532\'")',
        'console.log("export DB_APP_NAME=\'metaboost_app_s1\'")',
        'console.log("export DB_MANAGEMENT_NAME=\'metaboost_management_s1\'")',
        'console.log("export TEST_DB_PORT=\'5532\'")',
        'console.log("export TEST_DB_NAME=\'metaboost_app_test_s1\'")',
        'console.log("export TEST_MANAGEMENT_DB_NAME=\'metaboost_management_test_s1\'")',
        'console.log("export KEYVALDB_PORT=\'6479\'")',
        'console.log("export KEYVALDB_DB=\'2\'")',
        'console.log("export TEST_KEYVALDB_PORT=\'6479\'")',
        'console.log("export TEST_KEYVALDB_DB=\'3\'")',
        'console.log("export MAILER_PORT=\'1026\'")',
        'console.log("export MAILPIT_HTTP_PORT=\'8026\'")',
        'console.log("export E2E_WEB_PORT=\'14132\'")',
        'console.log("export API_PORT=\'14100\'")',
        'console.log("export STORYBOOK_PORT=\'14180\'")',
        '',
      ].join('\n')
    );
    fs.chmodSync(cli, 0o755);

    const stateDir = path.join(root, 'state');
    const registryPath = path.join(stateDir, 'slots/metaboost.json');
    fs.mkdirSync(path.dirname(registryPath), { recursive: true });
    fs.writeFileSync(
      registryPath,
      JSON.stringify({
        version: 1,
        slots: {
          1: { worktreePath: root, branch: 'stale' },
          3: { worktreePath: root, branch: 'feature/containerized-dev-flow' },
        },
      })
    );

    const output = parseOutput(
      readRuntimeEnv(root, {
        CI: '',
        METABOOST_ENV_RUNTIME: 'container',
        ORG_SANDBOX_CONTAINER: '1',
        WORKTREE_SLOT: '3',
        WORKTREE_DB_SUFFIX: '_s3',
        WORKTREE_STATE_DIR: stateDir,
        DB_HOST: 'metaboost_local_postgres',
        KEYVALDB_HOST: 'metaboost_local_valkey',
        MAILER_HOST: 'metaboost_e2e_mailpit',
        MAILPIT_HTTP_HOST: 'metaboost_e2e_mailpit',
      })
    );
    assert.equal(output.WORKTREE_SLOT, '3');
    assert.equal(output.TEST_DB_NAME, 'metaboost_app_test_s3');
    assert.equal(output.TEST_MANAGEMENT_DB_NAME, 'metaboost_management_test_s3');
    assert.equal(output.TEST_DB_PORT, '5432');
    assert.equal(output.TEST_KEYVALDB_PORT, '6379');
    assert.equal(output.KEYVALDB_DB, '6');
    assert.equal(output.TEST_KEYVALDB_DB, '7');
    assert.equal(output.E2E_WEB_PORT, '14332');
    assert.equal(output.API_PORT, '14300');
    assert.equal(output.STORYBOOK_PORT, '14380');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
