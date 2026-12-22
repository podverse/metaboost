/**
 * i18n status: per-locale human-verified vs needs-review counts across catalog layers
 * and helpers-i18n. en-US is the 100% baseline.
 * Run from repo root: node scripts/i18n/status.mjs [--by-component] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { getLeafEntries, getLeafKeys, isCliEntry, parseJsonObject, SOURCE_LOCALE } from './lib.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

export const COMPONENTS = [
  { name: 'shared', catalogDir: ['packages', 'i18n-catalog', 'shared'] },
  { name: 'consumer', catalogDir: ['packages', 'i18n-catalog', 'consumer'] },
  { name: 'management', catalogDir: ['packages', 'i18n-catalog', 'management'] },
  { name: 'mobile', catalogDir: ['packages', 'i18n-catalog', 'mobile'] },
  { name: 'helpers-i18n', catalogDir: ['packages', 'helpers-i18n', 'i18n'] },
];

function catalogPath(repoRoot, component, section, locale) {
  return path.join(repoRoot, ...component.catalogDir, section, locale + '.json');
}

function listLocales(repoRoot) {
  const locales = new Set([SOURCE_LOCALE]);
  for (const component of COMPONENTS) {
    const originalsDir = path.join(repoRoot, ...component.catalogDir, 'originals');
    if (!fs.existsSync(originalsDir)) {
      continue;
    }
    for (const fileName of fs.readdirSync(originalsDir)) {
      if (fileName.endsWith('.json')) {
        locales.add(fileName.replace(/\.json$/, ''));
      }
    }
  }
  const rest = [...locales].filter((locale) => locale !== SOURCE_LOCALE).sort();
  return [SOURCE_LOCALE, ...rest];
}

function countComponent(repoRoot, component, locale) {
  const originalsPath = catalogPath(repoRoot, component, 'originals', SOURCE_LOCALE);
  const totalKeys = fs.existsSync(originalsPath)
    ? getLeafKeys(parseJsonObject(originalsPath)).length
    : 0;

  if (locale === SOURCE_LOCALE) {
    return { totalKeys, humanVerified: totalKeys };
  }

  const overridesPath = catalogPath(repoRoot, component, 'overrides', locale);
  if (!fs.existsSync(overridesPath)) {
    return { totalKeys, humanVerified: 0 };
  }

  const humanVerified = getLeafEntries(parseJsonObject(overridesPath)).filter(
    (entry) => typeof entry.value === 'string' && entry.value !== ''
  ).length;

  return { totalKeys, humanVerified };
}

function toStatus(locale, totalKeys, humanVerified) {
  const needsReview = Math.max(totalKeys - humanVerified, 0);
  const verifiedPercent =
    totalKeys === 0 ? 100 : Math.round((humanVerified / totalKeys) * 1000) / 10;
  return {
    locale,
    totalKeys,
    humanVerified,
    needsReview,
    verifiedPercent: locale === SOURCE_LOCALE ? 100 : verifiedPercent,
  };
}

export function collectStatus(repoRoot = root, byComponent = false) {
  const locales = [];
  const components = [];

  for (const locale of listLocales(repoRoot)) {
    let totalKeys = 0;
    let humanVerified = 0;
    for (const component of COMPONENTS) {
      const counts = countComponent(repoRoot, component, locale);
      totalKeys += counts.totalKeys;
      humanVerified += counts.humanVerified;
      if (byComponent) {
        components.push({
          component: component.name,
          ...toStatus(locale, counts.totalKeys, counts.humanVerified),
        });
      }
    }
    locales.push(toStatus(locale, totalKeys, humanVerified));
  }

  return byComponent ? { locales, components } : { locales };
}

function formatPercent(value) {
  return value + '%';
}

export function printReport(report, byComponent) {
  console.info('locale\ttotal\thuman-verified\tneeds-review\tverified');
  for (const locale of report.locales) {
    console.info(
      locale.locale +
        '\t' +
        locale.totalKeys +
        '\t' +
        locale.humanVerified +
        '\t' +
        locale.needsReview +
        '\t' +
        formatPercent(locale.verifiedPercent)
    );
  }

  if (byComponent && report.components !== undefined) {
    console.info('');
    console.info('component\tlocale\ttotal\thuman-verified\tneeds-review\tverified');
    for (const row of report.components) {
      console.info(
        row.component +
          '\t' +
          row.locale +
          '\t' +
          row.totalKeys +
          '\t' +
          row.humanVerified +
          '\t' +
          row.needsReview +
          '\t' +
          formatPercent(row.verifiedPercent)
      );
    }
  }
}

function hasFlag(args, flag) {
  return args.includes(flag);
}

function main() {
  const args = process.argv.slice(2);
  const byComponent = hasFlag(args, '--by-component');
  const asJson = hasFlag(args, '--json');
  const report = collectStatus(root, byComponent || asJson);

  if (asJson) {
    console.info(JSON.stringify(report, null, 2));
    return;
  }

  printReport(report, byComponent);
}

if (isCliEntry(import.meta.url)) {
  main();
}
