'use client';

import { useTheme } from '../../../contexts/ThemeContext/index';
import type { Theme } from '../../../lib/settingsCookie';
import { THEMES } from '../../../lib/settingsCookie';
import { Select } from '../../form/Select/index';

function isTheme(value: string): value is Theme {
  return THEMES.includes(value as Theme);
}

export type ThemeSelectorLabels = {
  light: string;
  dark: string;
  dracula: string;
  groupAriaLabel: string;
};

export type ThemeSelectorProps = {
  /** Visible field label. Omitted when the control should have no visible label. */
  label?: string;
  labels: ThemeSelectorLabels;
};

export function ThemeSelector({ label, labels }: ThemeSelectorProps) {
  const { theme, setTheme } = useTheme();
  const options = THEMES.map((value) => ({ value, label: labels[value] }));
  return (
    <Select
      options={options}
      value={theme}
      onChange={(value) => {
        if (isTheme(value)) setTheme(value);
      }}
      label={label}
      aria-label={label ?? labels.groupAriaLabel}
    />
  );
}
