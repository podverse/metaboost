import type { Preview } from '@storybook/react-vite';
import React from 'react';

import { ThemeProvider } from '../src/contexts/ThemeContext/index';
import type { Theme } from '../src/lib/settingsCookie';
import { DEFAULT_THEME, DOCUMENT_THEME, isTheme, THEMES } from '../src/lib/settingsCookie';

import '@fortawesome/fontawesome-free/css/all.min.css';
import '../src/styles/index.scss';
import './preview.scss';

const themeToolbarTitles: Record<Theme, string> = {
  graphite: 'Graphite',
  'graphite-light': 'Graphite Light',
  dracula: 'Dracula',
};

const themeToolbarItems = THEMES.map((value) => ({
  value,
  title: themeToolbarTitles[value],
}));

function ThemeCanvas({ theme, children }: { theme: Theme; children: React.ReactNode }) {
  React.useEffect(() => {
    document.documentElement.setAttribute('data-ui-theme', DOCUMENT_THEME);
  }, []);

  return (
    <ThemeProvider key={theme} defaultTheme={theme} storageKey="storybook-theme">
      <div className="previewWrapper">{children}</div>
    </ThemeProvider>
  );
}

const preview: Preview = {
  initialGlobals: {
    theme: DEFAULT_THEME,
  },
  globalTypes: {
    theme: {
      name: 'Theme',
      description: 'Theme for the canvas (from project THEMES)',
      toolbar: {
        icon: 'circlehollow',
        items: themeToolbarItems,
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    (Story, context) => {
      const raw: unknown = context.globals.theme;
      const theme: Theme = typeof raw === 'string' && isTheme(raw) ? raw : DEFAULT_THEME;
      return (
        <ThemeCanvas theme={theme}>
          <Story />
        </ThemeCanvas>
      );
    },
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
