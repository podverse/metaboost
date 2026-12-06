'use client';

import { useTheme } from '../../../contexts/ThemeContext/index';
import { isTheme, THEMES } from '../../../lib/settingsCookie';
import { Select } from '../../form/Select/index';

export type ThemeSelectorLabels = {
  graphite: string;
  'graphite-light': string;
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
