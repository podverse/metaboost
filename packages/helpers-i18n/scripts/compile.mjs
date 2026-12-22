/**
 * Backend i18n compile: merge originals + sparse overrides into compiled.
 * Override files stay unchanged. Same three-tier pattern as apps (web, management-web).
 * Run from package root: node scripts/compile.mjs
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { compileCatalogDir, isCliEntry } from '../../../scripts/i18n/lib.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.resolve(__dirname, '..');

export function compileHelpersI18n(catalogDir = pkgRoot) {
  compileCatalogDir(catalogDir, 'helpers-i18n');
}

function main() {
  try {
    compileHelpersI18n();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

if (isCliEntry(import.meta.url)) {
  main();
}
