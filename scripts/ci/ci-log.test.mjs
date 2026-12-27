import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const helperPath = path.join(repoRoot, 'scripts/ci/ci-log.sh');

function runHelper(snippet, env = {}) {
  const childEnv = { ...process.env };
  delete childEnv.GITHUB_ACTIONS;
  Object.assign(childEnv, env);
  const result = spawnSync('bash', ['-c', `source "$1"\n${snippet}`, 'bash', helperPath], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: childEnv,
  });
  assert.equal(result.status, 0, `helper snippet failed:\n${result.stderr}`);
  return result;
}

test('ci_stage prints a UTC timestamped stage line', () => {
  const result = runHelper('ci_stage "unit tests"');
  assert.match(result.stdout, /^\[\d{2}:\d{2}:\d{2} UTC\] Starting unit tests\n$/);
  assert.equal(result.stderr, '');
});

test('ci_group_start and ci_group_end emit GitHub Actions markers when enabled', () => {
  const result = runHelper('ci_group_start "Unit Tests"\nci_group_end', {
    GITHUB_ACTIONS: 'true',
  });
  assert.equal(result.stdout, '::group::Unit Tests\n::endgroup::\n');
  assert.equal(result.stderr, '');
});

test('ci_group_start emits a plain heading and ci_group_end is quiet outside Actions', () => {
  const result = runHelper('ci_group_start "Unit Tests"\nci_group_end');
  assert.equal(result.stdout, '--- Unit Tests\n');
  assert.equal(result.stderr, '');
});

test('ci_group_start treats GITHUB_ACTIONS=false as local', () => {
  const result = runHelper('ci_group_start "Unit Tests"\nci_group_end', {
    GITHUB_ACTIONS: 'false',
  });
  assert.equal(result.stdout, '--- Unit Tests\n');
  assert.equal(result.stderr, '');
});

test('ci_pass_summary prints one concise passing line', () => {
  const result = runHelper(
    'ci_pass_summary unit 1500 logs/unit.log\nci_pass_summary web 2000 logs/web.log\nci_pass_summary api-integration 250 logs/api.log\nci_pass_summary seed 0 logs/seed.log'
  );
  assert.equal(
    result.stdout,
    [
      'PASS | unit | 1.5s | logs/unit.log',
      'PASS | web | 2s | logs/web.log',
      'PASS | api-integration | 0.25s | logs/api.log',
      'PASS | seed | 0s | logs/seed.log',
      '',
    ].join('\n')
  );
  assert.equal(result.stderr, '');
});

test('ci_failure_annotation emits an escaped GitHub Actions error annotation', () => {
  const result = runHelper(`ci_failure_annotation 'web:suite' $'100% failed\\r\\nsecond line'`, {
    GITHUB_ACTIONS: 'true',
  });
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, '::error title=web:suite::100%25 failed%0D%0Asecond line\n');
});

test('ci_failure_annotation escapes percent signs before CR and LF', () => {
  const result = runHelper(`ci_failure_annotation suite 'already%0Aescaped'`, {
    GITHUB_ACTIONS: 'true',
  });
  assert.equal(result.stderr, '::error title=suite::already%250Aescaped\n');
});

test('ci_failure_annotation emits a plain stderr line locally', () => {
  const result = runHelper(`ci_failure_annotation unit 'Command exited 1; see logs/unit.log'`);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, 'FAIL | unit | Command exited 1; see logs/unit.log\n');
});
