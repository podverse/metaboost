/**
 * i18n compile: merge catalog layers and write app compiled output.
 * Override files stay unchanged.
 * Run from repo root: node scripts/i18n/compile.mjs [web|management-web]
 * With no argument, compiles web, management-web, and helpers-i18n.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  APP_LAYER_MERGES,
  catalogLayerDir,
  compileCatalogDir,
  compileLocaleTree,
  deepMerge,
  isCliEntry,
  LAYERS,
  REQUIRED_LOCALES,
  writeJsonFile,
} from './lib.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

function compileLayerLocales(repoRoot, layer) {
  const layerDir = catalogLayerDir(repoRoot, layer);
  const originalsDir = path.join(layerDir, 'originals');
  const overridesDir = path.join(layerDir, 'overrides');
  if (!fs.existsSync(originalsDir)) {
    throw new Error('Originals dir not found: ' + originalsDir);
  }
  const compiledByLocale = {};
  for (const locale of REQUIRED_LOCALES) {
    compiledByLocale[locale] = compileLocaleTree(originalsDir, overridesDir, locale);
  }
  return compiledByLocale;
}

export function compileLayers(repoRoot = root) {
  const compiledByLayer = {};
  for (const layer of LAYERS) {
    compiledByLayer[layer] = compileLayerLocales(repoRoot, layer);
  }
  return compiledByLayer;
}

export function writeAppCompiled(appName, compiledByLayer, repoRoot = root) {
  const layers = APP_LAYER_MERGES[appName];
  if (layers === undefined) {
    throw new Error('Unknown app: ' + appName);
  }
  const outputDir = path.join(repoRoot, 'apps', appName, 'i18n', 'compiled');
  fs.mkdirSync(outputDir, { recursive: true });
  for (const locale of REQUIRED_LOCALES) {
    const merged = layers.reduce((acc, layer) => {
      return deepMerge(acc, compiledByLayer[layer][locale] ?? {});
    }, {});
    writeJsonFile(path.join(outputDir, locale + '.json'), merged);
    console.warn('[' + appName + '] Compiled ' + locale + '.json');
  }
  console.warn('[' + appName + '] i18n compile complete');
}

export function compileApp(appName, repoRoot = root) {
  writeAppCompiled(appName, compileLayers(repoRoot), repoRoot);
}

export function compileHelpersI18n(repoRoot = root) {
  compileCatalogDir(path.join(repoRoot, 'packages', 'helpers-i18n'), 'helpers-i18n');
}

export function compileAll(repoRoot = root) {
  const compiledByLayer = compileLayers(repoRoot);
  writeAppCompiled('web', compiledByLayer, repoRoot);
  writeAppCompiled('management-web', compiledByLayer, repoRoot);
  compileHelpersI18n(repoRoot);
}

function main() {
  const appName = process.argv[2];
  try {
    if (appName === undefined) {
      compileAll();
      return;
    }
    if (appName === 'helpers-i18n') {
      compileHelpersI18n();
      return;
    }
    compileApp(appName);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

if (isCliEntry(import.meta.url)) {
  main();
}
