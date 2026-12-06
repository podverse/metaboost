import type { Meta, StoryObj } from '@storybook/react-vite';

import { ThemeProvider } from '../../../contexts/ThemeContext/index';
import { ThemeSelector } from './ThemeSelector';

const meta: Meta<typeof ThemeSelector> = {
  component: ThemeSelector,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <ThemeProvider>
        <Story />
      </ThemeProvider>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof ThemeSelector>;

const themeLabels = {
  graphite: 'Graphite',
  'graphite-light': 'Graphite Light',
  dracula: 'Dracula',
  groupAriaLabel: 'Theme',
};

export const Default: Story = {
  args: {
    labels: themeLabels,
  },
};
