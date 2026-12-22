import { describe, expect, it } from 'vitest';

import { ALL_AVAILABLE_LOCALES } from './constants.js';
import { matchSupportedLocale } from './matchSupportedLocale.js';

describe('matchSupportedLocale', () => {
  it('maps Greek aliases to el-GR', () => {
    expect(matchSupportedLocale('el', ALL_AVAILABLE_LOCALES)).toBe('el-GR');
    expect(matchSupportedLocale('el-GR', ALL_AVAILABLE_LOCALES)).toBe('el-GR');
    expect(matchSupportedLocale('EL_gr', ALL_AVAILABLE_LOCALES)).toBe('el-GR');
  });

  it('maps Norwegian aliases to nb', () => {
    expect(matchSupportedLocale('nb-NO', ALL_AVAILABLE_LOCALES)).toBe('nb');
    expect(matchSupportedLocale('nb_NO', ALL_AVAILABLE_LOCALES)).toBe('nb');
  });

  it('lets exact pt-BR win over base pt', () => {
    expect(matchSupportedLocale('pt-BR', ALL_AVAILABLE_LOCALES)).toBe('pt-BR');
    expect(matchSupportedLocale('pt_br', ALL_AVAILABLE_LOCALES)).toBe('pt-BR');
    expect(matchSupportedLocale('pt', ALL_AVAILABLE_LOCALES)).toBe('pt');
    expect(matchSupportedLocale('pt-PT', ALL_AVAILABLE_LOCALES)).toBe('pt');
  });

  it('maps English variants to en-US and returns undefined when nothing matches', () => {
    expect(matchSupportedLocale('en', ALL_AVAILABLE_LOCALES)).toBe('en-US');
    expect(matchSupportedLocale('en-GB', ALL_AVAILABLE_LOCALES)).toBe('en-US');
    expect(matchSupportedLocale('zz', ALL_AVAILABLE_LOCALES)).toBeUndefined();
    expect(matchSupportedLocale('', ALL_AVAILABLE_LOCALES)).toBeUndefined();
  });
});
