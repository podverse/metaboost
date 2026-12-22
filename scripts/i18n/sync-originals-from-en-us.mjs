/**
 * Sync originals from en-US: add missing keys to each locale's originals as English stubs.
 * Preserves key order to match en-US so validate (key order) passes.
 * Agents or people then replace those stubs with the target language.
 * Run from repo root: node scripts/i18n/sync-originals-from-en-us.mjs <target>
 * Targets: shared | consumer | management | mobile | helpers-i18n
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { isCliEntry, isJsonObject, parseJsonObject, SOURCE_LOCALE, writeJsonFile } from './lib.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

const TARGETS = ['shared', 'consumer', 'management', 'mobile', 'helpers-i18n'];

function getOriginalsDir(target, repoRoot) {
  if (target === 'helpers-i18n') {
    return path.join(repoRoot, 'packages', 'helpers-i18n', 'i18n', 'originals');
  }
  return path.join(repoRoot, 'packages', 'i18n-catalog', target, 'originals');
}

/**
 * Deep-merge so result has all keys from enUs in en-US order.
 * Existing locale values stay. Missing keys copy the English stub.
 */
export function mergeOriginalsFromEnUs(enUs, locale) {
  if (!isJsonObject(enUs)) {
    if (locale !== undefined && locale !== null) {
      return locale;
    }
    return enUs;
  }
  const result = {};
  for (const key of Object.keys(enUs)) {
    const enVal = enUs[key];
    const localeVal = isJsonObject(locale) ? locale[key] : undefined;
    if (isJsonObject(enVal)) {
      result[key] = mergeOriginalsFromEnUs(enVal, localeVal);
    } else if (localeVal !== undefined && localeVal !== null) {
      result[key] = localeVal;
    } else {
      result[key] = enVal;
    }
  }
  return result;
}

export function syncOriginalsFromEnUs(target, repoRoot = root) {
  if (!TARGETS.includes(target)) {
    throw new Error('Unknown target: ' + target);
  }
  const originalsDir = getOriginalsDir(target, repoRoot);
  if (!fs.existsSync(originalsDir)) {
    throw new Error('Originals dir not found: ' + originalsDir);
  }

  const enUsPath = path.join(originalsDir, SOURCE_LOCALE + '.json');
  if (!fs.existsSync(enUsPath)) {
    throw new Error(SOURCE_LOCALE + '.json not found in ' + originalsDir);
  }

  const enUs = parseJsonObject(enUsPath);
  const localeFiles = fs
    .readdirSync(originalsDir)
    .filter((fileName) => fileName.endsWith('.json'))
    .map((fileName) => fileName.replace(/\.json$/, ''));

  for (const locale of localeFiles) {
    if (locale === SOURCE_LOCALE) {
      continue;
    }
    const localePath = path.join(originalsDir, locale + '.json');
    let existing = {};
    if (fs.existsSync(localePath)) {
      existing = parseJsonObject(localePath);
    }
    const merged = mergeOriginalsFromEnUs(enUs, existing);
    writeJsonFile(localePath, merged);
    console.warn('[' + target + '] Synced originals/' + locale + '.json from en-US');
  }

  console.warn('[' + target + '] sync-originals-from-en-us complete');
}

function main() {
  const target = process.argv[2];
  if (!target || !TARGETS.includes(target)) {
    console.error('Usage: node scripts/i18n/sync-originals-from-en-us.mjs <target>');
    console.error('Targets: ' + TARGETS.join(' | '));
    process.exit(1);
  }
  try {
    syncOriginalsFromEnUs(target);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

if (isCliEntry(import.meta.url)) {
  main();
}
