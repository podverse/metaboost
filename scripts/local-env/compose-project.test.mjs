import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dockerDir = path.join(repoRoot, 'infra/docker');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function composeFiles() {
  return walk(dockerDir)
    .filter((file) => /^docker-compose.*\.ya?ml$/.test(path.basename(file)))
    .map((file) => path.relative(repoRoot, file))
    .sort();
}

test('local Compose files declare the stable metaboost project name', () => {
  const files = composeFiles();
  assert.ok(files.length > 0, 'expected local Compose files under infra/docker');
  assert.ok(
    files.includes('infra/docker/local/docker-compose.yml'),
    'main local Compose file must be present'
  );
  for (const rel of files) {
    const text = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
    assert.match(
      text,
      /^name:\s+metaboost\s*$/m,
      `${rel} must declare top-level name: metaboost so primary and linked worktrees share one project`
    );
  }
});

test('main local Compose file keeps fixed container and named volume names', () => {
  const text = fs.readFileSync(
    path.join(repoRoot, 'infra/docker/local/docker-compose.yml'),
    'utf8'
  );
  const containerNames = [...text.matchAll(/^\s+container_name:\s+(\S+)\s*$/gm)]
    .map((match) => match[1])
    .sort();
  assert.deepEqual(containerNames, [
    'metaboost_local_api',
    'metaboost_local_management_api',
    'metaboost_local_management_web',
    'metaboost_local_management_web_sidecar',
    'metaboost_local_pgadmin',
    'metaboost_local_postgres',
    'metaboost_local_valkey',
    'metaboost_local_web',
    'metaboost_local_web_sidecar',
  ]);
  for (const volume of ['metaboost_postgres_data', 'metaboost_valkey_data']) {
    assert.match(
      text,
      new RegExp(`^\\s+name:\\s+${volume}\\s*$`, 'm'),
      `named volume ${volume} must stay explicitly named`
    );
  }
});
