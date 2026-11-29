/**
 * Runs root ESLint and prints an error/warning summary.
 * Type-check, security:check, and Prettier stay in the root `lint` script.
 *
 * Usage: node scripts/ci/lint-with-summary.mjs [lint|lint:fix]
 * Default: lint (check). lint:fix passes --fix.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const eslintBin = path.join(repoRoot, 'node_modules', '.bin', 'eslint');

const mode = process.argv[2] === 'lint:fix' ? 'lint:fix' : 'lint';
const eslintArgs = ['.', '--max-warnings', '0'];
if (mode === 'lint:fix') {
  eslintArgs.push('--fix');
}

const summarizeEslint = (output) => {
  let errors = 0;
  let warnings = 0;
  const problemBlocks = output.matchAll(
    /(\d+)\s+problems?\s*\((\d+)\s+errors?,\s*(\d+)\s+warnings?\)/gi
  );
  for (const match of problemBlocks) {
    errors += Number(match[2]);
    warnings += Number(match[3]);
  }
  return { errors, warnings };
};

if (!fs.existsSync(eslintBin)) {
  console.error('eslint is not installed. Run npm install from the repo root.');
  process.exit(1);
}

const chunks = [];
const child = spawn(eslintBin, eslintArgs, {
  cwd: repoRoot,
  stdio: ['inherit', 'pipe', 'pipe'],
});

child.stdout.on('data', (data) => {
  const text = data.toString();
  chunks.push(text);
  process.stdout.write(text);
});

child.stderr.on('data', (data) => {
  const text = data.toString();
  chunks.push(text);
  process.stderr.write(text);
});

const code = await new Promise((resolve) => {
  let settled = false;
  const finish = (exitCode) => {
    if (settled) {
      return;
    }
    settled = true;
    resolve(exitCode);
  };
  child.on('error', (error) => {
    console.error(error.message);
    finish(1);
  });
  child.on('close', (exitCode) => {
    finish(exitCode ?? 1);
  });
});

const summary = summarizeEslint(chunks.join(''));
const failed = code !== 0;
const counts =
  summary.errors > 0 || summary.warnings > 0
    ? ` (${summary.errors} error(s), ${summary.warnings} warning(s))`
    : '';

console.log('\n--- Lint summary ---');
console.log(`ESLint: ${failed ? 'failed' : 'passed'}${counts}`);
process.exit(failed ? 1 : 0);
