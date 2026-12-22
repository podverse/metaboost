/**
 * Match a requested locale tag against a supported list.
 * Comparison is case-insensitive. Underscores become hyphens. An exact tag wins
 * over a language fallback, so `pt-BR` stays `pt-BR` when both `pt` and `pt-BR`
 * are supported. A language tag maps to the supported language, or to the unique
 * regional locale when that language has no bare code (`el` → `el-GR`).
 */

function normalizeLocaleTag(tag: string): string {
  return tag.trim().replaceAll('_', '-').toLowerCase();
}

function findSupportedByNormalized(
  normalized: string,
  supportedLocales: readonly string[]
): string | undefined {
  return supportedLocales.find((locale) => normalizeLocaleTag(locale) === normalized);
}

export function matchSupportedLocale(
  requested: string,
  supportedLocales: readonly string[]
): string | undefined {
  const normalizedRequested = normalizeLocaleTag(requested);
  if (normalizedRequested === '') {
    return undefined;
  }

  const exact = findSupportedByNormalized(normalizedRequested, supportedLocales);
  if (exact !== undefined) {
    return exact;
  }

  const language = normalizedRequested.split('-')[0];
  if (language === undefined || language === '') {
    return undefined;
  }

  const languageMatch = findSupportedByNormalized(language, supportedLocales);
  if (languageMatch !== undefined) {
    return languageMatch;
  }

  const regionalMatches = supportedLocales.filter((locale) =>
    normalizeLocaleTag(locale).startsWith(`${language}-`)
  );
  if (regionalMatches.length === 1) {
    return regionalMatches[0];
  }

  return undefined;
}
