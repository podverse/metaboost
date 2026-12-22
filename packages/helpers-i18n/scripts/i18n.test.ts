import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { compileCatalogDir, parseJsonObject, writeJsonFile } from '../../../scripts/i18n/lib.mjs';
import { collectStatus } from '../../../scripts/i18n/status.mjs';
import { validateI18nDir } from '../../../scripts/i18n/validate.mjs';

type JsonObject = { [key: string]: string | JsonObject };

type FixtureCatalog = {
  catalogDir: string;
  cleanup: () => void;
};

const ENGLISH: JsonObject = {
  media_player: {
    auto_queue: 'Auto Queue',
    greeting: 'Hello {name}',
    items: '{count, plural, one {# item} other {# items}}',
  },
};

function createFixtureCatalog(options?: {
  spanishOriginals?: JsonObject;
  spanishOverrides?: JsonObject;
}): FixtureCatalog {
  const catalogDir = fs.mkdtempSync(path.join(os.tmpdir(), 'metaboost-i18n-'));
  const originalsDir = path.join(catalogDir, 'i18n', 'originals');
  const overridesDir = path.join(catalogDir, 'i18n', 'overrides');
  writeJsonFile(path.join(originalsDir, 'en-US.json'), ENGLISH);
  writeJsonFile(path.join(originalsDir, 'es.json'), options?.spanishOriginals ?? ENGLISH);
  writeJsonFile(path.join(overridesDir, 'es.json'), options?.spanishOverrides ?? {});
  return {
    catalogDir,
    cleanup: () => {
      fs.rmSync(catalogDir, { recursive: true, force: true });
    },
  };
}

function createStatusRepo(): { repoRoot: string; cleanup: () => void } {
  const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'metaboost-i18n-status-'));
  const catalogs = [
    path.join(repoRoot, 'packages', 'i18n-catalog', 'shared'),
    path.join(repoRoot, 'packages', 'i18n-catalog', 'consumer'),
    path.join(repoRoot, 'packages', 'i18n-catalog', 'management'),
    path.join(repoRoot, 'packages', 'i18n-catalog', 'mobile'),
    path.join(repoRoot, 'packages', 'helpers-i18n', 'i18n'),
  ];
  for (const catalogDir of catalogs) {
    writeJsonFile(path.join(catalogDir, 'originals', 'en-US.json'), ENGLISH);
    writeJsonFile(path.join(catalogDir, 'originals', 'es.json'), ENGLISH);
    writeJsonFile(path.join(catalogDir, 'overrides', 'es.json'), {});
  }
  writeJsonFile(path.join(repoRoot, 'packages', 'i18n-catalog', 'shared', 'overrides', 'es.json'), {
    media_player: { auto_queue: 'Cola automática' },
  });
  return {
    repoRoot,
    cleanup: () => {
      fs.rmSync(repoRoot, { recursive: true, force: true });
    },
  };
}

describe('compileCatalogDir', () => {
  let fixture: FixtureCatalog | undefined;

  afterEach(() => {
    fixture?.cleanup();
    fixture = undefined;
  });

  it('lets a non-empty override win and leaves overrides untouched on disk', () => {
    fixture = createFixtureCatalog({
      spanishOverrides: {
        media_player: {
          auto_queue: 'Cola automática',
        },
      },
    });
    const overridesPath = path.join(fixture.catalogDir, 'i18n', 'overrides', 'es.json');
    const before = fs.readFileSync(overridesPath, 'utf8');

    compileCatalogDir(fixture.catalogDir, 'web');

    const compiled = parseJsonObject(path.join(fixture.catalogDir, 'i18n', 'compiled', 'es.json'));
    expect(compiled).toEqual({
      media_player: {
        auto_queue: 'Cola automática',
        greeting: 'Hello {name}',
        items: '{count, plural, one {# item} other {# items}}',
      },
    });
    expect(fs.readFileSync(overridesPath, 'utf8')).toBe(before);
  });
});

describe('validateI18nDir', () => {
  let fixture: FixtureCatalog | undefined;

  afterEach(() => {
    fixture?.cleanup();
    fixture = undefined;
  });

  it('accepts sparse override files, including empty objects', () => {
    fixture = createFixtureCatalog({
      spanishOverrides: {
        media_player: {
          auto_queue: 'Cola automática',
        },
      },
    });
    const result = validateI18nDir(
      path.join(fixture.catalogDir, 'i18n', 'originals'),
      path.join(fixture.catalogDir, 'i18n', 'overrides'),
      'web'
    );
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it('rejects extra override keys, empty override strings, and placeholder mismatches', () => {
    fixture = createFixtureCatalog({
      spanishOriginals: {
        media_player: {
          auto_queue: 'Cola automática',
          greeting: 'Hola',
          items: '{count, plural, one {# elemento} other {# elementos}}',
        },
      },
      spanishOverrides: {
        media_player: {
          auto_queue: '',
          unknown_key: 'Nope',
        },
      },
    });
    const result = validateI18nDir(
      path.join(fixture.catalogDir, 'i18n', 'originals'),
      path.join(fixture.catalogDir, 'i18n', 'overrides'),
      'web'
    );
    expect(result.ok).toBe(false);
    expect(result.errors.some((error) => error.includes('empty value'))).toBe(true);
    expect(result.errors.some((error) => error.includes('extra key'))).toBe(true);
    expect(result.errors.some((error) => error.includes('greeting'))).toBe(true);
  });

  it('still enforces originals key order against en-US', () => {
    fixture = createFixtureCatalog({
      spanishOriginals: {
        media_player: {
          greeting: 'Hola {name}',
          auto_queue: 'Cola automática',
          items: '{count, plural, one {# elemento} other {# elementos}}',
        },
      },
    });
    const result = validateI18nDir(
      path.join(fixture.catalogDir, 'i18n', 'originals'),
      path.join(fixture.catalogDir, 'i18n', 'overrides'),
      'web'
    );
    expect(result.ok).toBe(false);
    expect(result.errors.some((error) => error.includes('different order'))).toBe(true);
  });
});

describe('collectStatus', () => {
  let repo: { repoRoot: string; cleanup: () => void } | undefined;

  afterEach(() => {
    repo?.cleanup();
    repo = undefined;
  });

  it('reports en-US as fully verified and counts sparse overrides for other locales', () => {
    repo = createStatusRepo();
    const report = collectStatus(repo.repoRoot, true);
    const english = report.locales.find((row) => row.locale === 'en-US');
    const spanish = report.locales.find((row) => row.locale === 'es');

    expect(english).toEqual({
      locale: 'en-US',
      totalKeys: 15,
      humanVerified: 15,
      needsReview: 0,
      verifiedPercent: 100,
    });
    expect(spanish?.humanVerified).toBe(1);
    expect(spanish?.needsReview).toBe(14);
    expect(spanish?.totalKeys).toBe(15);

    const spanishShared = report.components?.find(
      (row) => row.component === 'shared' && row.locale === 'es'
    );
    expect(spanishShared?.humanVerified).toBe(1);
    expect(spanishShared?.totalKeys).toBe(3);
  });
});
