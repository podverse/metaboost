/**
 * i18n validate: originals key parity and key order against en-US; no empty original values;
 * sparse overrides; placeholder, ICU, and markup parity.
 * Run from repo root: node scripts/i18n/validate.mjs [layer|helpers-i18n]
 * If omitted, validates catalog layers, duplicate key paths, and helpers-i18n.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  describeSignatureMismatch,
  extractMessageSignature,
  getLeafEntries,
  getLeafKeys,
  icuSyntaxError,
  isCliEntry,
  isJsonObject,
  LAYERS,
  parseJsonObject,
  REQUIRED_LOCALES,
  signaturesMatch,
  SOURCE_LOCALE,
  valueAtPath,
} from './lib.mjs';
import { describeMarkupMismatch } from './markup.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

function keysOrderMismatch(enUsKeysOrdered, localeKeysOrdered) {
  if (enUsKeysOrdered.length !== localeKeysOrdered.length) {
    return true;
  }
  for (let i = 0; i < enUsKeysOrdered.length; i++) {
    if (enUsKeysOrdered[i] !== localeKeysOrdered[i]) {
      return true;
    }
  }
  return false;
}

function collectNonStringLeaves(obj, fileLabel, errors) {
  for (const entry of getLeafEntries(obj)) {
    if (typeof entry.value !== 'string') {
      errors.push(fileLabel + ': non-string value for "' + entry.key + '"');
    }
  }
}

function checkEmptyOriginals(obj, fileLabel, errors) {
  for (const entry of getLeafEntries(obj)) {
    if (entry.value === '' || entry.value === undefined) {
      errors.push(fileLabel + ': empty value for "' + entry.key + '"');
    }
  }
}

function checkMessageSyntaxAndParity(source, candidate, fileLabel, locale, errors) {
  for (const entry of getLeafEntries(candidate)) {
    if (typeof entry.value !== 'string' || entry.value === '') {
      continue;
    }
    const syntaxError = icuSyntaxError(entry.value);
    if (syntaxError !== null) {
      errors.push(fileLabel + ': ' + syntaxError + ' at "' + entry.key + '"');
      continue;
    }
    const sourceValue = valueAtPath(source, entry.key);
    if (typeof sourceValue !== 'string') {
      continue;
    }
    const sourceSignature = extractMessageSignature(sourceValue);
    const candidateSignature = extractMessageSignature(entry.value);
    if (!signaturesMatch(sourceSignature, candidateSignature, locale)) {
      errors.push(
        fileLabel + ' ' + describeSignatureMismatch(entry.key, sourceSignature, candidateSignature)
      );
    }
    const markupMismatch = describeMarkupMismatch(entry.key, sourceValue, entry.value);
    if (markupMismatch !== null) {
      errors.push(fileLabel + ' ' + markupMismatch);
    }
  }
}

function validateOverrideTree(originals, overrides, fileLabel, errors, prefix = '') {
  if (!isJsonObject(overrides)) {
    if (typeof overrides !== 'string') {
      errors.push(fileLabel + ': non-string value for "' + (prefix || '(root)') + '"');
      return;
    }
    if (overrides === '') {
      errors.push(fileLabel + ': empty value for "' + prefix + '"');
    }
    if (typeof originals !== 'string' && prefix !== '') {
      errors.push(fileLabel + ': extra key "' + prefix + '"');
    }
    return;
  }

  if (!isJsonObject(originals) && prefix !== '') {
    errors.push(fileLabel + ': extra key "' + prefix + '"');
  }

  for (const key of Object.keys(overrides)) {
    const fullKey = prefix ? prefix + '.' + key : key;
    const overrideValue = overrides[key];
    const originalValue = isJsonObject(originals) ? originals[key] : undefined;
    if (originalValue === undefined) {
      errors.push(fileLabel + ': extra key "' + fullKey + '"');
      continue;
    }
    if (overrideValue === undefined) {
      continue;
    }
    validateOverrideTree(originalValue, overrideValue, fileLabel, errors, fullKey);
  }
}

export function validateI18nDir(originalsDir, overridesDir, label) {
  if (!fs.existsSync(originalsDir)) {
    return { label, ok: false, errors: ['originals dir not found: ' + originalsDir] };
  }
  const enPath = path.join(originalsDir, SOURCE_LOCALE + '.json');
  if (!fs.existsSync(enPath)) {
    return { label, ok: false, errors: ['en-US.json not found in originals'] };
  }

  const errors = [];
  let enUs;
  try {
    enUs = parseJsonObject(enPath);
  } catch (error) {
    return {
      label,
      ok: false,
      errors: [error instanceof Error ? error.message : 'originals/en-US.json is invalid'],
    };
  }

  const enUsKeysOrdered = getLeafKeys(enUs);
  const enUsKeys = new Set(enUsKeysOrdered);
  collectNonStringLeaves(enUs, 'originals/en-US.json', errors);
  checkEmptyOriginals(enUs, 'originals/en-US.json', errors);
  for (const entry of getLeafEntries(enUs)) {
    if (typeof entry.value === 'string') {
      const syntaxError = icuSyntaxError(entry.value);
      if (syntaxError !== null) {
        errors.push('originals/en-US.json: ' + syntaxError + ' at "' + entry.key + '"');
      }
    }
  }

  const sourceOverridePath = path.join(overridesDir, SOURCE_LOCALE + '.json');
  if (fs.existsSync(sourceOverridePath)) {
    errors.push('overrides/en-US.json must not exist');
  }

  const localeFiles = fs
    .readdirSync(originalsDir)
    .filter((fileName) => fileName.endsWith('.json'))
    .map((fileName) => fileName.replace(/\.json$/, ''));

  for (const locale of localeFiles) {
    if (locale === SOURCE_LOCALE) {
      continue;
    }
    const filePath = path.join(originalsDir, locale + '.json');
    let data;
    try {
      data = parseJsonObject(filePath);
    } catch (error) {
      errors.push(
        error instanceof Error ? error.message : 'originals/' + locale + '.json is invalid'
      );
      continue;
    }
    const keysOrdered = getLeafKeys(data);
    const keys = new Set(keysOrdered);
    for (const key of enUsKeys) {
      if (!keys.has(key)) {
        errors.push('originals/' + locale + '.json: missing key "' + key + '" (present in en-US)');
      }
    }
    for (const key of keys) {
      if (!enUsKeys.has(key)) {
        errors.push('originals/' + locale + '.json: extra key "' + key + '" (not in en-US)');
      }
    }
    if (keysOrderMismatch(enUsKeysOrdered, keysOrdered)) {
      errors.push('originals/' + locale + '.json: keys in different order than en-US.json');
    }
    collectNonStringLeaves(data, 'originals/' + locale + '.json', errors);
    checkEmptyOriginals(data, 'originals/' + locale + '.json', errors);
    checkMessageSyntaxAndParity(enUs, data, 'originals/' + locale + '.json', locale, errors);

    const overridesPath = path.join(overridesDir, locale + '.json');
    if (!fs.existsSync(overridesPath)) {
      errors.push('overrides/' + locale + '.json is missing');
      continue;
    }
    let overrides;
    try {
      overrides = parseJsonObject(overridesPath);
    } catch (error) {
      errors.push(
        error instanceof Error ? error.message : 'overrides/' + locale + '.json is invalid'
      );
      continue;
    }
    collectNonStringLeaves(overrides, 'overrides/' + locale + '.json', errors);
    validateOverrideTree(enUs, overrides, 'overrides/' + locale + '.json', errors);
    checkMessageSyntaxAndParity(enUs, overrides, 'overrides/' + locale + '.json', locale, errors);
  }

  if (fs.existsSync(overridesDir)) {
    const overrideFiles = fs
      .readdirSync(overridesDir)
      .filter((fileName) => fileName.endsWith('.json'))
      .map((fileName) => fileName.replace(/\.json$/, ''));
    for (const locale of overrideFiles) {
      if (locale === SOURCE_LOCALE) {
        continue;
      }
      if (!localeFiles.includes(locale)) {
        errors.push('overrides/' + locale + '.json has no matching originals/' + locale + '.json');
      }
    }
  }

  return { label, ok: errors.length === 0, errors };
}

function missingRequiredLocales(originalsDir) {
  const errors = [];
  for (const locale of REQUIRED_LOCALES) {
    if (!fs.existsSync(path.join(originalsDir, locale + '.json'))) {
      errors.push('originals/' + locale + '.json is missing');
    }
  }
  return errors;
}

export function validateLayer(layerName, repoRoot = root) {
  const layerDir = path.join(repoRoot, 'packages', 'i18n-catalog', layerName);
  const originalsDir = path.join(layerDir, 'originals');
  const result = validateI18nDir(originalsDir, path.join(layerDir, 'overrides'), layerName);
  const missing = missingRequiredLocales(originalsDir);
  const errors = [...missing, ...result.errors];
  return { label: layerName, ok: errors.length === 0, errors };
}

function collectLayerKeys(repoRoot, layerName, locale) {
  const originalsPath = path.join(
    repoRoot,
    'packages',
    'i18n-catalog',
    layerName,
    'originals',
    locale + '.json'
  );
  if (!fs.existsSync(originalsPath)) {
    return new Set();
  }
  return new Set(getLeafKeys(parseJsonObject(originalsPath)));
}

function overlappingKeys(left, right) {
  return [...left].filter((key) => right.has(key));
}

export function validateLayerDuplicates(repoRoot = root) {
  const errors = [];
  const mergePairs = [
    ['shared', 'consumer'],
    ['shared', 'management'],
    ['shared', 'mobile'],
    ['consumer', 'mobile'],
    ['management', 'mobile'],
  ];
  for (const locale of REQUIRED_LOCALES) {
    const keysByLayer = {};
    for (const layer of LAYERS) {
      keysByLayer[layer] = collectLayerKeys(repoRoot, layer, locale);
    }
    for (const [left, right] of mergePairs) {
      const dupes = overlappingKeys(keysByLayer[left], keysByLayer[right]);
      if (dupes.length > 0) {
        errors.push(
          'duplicate keys in ' +
            left +
            '+' +
            right +
            ' (' +
            locale +
            '): ' +
            dupes.slice(0, 5).join(', ')
        );
      }
    }
  }
  return { label: 'layer-duplicates', ok: errors.length === 0, errors };
}

export function validateHelpersI18n(repoRoot = root) {
  const pkgDir = path.join(repoRoot, 'packages', 'helpers-i18n');
  const originalsDir = path.join(pkgDir, 'i18n', 'originals');
  const result = validateI18nDir(
    originalsDir,
    path.join(pkgDir, 'i18n', 'overrides'),
    'helpers-i18n'
  );
  const missing = missingRequiredLocales(originalsDir);
  const errors = [...missing, ...result.errors];
  return { label: 'helpers-i18n', ok: errors.length === 0, errors };
}

export function validateAll(repoRoot = root) {
  return [
    ...LAYERS.map((layer) => validateLayer(layer, repoRoot)),
    validateLayerDuplicates(repoRoot),
    validateHelpersI18n(repoRoot),
  ];
}

function printResult(result) {
  if (result.ok) {
    console.warn('[' + result.label + '] i18n validate OK');
    return false;
  }
  console.error('[' + result.label + '] i18n validate failed:');
  for (const error of result.errors) {
    console.error('  - ' + error);
  }
  return true;
}

function main() {
  const appNameArg = process.argv[2];
  let failed = false;

  if (appNameArg === 'helpers-i18n') {
    failed = printResult(validateHelpersI18n()) || failed;
  } else if (appNameArg !== undefined) {
    failed = printResult(validateLayer(appNameArg)) || failed;
  } else {
    for (const result of validateAll()) {
      failed = printResult(result) || failed;
    }
  }

  process.exit(failed ? 1 : 0);
}

if (isCliEntry(import.meta.url)) {
  main();
}
