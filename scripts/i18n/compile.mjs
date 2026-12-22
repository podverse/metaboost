/**
 * i18n compile: merge originals + sparse overrides into compiled. Override files stay unchanged.
 * Run from repo root: node scripts/i18n/compile.mjs <appName>
 * Example: node scripts/i18n/compile.mjs web
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { compileCatalogDir, isCliEntry } from './lib.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

export function compileApp(appName, repoRoot = root) {
  compileCatalogDir(path.join(repoRoot, 'apps', appName), appName);
}

function main() {
  const appName = process.argv[2];
  if (!appName) {
    console.error('Usage: node scripts/i18n/compile.mjs <appName> (e.g. web or management-web)');
    process.exit(1);
  }
  try {
    compileApp(appName);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

if (isCliEntry(import.meta.url)) {
  main();
}
