import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)), '../..');
const packageDir = 'packages/metaboost-signing';
const tagPrefix = 'metaboost-signing-v';

const semverPattern = /^\d+\.\d+\.\d+$/;

export function isSemver(version) {
  return semverPattern.test(version);
}

function parts(version) {
  return version.split('.').map((part) => Number(part));
}

export function compareSemver(left, right) {
  const a = parts(left);
  const b = parts(right);
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] - b[index];
  }
  return 0;
}

export function bumpPatch(version) {
  const [major, minor, patch] = parts(version);
  return `${major}.${minor}.${patch + 1}`;
}

export function isPublishPath(relativePath) {
  const path = relativePath.replaceAll('\\', '/');
  if (path.endsWith('.md')) return false;
  if (path.endsWith('.test.ts')) return false;
  if (path === 'vitest.config.ts') return false;
  return true;
}

export function planSigningRelease({
  packageVersion,
  npmVersion,
  baseVersion,
  changed,
  hasReleaseTag = true,
}) {
  if (!isSemver(packageVersion)) {
    return {
      ok: false,
      publish: false,
      errors: [`package.json version must be X.Y.Z (got: ${packageVersion}).`],
    };
  }
  if (npmVersion !== null && !isSemver(npmVersion)) {
    return {
      ok: false,
      publish: false,
      errors: [`npm version must be X.Y.Z (got: ${npmVersion}).`],
    };
  }
  if (baseVersion !== null && !isSemver(baseVersion)) {
    return {
      ok: false,
      publish: false,
      errors: [`base version must be X.Y.Z (got: ${baseVersion}).`],
    };
  }

  if (
    hasReleaseTag === false &&
    npmVersion !== null &&
    compareSemver(npmVersion, packageVersion) > 0
  ) {
    return {
      ok: true,
      publish: false,
      version: npmVersion,
      tag: `${tagPrefix}${npmVersion}`,
      reason: 'tag',
      errors: [],
    };
  }

  const aboveNpm = npmVersion === null || compareSemver(packageVersion, npmVersion) > 0;
  const versionEdited = baseVersion !== null && packageVersion !== baseVersion;
  const alignedWithNpm = npmVersion !== null && packageVersion === npmVersion;
  if (versionEdited && !aboveNpm && !alignedWithNpm) {
    return {
      ok: false,
      publish: false,
      errors: [
        `metaboost-signing version ${packageVersion} is not above npm ${npmVersion}. ` +
          `Leave version unchanged for a patch, or set it above ${npmVersion}.`,
      ],
    };
  }

  if (aboveNpm && npmVersion !== null) {
    return release(packageVersion, 'explicit');
  }
  if (aboveNpm && (changed || baseVersion === null)) {
    return release(packageVersion, 'initial');
  }
  if (!changed) {
    return { ok: true, publish: false, errors: [] };
  }
  if (npmVersion === null) {
    return {
      ok: false,
      publish: false,
      errors: ['metaboost-signing changed but has no npm version to patch.'],
    };
  }
  return release(bumpPatch(npmVersion), 'patch');
}

function release(version, reason) {
  return {
    ok: true,
    publish: true,
    version,
    tag: `${tagPrefix}${version}`,
    reason,
    errors: [],
  };
}

function git(args) {
  return execFileSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function errorText(error) {
  if (typeof error !== 'object' || error === null || !('stderr' in error)) return '';
  const { stderr } = error;
  if (typeof stderr === 'string') return stderr;
  if (stderr instanceof Buffer) return stderr.toString('utf8');
  return '';
}

function npmLatest(name) {
  try {
    const out = execFileSync('npm', ['view', name, 'version', '--json'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const parsed = JSON.parse(out);
    if (typeof parsed !== 'string' || !isSemver(parsed)) {
      throw new Error(`npm view ${name} returned ${out.trim()}.`);
    }
    return parsed;
  } catch (error) {
    const status =
      typeof error === 'object' && error !== null && 'status' in error ? error.status : undefined;
    const text = errorText(error);
    if (status === 1 && (text.includes('E404') || text.includes('404'))) return null;
    throw error;
  }
}

function showPackageVersion(ref) {
  try {
    const text = execFileSync(
      'git',
      ['-C', root, 'show', `${ref}:${packageDir}/package.json`],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    const parsed = JSON.parse(text);
    return typeof parsed.version === 'string' ? parsed.version : null;
  } catch {
    return null;
  }
}

function latestTag() {
  const out = git(['tag', '-l', `${tagPrefix}*`, '--sort=-v:refname']);
  if (out === '') return null;
  const tag = out.split('\n').find((name) => isSemver(name.slice(tagPrefix.length)));
  return tag ?? null;
}

function publishFilesChanged(tag) {
  const args = tag
    ? ['diff', '--name-only', tag, 'HEAD', '--', packageDir]
    : ['ls-files', '--', packageDir];
  const out = git(args);
  if (out === '') return false;
  const prefix = `${packageDir}/`;
  return out
    .split('\n')
    .some((file) => file.startsWith(prefix) && isPublishPath(file.slice(prefix.length)));
}

export function planFromGit(base) {
  const manifest = JSON.parse(readFileSync(resolve(root, packageDir, 'package.json'), 'utf8'));
  const absent = base === null || base === '' || /^0+$/.test(base);
  const tag = latestTag();
  return planSigningRelease({
    packageVersion: manifest.version,
    npmVersion: npmLatest(manifest.name),
    baseVersion: absent ? null : showPackageVersion(base),
    changed: publishFilesChanged(tag),
    hasReleaseTag: tag !== null,
  });
}

function main() {
  const baseIndex = process.argv.indexOf('--base');
  const base = process.argv[baseIndex + 1];
  if (baseIndex === -1 || base === undefined) {
    process.stderr.write('Usage: node scripts/publish/plan-signing.mjs --base <git-ref>\n');
    process.exit(1);
  }

  const result = planFromGit(base);
  if (result.ok && !result.publish && !result.tag) {
    process.stderr.write('No metaboost-signing release.\n');
  }
  if (result.publish || result.tag) {
    process.stderr.write(`metaboost-signing@${result.version} (${result.reason})\n`);
  }
  for (const error of result.errors) {
    process.stderr.write(`${error}\n`);
  }
  process.stdout.write(`${JSON.stringify(result)}\n`);
  process.exit(result.ok ? 0 : 1);
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(resolve(entry)).href) {
  main();
}
