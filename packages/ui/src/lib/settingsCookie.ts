/**
 * Server-safe helpers for the settings cookie. No 'use client' — safe to call from Next.js server components (e.g. layout).
 * The cookie value is a JSON object; each app should use its own cookie name (e.g. web-settings, management-settings)
 * so settings do not overlap between apps.
 */

import type { ThemeId } from '@podverse/org-tokens';

/** Themes MetaBoost offers. Each id is a `ThemeId` from `@podverse/org-tokens`. */
export const THEMES = [
  'graphite',
  'graphite-light',
  'dracula',
] as const satisfies readonly ThemeId[];

export type Theme = (typeof THEMES)[number];

/** Selected theme when the settings cookie does not name one. */
export const DEFAULT_THEME: Theme = 'graphite';

/**
 * Palette on the document element. Portaled UI inherits it.
 * The selected theme is set on the wrapper.
 */
export const DOCUMENT_THEME: Theme = 'graphite-light';

/** `dark` and `light` are spellings of the graphite themes. */
const SAVED_THEME_ALIASES: Readonly<Record<string, Theme>> = {
  dark: 'graphite',
  light: 'graphite-light',
};

export function isTheme(value: string): value is Theme {
  for (const theme of THEMES) {
    if (theme === value) {
      return true;
    }
  }
  return false;
}

function themeFromSavedId(value: string): Theme | null {
  if (isTheme(value)) {
    return value;
  }
  const alias = SAVED_THEME_ALIASES[value];
  return alias === undefined ? null : alias;
}

/**
 * Parse a settings cookie value as a JSON object. Returns {} on empty or parse failure.
 * Use in server layout: getSettingsFromCookieValue(cookies().get('web-settings')?.value)
 */
export function getSettingsFromCookieValue(value: string | undefined): Record<string, unknown> {
  if (value === undefined || value === '') return {};
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(value));
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      const record: Record<string, unknown> = {};
      for (const [key, entry] of Object.entries(parsed)) {
        record[key] = entry;
      }
      return record;
    }
    return {};
  } catch {
    return {};
  }
}

/**
 * Parse theme from a settings cookie value (JSON object with optional theme key).
 * Use in server layout: getThemeFromSettingsCookieValue(cookies().get('web-settings')?.value)
 */
export function getThemeFromSettingsCookieValue(value: string | undefined): Theme | null {
  const settings = getSettingsFromCookieValue(value);
  const theme = settings.theme;
  if (theme === undefined || typeof theme !== 'string') {
    return null;
  }
  return themeFromSavedId(theme);
}

/**
 * Parse locale from a settings cookie value (JSON object with optional locale key).
 * Returns the locale only if it is in the supported list.
 */
export function getLocaleFromSettingsCookieValue(
  value: string | undefined,
  supportedLocales: readonly string[]
): string | undefined {
  const settings = getSettingsFromCookieValue(value);
  const locale = settings.locale;
  if (locale !== undefined && typeof locale === 'string' && supportedLocales.includes(locale)) {
    return locale;
  }
  return undefined;
}
