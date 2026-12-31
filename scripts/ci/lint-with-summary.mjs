/**
 * Runs i18n compile, workspace type-check, root ESLint, security:check, and Prettier;
 * streams output and prints a summary at the end. When Prettier fails, prints a
 * unified diff for each failed file.
 *
 * Before type-check, every package named by `build:packages` is checked for a
 * build at least as new as its source. When any package build is older than its
 * source, type-check is skipped, the packages are named, and the run asks for
 * `npm run build:packages`. `npm run lint:build:fix` installs any missing or
 * stale root deps, runs that build, then this script in fix mode. ESLint,
 * security:check, and Prettier still run, and the run exits 1.
 *
 * i18n:compile runs before type-check because apps/web and apps/management-web
 * type-check import generated apps/<app>/i18n/compiled/*.json (gitignored).
 *
 * The guidance check reads always-on text and skills against the org-shared budget file.
 *
 * Usage: node scripts/ci/lint-with-summary.mjs [lint|lint:fix]
 * Default: lint (use lint:fix for fix mode)
 */

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { findStalePackageBuilds } from './package-build-freshness.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const eslintBin = path.join(repoRoot, 'node_modules', '.bin', 'eslint');

const mode = process.argv[2] === 'lint:fix' ? 'lint:fix' : 'lint';
const prettierScript = mode === 'lint:fix' ? 'prettier:write' : 'prettier:check';

const filterPrettierOutput = (output) =>
  output
    .split('\n')
    .filter((line) => !line.includes('(unchanged)'))
    .join('\n');

const guidanceScript = 'org-shared/agent-tools/guidance-inventory/check.mjs';

// Publish and /test checkouts do not init submodules. The guidance check lives in
// org-shared, so fetch that commit here.
const ensureGuidanceScript = () => {
  if (fs.existsSync(guidanceScript)) {
    return;
  }
  console.log('Checking out org-shared for the guidance check.');
  const result = spawnSync('git', ['submodule', 'update', '--init', 'org-shared'], {
    stdio: 'inherit',
  });
  if (result.status !== 0 || !fs.existsSync(guidanceScript)) {
    console.error('The guidance check needs org-shared checked out.');
    process.exit(result.status === 0 ? 1 : (result.status ?? 1));
  }
};

const steps = [
  { name: 'guidance', cmd: 'node', args: [guidanceScript] },
  { name: 'css-var-fallback', cmd: 'node', args: ['scripts/ci/check-css-var-fallback.mjs'] },
  { name: 'prettier-submodules', cmd: 'node', args: ['scripts/ci/check-prettier-submodules.mjs'] },
  // Generated catalogs are gitignored; web/management-web type-check imports
  // apps/<app>/i18n/compiled/*.json, so compile before tsc (local + CI).
  { name: 'i18n:compile', cmd: 'npm', args: ['run', 'i18n:compile'] },
  {
    name: 'type-check',
    cmd: 'npm',
    args: ['run', 'type-check'],
    skipWhenPackagesStale: true,
  },
  {
    name: 'lint',
    cmd: eslintBin,
    args: ['.', '--max-warnings', '0', ...(mode === 'lint:fix' ? ['--fix'] : [])],
  },
  { name: 'security:check', cmd: 'npm', args: ['run', 'security:check'] },
  {
    name: 'prettier',
    cmd: 'npm',
    args: ['run', prettierScript],
    outputFilter: filterPrettierOutput,
  },
];

const runStep = (step) =>
  new Promise((resolve) => {
    let settled = false;
    const chunks = [];
    const finish = (code) => {
      if (settled) {
        return;
      }
      settled = true;
      resolve({ step: step.name, code, output: chunks.join('') });
    };
    const capture = (data) => {
      const text = data.toString();
      const filtered = step.outputFilter ? step.outputFilter(text) : text;
      if (!filtered) {
        return;
      }
      chunks.push(filtered);
      process.stdout.write(filtered);
    };
    const child = spawn(step.cmd, step.args, {
      cwd: repoRoot,
      stdio: ['inherit', 'pipe', 'pipe'],
    });
    child.stdout.on('data', capture);
    child.stderr.on('data', capture);
    child.on('error', (error) => {
      const message = `${error.message}\n`;
      chunks.push(message);
      process.stderr.write(message);
      finish(1);
    });
    child.on('close', (code) => {
      finish(code ?? 1);
    });
  });

function parsePrettierFailedFiles(prettierOutput) {
  const files = [];
  for (const line of prettierOutput.split('\n')) {
    const match = line.match(/^\[warn\]\s+(.+)$/);
    if (!match) {
      continue;
    }
    const warnedPath = match[1].trim();
    if (warnedPath.startsWith('Code style issues found') || warnedPath.startsWith('Run Prettier')) {
      continue;
    }
    files.push(warnedPath);
  }
  return files;
}

function getPrettierDiff(filePath) {
  const absolutePath = path.isAbsolute(filePath) ? filePath : path.join(repoRoot, filePath);
  if (!fs.existsSync(absolutePath)) {
    return null;
  }
  const current = fs.readFileSync(absolutePath, 'utf8');
  const prettierBin = path.join(repoRoot, 'node_modules', '.bin', 'prettier');
  const prettierResult = spawnSync(prettierBin, ['--stdin-filepath', filePath], {
    input: current,
    encoding: 'utf8',
    cwd: repoRoot,
  });
  const formatted = prettierResult.stdout;
  if (formatted === current) {
    return null;
  }
  const tmpDir = os.tmpdir();
  const base = path.basename(filePath);
  const currentTmp = path.join(tmpDir, `prettier-current-${base}`);
  const formattedTmp = path.join(tmpDir, `prettier-formatted-${base}`);
  try {
    fs.writeFileSync(currentTmp, current, 'utf8');
    fs.writeFileSync(formattedTmp, formatted, 'utf8');
    const diffResult = spawnSync('diff', ['-u', currentTmp, formattedTmp], {
      encoding: 'utf8',
      maxBuffer: 2 * 1024 * 1024,
    });
    let out = diffResult.stdout || '';
    if (out && !out.endsWith('\n')) {
      out += '\n';
    }
    return out
      .replace(`--- ${currentTmp}\n`, `--- ${filePath}\n`)
      .replace(`+++ ${formattedTmp}\n`, `+++ ${filePath}\n`);
  } finally {
    try {
      fs.unlinkSync(currentTmp);
      fs.unlinkSync(formattedTmp);
    } catch {
      // The temp files are already gone.
    }
  }
}

function summarize(output) {
  const summary = { tsErrors: 0, eslintErrors: 0, eslintWarnings: 0, prettierFiles: 0 };

  const tsErrorMatches = output.match(/error\s+TS\d+/g);
  if (tsErrorMatches) {
    summary.tsErrors += tsErrorMatches.length;
  }

  const problemBlocks = output.matchAll(
    /(\d+)\s+problems?\s*\((\d+)\s+errors?,\s*(\d+)\s+warnings?\)/gi
  );
  for (const match of problemBlocks) {
    summary.eslintErrors += Number(match[2]);
    summary.eslintWarnings += Number(match[3]);
  }

  const prettierMatch = output.match(/Code style issues found in (\d+) files?/i);
  if (prettierMatch) {
    summary.prettierFiles = Number(prettierMatch[1]);
  }

  return summary;
}

if (!fs.existsSync(eslintBin)) {
  console.error(
    'eslint is not installed. Run make sandbox_deps (or npm install inside the Linux org-sandbox container).'
  );
  process.exit(1);
}

const packageBuildReport = findStalePackageBuilds({ repoRoot });
const packagesStale = packageBuildReport.warning === null && packageBuildReport.stale.length > 0;

if (packageBuildReport.warning !== null) {
  console.log(packageBuildReport.warning);
} else if (packagesStale) {
  console.log('--- Package builds are out of date ---');
  console.log("Type-check reads each package's dist/. These builds are older than their source:");
  for (const pkg of packageBuildReport.stale) {
    console.log(`  - ${pkg.dir} (${pkg.name}): ${pkg.reason}`);
  }
  console.log('Run `npm run build:packages`, then lint again. Type-check is skipped this run.');
}

ensureGuidanceScript();

const results = [];
for (const step of steps) {
  if (packagesStale && step.skipWhenPackagesStale === true) {
    results.push({ step: step.name, code: null, skipped: true, output: '' });
    continue;
  }
  const result = await runStep(step);
  results.push(result);
}

const resultByName = (name) => results.find((result) => result.step === name);

const allOutput = results.map((result) => result.output).join('');
const summary = summarize(allOutput);
const i18nCompileFailed = resultByName('i18n:compile')?.code !== 0;
const typeCheckResult = resultByName('type-check');
const typeCheckSkipped = typeCheckResult?.skipped === true;
const typeCheckFailed = typeCheckSkipped || typeCheckResult?.code !== 0;
let typeCheckStatus = 'passed';
if (typeCheckSkipped) {
  typeCheckStatus = 'skipped';
} else if (typeCheckFailed) {
  typeCheckStatus = 'failed';
}
let packagesStatus = 'up to date';
if (packageBuildReport.warning !== null) {
  packagesStatus = 'not checked (tsc --build --dry failed)';
} else if (packageBuildReport.stale.length > 0) {
  const dirs = packageBuildReport.stale.map((pkg) => pkg.dir).join(', ');
  packagesStatus = `out of date (${dirs}) — run npm run build:packages`;
}
const lintFailed = resultByName('lint')?.code !== 0;
const securityFailed = resultByName('security:check')?.code !== 0;
const prettierFailed = resultByName('prettier')?.code !== 0;
const guidanceFailed = resultByName('guidance')?.code !== 0;
const cssVarFailed = resultByName('css-var-fallback')?.code !== 0;
const prettierSubmodulesFailed = resultByName('prettier-submodules')?.code !== 0;

const lintCounts =
  summary.eslintErrors || summary.eslintWarnings
    ? ` (${summary.eslintErrors} error(s), ${summary.eslintWarnings} warning(s))`
    : '';
const prettierCounts = summary.prettierFiles
  ? ` (${summary.prettierFiles} file(s) with issues)`
  : '';
const typeCheckCounts = summary.tsErrors ? ` (${summary.tsErrors} TS error(s))` : '';

console.log('\n--- Lint summary ---');
console.log(`i18n:compile: ${i18nCompileFailed ? 'failed' : 'passed'}`);
console.log(`Packages:      ${packagesStatus}`);
console.log(`Type-check:    ${typeCheckStatus}${typeCheckCounts}`);
console.log(`Lint:          ${lintFailed ? 'failed' : 'passed'}${lintCounts}`);
console.log(`Security:      ${securityFailed ? 'failed' : 'passed'}`);
console.log(`Prettier:      ${prettierFailed ? 'failed' : 'passed'}${prettierCounts}`);
console.log(`Guidance:      ${guidanceFailed ? 'failed' : 'passed'}`);
console.log(`CSS var():     ${cssVarFailed ? 'failed' : 'passed'}`);
console.log(`Submodules:    ${prettierSubmodulesFailed ? 'failed' : 'passed'}`);

if (prettierFailed && summary.prettierFiles > 0) {
  const prettierOutput = resultByName('prettier')?.output ?? '';
  const failedFiles = parsePrettierFailedFiles(prettierOutput);
  if (failedFiles.length > 0) {
    console.log('\n--- Prettier (what would change) ---');
    for (const file of failedFiles) {
      const diff = getPrettierDiff(file);
      if (diff) {
        console.log(`\n${file}:`);
        console.log(diff);
      }
    }
  }
}

const anyFailed =
  i18nCompileFailed ||
  guidanceFailed ||
  typeCheckFailed ||
  lintFailed ||
  securityFailed ||
  prettierFailed ||
  cssVarFailed ||
  prettierSubmodulesFailed;
process.exit(anyFailed ? 1 : 0);
