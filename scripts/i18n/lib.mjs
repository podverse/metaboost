/**
 * Shared i18n catalog helpers: JSON IO, sparse override merge, and placeholder / ICU signatures.
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const SOURCE_LOCALE = 'en-US';

export const LAYERS = ['shared', 'consumer', 'management', 'mobile'];

export const REQUIRED_LOCALES = [
  'en-US',
  'es',
  'fr',
  'el-GR',
  'da',
  'de',
  'ia',
  'it',
  'ja',
  'lt',
  'nb',
  'nl',
  'oc',
  'pt',
  'pt-BR',
  'ru',
  'sv',
  'ta',
  'tr',
];

export const APP_LAYER_MERGES = {
  web: ['shared', 'consumer'],
  'management-web': ['shared', 'management'],
};

export function isCliEntry(metaUrl) {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  return pathToFileURL(path.resolve(entry)).href === metaUrl;
}

export function isJsonObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseJsonObject(filePath) {
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (!isJsonObject(parsed)) {
    throw new Error('Expected JSON object at ' + filePath);
  }
  return parsed;
}

export function writeJsonFile(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2) + '\n', 'utf8');
}

export function getLeafEntries(obj, prefix = '') {
  const entries = [];
  for (const key of Object.keys(obj)) {
    const fullKey = prefix ? prefix + '.' + key : key;
    const value = obj[key];
    if (isJsonObject(value)) {
      entries.push(...getLeafEntries(value, fullKey));
    } else {
      entries.push({ key: fullKey, value });
    }
  }
  return entries;
}

export function getLeafKeys(obj, prefix = '') {
  return getLeafEntries(obj, prefix).map((entry) => entry.key);
}

export function valueAtPath(obj, keyPath) {
  const parts = keyPath.split('.');
  let current = obj;
  for (const part of parts) {
    if (!isJsonObject(current) || !(part in current)) {
      return undefined;
    }
    current = current[part];
  }
  return current;
}

export function deepMerge(base, incoming) {
  if (!isJsonObject(base)) {
    return incoming;
  }
  if (!isJsonObject(incoming)) {
    return incoming;
  }
  const result = { ...base };
  for (const key of Object.keys(incoming)) {
    const baseValue = result[key];
    const incomingValue = incoming[key];
    if (isJsonObject(baseValue) && isJsonObject(incomingValue)) {
      result[key] = deepMerge(baseValue, incomingValue);
    } else {
      result[key] = incomingValue;
    }
  }
  return result;
}

export function catalogLayerDir(repoRoot, layer) {
  return path.join(repoRoot, 'packages', 'i18n-catalog', layer);
}

export function mergeForCompiled(originals, overrides) {
  if (!isJsonObject(originals)) {
    if (typeof overrides === 'string' && overrides !== '') {
      return overrides;
    }
    return originals;
  }
  const result = {};
  for (const key of Object.keys(originals)) {
    const originalValue = originals[key];
    const overrideValue = isJsonObject(overrides) ? overrides[key] : undefined;
    result[key] = mergeForCompiled(originalValue, overrideValue);
  }
  return result;
}

export function readOverrides(overridesPath) {
  if (!fs.existsSync(overridesPath)) {
    return {};
  }
  return parseJsonObject(overridesPath);
}

export function compileLocaleTree(originalsDir, overridesDir, locale) {
  const originals = parseJsonObject(path.join(originalsDir, locale + '.json'));
  if (locale === SOURCE_LOCALE) {
    return originals;
  }
  const compiled = mergeForCompiled(
    originals,
    readOverrides(path.join(overridesDir, locale + '.json'))
  );
  if (!isJsonObject(compiled)) {
    throw new Error('Unexpected non-object compile result for ' + locale);
  }
  return compiled;
}

/**
 * Merge originals with sparse overrides and write compiled/<locale>.json.
 * Override files on disk stay unchanged.
 */
export function compileCatalogDir(catalogDir, label) {
  const originalsDir = path.join(catalogDir, 'i18n', 'originals');
  const overridesDir = path.join(catalogDir, 'i18n', 'overrides');
  const compiledDir = path.join(catalogDir, 'i18n', 'compiled');

  if (!fs.existsSync(originalsDir)) {
    throw new Error('Originals dir not found: ' + originalsDir);
  }

  fs.mkdirSync(compiledDir, { recursive: true });

  const localeFiles = fs
    .readdirSync(originalsDir)
    .filter((fileName) => fileName.endsWith('.json'))
    .map((fileName) => fileName.replace(/\.json$/, ''));

  for (const locale of localeFiles) {
    const originalsPath = path.join(originalsDir, locale + '.json');
    const overridesPath = path.join(overridesDir, locale + '.json');
    const compiledPath = path.join(compiledDir, locale + '.json');
    const originals = parseJsonObject(originalsPath);

    if (locale === SOURCE_LOCALE) {
      writeJsonFile(compiledPath, originals);
      console.warn('[' + label + '] Compiled ' + locale + '.json (source)');
      continue;
    }

    const compiled = mergeForCompiled(originals, readOverrides(overridesPath));
    if (!isJsonObject(compiled)) {
      throw new Error('Unexpected non-object compile result for ' + label + '/' + locale);
    }
    writeJsonFile(compiledPath, compiled);
    console.warn('[' + label + '] Compiled ' + locale + '.json');
  }

  console.warn('[' + label + '] i18n compile complete');
}

const ICU_TYPE_VALUES = ['plural', 'select', 'selectordinal'];

function isIcuType(value) {
  return ICU_TYPE_VALUES.includes(value);
}

function skipWhitespace(source, index) {
  let cursor = index;
  while (cursor < source.length && /\s/.test(source[cursor] ?? '')) {
    cursor += 1;
  }
  return cursor;
}

function readIdentifier(source, index) {
  const start = skipWhitespace(source, index);
  const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(source.slice(start));
  if (match === null) {
    return null;
  }
  return { value: match[0], next: start + match[0].length };
}

function findMatchingBrace(source, openIndex) {
  let depth = 0;
  for (let cursor = openIndex; cursor < source.length; cursor += 1) {
    const char = source[cursor];
    if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        return cursor;
      }
    }
  }
  return -1;
}

export function icuSyntaxError(message) {
  let depth = 0;
  for (let cursor = 0; cursor < message.length; cursor += 1) {
    const char = message[cursor];
    if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      if (depth < 0) {
        return 'unbalanced braces';
      }
    }
  }
  if (depth !== 0) {
    return 'unbalanced braces';
  }
  return null;
}

function parseIcuCategories(body) {
  const categories = [];
  let cursor = 0;
  while (cursor < body.length) {
    cursor = skipWhitespace(body, cursor);
    if (cursor >= body.length) {
      break;
    }
    const ident = readIdentifier(body, cursor);
    if (ident === null) {
      cursor += 1;
      continue;
    }
    const afterIdent = skipWhitespace(body, ident.next);
    if (body[afterIdent] !== '{') {
      cursor = ident.next;
      continue;
    }
    const close = findMatchingBrace(body, afterIdent);
    if (close === -1) {
      break;
    }
    categories.push(ident.value);
    cursor = close + 1;
  }
  return categories;
}

function copyNestedSignature(nested, placeholders, icuVariables, icuCategories, icuTypes) {
  for (const placeholder of nested.placeholders) {
    placeholders.add(placeholder);
  }
  for (const variable of nested.icuVariables) {
    icuVariables.add(variable);
    icuCategories[variable] = nested.icuCategories[variable] ?? [];
    const nestedType = nested.icuTypes[variable];
    if (nestedType !== undefined) {
      icuTypes[variable] = nestedType;
    }
  }
}

export function extractMessageSignature(message) {
  const placeholders = new Set();
  const icuVariables = new Set();
  const icuCategories = {};
  const icuTypes = {};

  let cursor = 0;
  while (cursor < message.length) {
    const open = message.indexOf('{', cursor);
    if (open === -1) {
      break;
    }
    const close = findMatchingBrace(message, open);
    if (close === -1) {
      break;
    }

    const inner = message.slice(open + 1, close);
    const ident = readIdentifier(inner, 0);
    if (ident !== null) {
      const afterIdent = skipWhitespace(inner, ident.next);
      if (inner[afterIdent] === ',') {
        const typeIdent = readIdentifier(inner, afterIdent + 1);
        if (typeIdent !== null && isIcuType(typeIdent.value)) {
          icuVariables.add(ident.value);
          icuTypes[ident.value] = typeIdent.value;
          const afterType = skipWhitespace(inner, typeIdent.next);
          const categoryBody = inner[afterType] === ',' ? inner.slice(afterType + 1) : '';
          icuCategories[ident.value] = parseIcuCategories(categoryBody);
          copyNestedSignature(
            extractMessageSignature(categoryBody),
            placeholders,
            icuVariables,
            icuCategories,
            icuTypes
          );
          cursor = close + 1;
          continue;
        }
      } else if (afterIdent === inner.length) {
        placeholders.add(ident.value);
      }
    }

    copyNestedSignature(
      extractMessageSignature(inner),
      placeholders,
      icuVariables,
      icuCategories,
      icuTypes
    );
    cursor = close + 1;
  }

  return {
    placeholders: [...placeholders].sort(),
    icuVariables: [...icuVariables].sort(),
    icuCategories,
    icuTypes,
  };
}

function sameStringList(left, right) {
  if (left.length !== right.length) {
    return false;
  }
  return left.every((value, index) => value === right[index]);
}

function sortedCategories(categories) {
  return [...(categories ?? [])].sort();
}

function localePluralCategories(locale, icuType) {
  const ruleType = icuType === 'selectordinal' ? 'ordinal' : 'cardinal';
  return [...new Intl.PluralRules(locale, { type: ruleType }).resolvedOptions().pluralCategories];
}

function allowedPluralCategories(locale, sourceCategories, icuType) {
  const allowed = new Set(sourceCategories);
  for (const category of localePluralCategories(locale, icuType)) {
    allowed.add(category);
  }
  return allowed;
}

function pluralCategoriesMatch(sourceCategories, candidateCategories, locale, icuType) {
  if (!candidateCategories.includes('other')) {
    return false;
  }
  const allowed = allowedPluralCategories(locale, sourceCategories, icuType);
  return candidateCategories.every((category) => allowed.has(category));
}

function categoriesMatch(source, candidate, variable, locale) {
  const sourceCategories = sortedCategories(source.icuCategories[variable]);
  const candidateCategories = sortedCategories(candidate.icuCategories[variable]);
  const sourceType = source.icuTypes[variable];
  const candidateType = candidate.icuTypes[variable];
  if (sourceType !== candidateType) {
    return false;
  }
  if (locale === undefined || sourceType === undefined || sourceType === 'select') {
    return sameStringList(sourceCategories, candidateCategories);
  }
  return pluralCategoriesMatch(sourceCategories, candidateCategories, locale, sourceType);
}

export function signaturesMatch(source, candidate, locale) {
  if (!sameStringList(source.placeholders, candidate.placeholders)) {
    return false;
  }
  if (!sameStringList(source.icuVariables, candidate.icuVariables)) {
    return false;
  }
  for (const variable of source.icuVariables) {
    if (!categoriesMatch(source, candidate, variable, locale)) {
      return false;
    }
  }
  return true;
}

export function describeSignatureMismatch(key, source, candidate) {
  return (
    key +
    ': expected placeholders [' +
    source.placeholders.join(', ') +
    '] ICU [' +
    source.icuVariables.join(', ') +
    '], got placeholders [' +
    candidate.placeholders.join(', ') +
    '] ICU [' +
    candidate.icuVariables.join(', ') +
    ']'
  );
}
