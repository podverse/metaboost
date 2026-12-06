import { describe, expect, it } from 'vitest';

import { getThemeFromSettingsCookieValue } from './settingsCookie';

function settingsCookie(theme: string): string {
  return encodeURIComponent(JSON.stringify({ theme }));
}

describe('getThemeFromSettingsCookieValue', () => {
  it('maps a saved dark id to graphite', () => {
    expect(getThemeFromSettingsCookieValue(settingsCookie('dark'))).toBe('graphite');
  });

  it('maps a saved light id to graphite-light', () => {
    expect(getThemeFromSettingsCookieValue(settingsCookie('light'))).toBe('graphite-light');
  });

  it('keeps graphite, graphite-light, and dracula', () => {
    expect(getThemeFromSettingsCookieValue(settingsCookie('graphite'))).toBe('graphite');
    expect(getThemeFromSettingsCookieValue(settingsCookie('graphite-light'))).toBe(
      'graphite-light'
    );
    expect(getThemeFromSettingsCookieValue(settingsCookie('dracula'))).toBe('dracula');
  });

  it('returns null when the cookie has no usable theme', () => {
    expect(getThemeFromSettingsCookieValue(undefined)).toBeNull();
    expect(getThemeFromSettingsCookieValue('')).toBeNull();
    expect(getThemeFromSettingsCookieValue('%7B%7D')).toBeNull();
    expect(getThemeFromSettingsCookieValue(settingsCookie('violet'))).toBeNull();
    expect(getThemeFromSettingsCookieValue('not-json')).toBeNull();
  });
});
