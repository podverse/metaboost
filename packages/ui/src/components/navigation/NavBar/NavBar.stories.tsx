import type { Meta, StoryObj } from '@storybook/react-vite';

import { NavBar } from './NavBar';

const meta: Meta<typeof NavBar> = {
  component: NavBar,
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text' },
    loginHref: { control: 'text' },
  },
};

export default meta;

type Story = StoryObj<typeof NavBar>;

const headerLabels = {
  logout: 'Logout',
  logIn: 'Log in',
  userMenuAria: 'User menu',
  emptyUserLabel: '—',
};

export const WithUser: Story = {
  args: {
    title: 'App name',
    homeHref: '#',
    user: { displayName: 'Jane Doe', email: 'jane@example.com', username: null },
    onLogout: () => {},
    navItems: [
      { href: '#dashboard', label: 'Dashboard' },
      { href: '#settings', label: 'Settings' },
    ],
    labels: headerLabels,
  },
};

export const WithUserNoDisplayName: Story = {
  args: {
    title: 'App name',
    homeHref: '#',
    user: { displayName: null, email: 'user@example.com', username: null },
    onLogout: () => {},
    navItems: [{ href: '#dashboard', label: 'Dashboard' }],
    labels: headerLabels,
  },
};

export const LoggedOut: Story = {
  args: {
    title: 'App name',
    homeHref: '#',
    user: null,
    onLogout: () => {},
    navItems: [],
    loginHref: '#login',
    labels: headerLabels,
  },
};

export const LoggedOutNoLoginLink: Story = {
  args: {
    title: 'App name',
    homeHref: '#',
    user: null,
    onLogout: () => {},
    navItems: [],
    labels: headerLabels,
  },
};
