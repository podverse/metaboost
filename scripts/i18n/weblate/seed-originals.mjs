/**
 * Upload catalog originals to Hosted Weblate as fuzzy drafts.
 * Run from repo root: node scripts/i18n/weblate/seed-originals.mjs [--dry-run] [--component slug] [--locale code]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { isCliEntry, SOURCE_LOCALE } from '../lib.mjs';
import { isRecord, joinUrl, pollTask, weblateGetAllow404, weblateRequest } from './api.mjs';
import { COMPONENTS } from './configure.mjs';
import { redactSecret, resolveWeblateConfig } from './env.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '../../..');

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

function isComponentSlug(value) {
  return COMPONENTS.some((component) => component.slug === value);
}

function isRequiredLocale(value) {
  return REQUIRED_LOCALES.includes(value);
}

function originalsPath(repoRoot, component, locale) {
  return path.join(repoRoot, component.catalogPath, 'originals', `${locale}.json`);
}

export function weblateLanguageCode(locale) {
  if (locale === 'el-GR') {
    return 'el';
  }
  return locale.replaceAll('-', '_');
}

export function seedUploadUrl(config, componentSlug, locale) {
  return joinUrl(
    config.url,
    `/api/translations/${encodeURIComponent(config.project)}/${encodeURIComponent(componentSlug)}/${encodeURIComponent(weblateLanguageCode(locale))}/file/`
  );
}

export function seedTranslationUrl(config, componentSlug, locale) {
  return joinUrl(
    config.url,
    `/api/translations/${encodeURIComponent(config.project)}/${encodeURIComponent(componentSlug)}/${encodeURIComponent(weblateLanguageCode(locale))}/`
  );
}

function translationCount(payload, key) {
  if (!isRecord(payload) || typeof payload[key] !== 'number') {
    return 0;
  }
  return payload[key];
}

async function translationAlreadySeeded(target, config, fetchImpl) {
  const payload = await weblateGetAllow404(
    seedTranslationUrl(config, target.component, target.locale),
    {
      fetchImpl,
      token: config.token,
    }
  );
  const total = translationCount(payload, 'total');
  const translated = translationCount(payload, 'translated');
  const fuzzy = translationCount(payload, 'fuzzy');
  return total > 0 && translated + fuzzy >= total;
}

export function listSeedTargets(options = {}) {
  const repoRoot = options.repoRoot ?? DEFAULT_REPO_ROOT;
  const components =
    options.component === undefined
      ? COMPONENTS
      : COMPONENTS.filter((component) => component.slug === options.component);
  if (options.component !== undefined && !isComponentSlug(options.component)) {
    throw new Error(`Unknown component ${options.component}`);
  }
  const locales =
    options.locale === undefined
      ? REQUIRED_LOCALES.filter((locale) => locale !== SOURCE_LOCALE)
      : [options.locale];

  const targets = [];
  for (const component of components) {
    for (const locale of locales) {
      if (locale === SOURCE_LOCALE) {
        continue;
      }
      if (!isRequiredLocale(locale)) {
        throw new Error(`Unknown locale ${locale}`);
      }
      const filePath = originalsPath(repoRoot, component, locale);
      if (!fs.existsSync(filePath)) {
        throw new Error(`Missing originals file ${filePath}`);
      }
      targets.push({ component: component.slug, locale, filePath });
    }
  }
  return targets;
}

async function uploadTarget(target, config, fetchImpl) {
  const endpoint = seedUploadUrl(config, target.component, target.locale);
  const body = new FormData();
  body.set('method', 'fuzzy');
  body.set('conflicts', 'ignore');
  body.set('background', 'true');
  body.set('file', new Blob([fs.readFileSync(target.filePath)]), `${target.locale}.json`);

  const response = await weblateRequest(endpoint, {
    fetchImpl,
    token: config.token,
    method: 'POST',
    body,
  });

  if (response.status !== 202 && !response.ok) {
    const text = await response.text();
    throw new Error(
      `Weblate upload failed for ${target.component}/${target.locale} (${response.status}): ${redactSecret(text, config.token)}`
    );
  }

  const payload = await response.json();
  if (!isRecord(payload) || !('task_url' in payload)) {
    throw new Error(
      `Weblate upload for ${target.component}/${target.locale} did not return task_url`
    );
  }
  const taskUrl = payload.task_url;
  if (typeof taskUrl !== 'string' || taskUrl === '') {
    throw new Error(
      `Weblate upload for ${target.component}/${target.locale} returned an empty task_url`
    );
  }
  await pollTask(taskUrl, config.token, fetchImpl);
}

export async function seedOriginals(options = {}) {
  const targets = listSeedTargets(options);

  if (options.dryRun === true) {
    return targets;
  }

  const config = await resolveWeblateConfig(options);
  const fetchImpl = options.fetchImpl ?? fetch;
  const uploaded = [];

  for (const target of targets) {
    if (await translationAlreadySeeded(target, config, fetchImpl)) {
      continue;
    }
    await uploadTarget(target, config, fetchImpl);
    uploaded.push(target);
  }
  return uploaded;
}

function hasFlag(args, flag) {
  return args.includes(flag);
}

function readFlagValue(args, flag) {
  const index = args.indexOf(flag);
  if (index === -1) {
    return undefined;
  }
  return args[index + 1];
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = hasFlag(args, '--dry-run');
  const component = readFlagValue(args, '--component');
  const locale = readFlagValue(args, '--locale');

  try {
    const targets = listSeedTargets({ component, locale });
    if (dryRun) {
      console.info(`Dry run: ${targets.length} originals files would be uploaded`);
      for (const target of targets) {
        console.info(`- ${target.component}/${target.locale}: ${target.filePath}`);
      }
      return;
    }
    const uploaded = await seedOriginals({ component, locale });
    const skipped = targets.length - uploaded.length;
    console.info(
      `Seeded ${uploaded.length} originals files to Weblate; skipped ${skipped} already seeded`
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Weblate seed failed';
    console.error(message);
    process.exit(1);
  }
}

if (isCliEntry(import.meta.url)) {
  void main();
}
