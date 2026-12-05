import type { Meta, StoryObj } from '@storybook/react-vite';

import type { TableWithFilterLabels } from './TableWithFilter';
import { TableWithFilter } from './TableWithFilter';

const meta: Meta<typeof TableWithFilter> = {
  component: TableWithFilter,
  tags: ['autodocs'],
  argTypes: {
    emptyMessage: { control: 'text' },
    maxGoToPage: { control: 'number' },
  },
};

export default meta;

type Story = StoryObj<typeof TableWithFilter>;

const columns = [
  { id: 'email', label: 'Email' },
  { id: 'displayName', label: 'Display name' },
  { id: 'role', label: 'Role' },
];

const sampleRows = [
  { id: '1', cells: { email: 'admin@example.com', displayName: 'Admin One', role: 'Super admin' } },
  { id: '2', cells: { email: 'editor@example.com', displayName: 'Editor', role: 'Admin' } },
  { id: '3', cells: { email: 'viewer@example.com', displayName: 'Viewer', role: 'Admin' } },
];

const storyLabels: TableWithFilterLabels = {
  filterBar: {
    placeholder: 'Filter…',
    filterColumnsLabel: 'Search in columns',
    funnelButtonLabel: 'Choose columns to search',
  },
  emptyCell: '—',
  pagination: {
    goToPage: 'Go to page',
    ariaPagination: 'Pagination',
    ariaFirstPage: 'First page',
    ariaPreviousPage: 'Previous page',
    ariaNextPage: 'Next page',
    ariaLastPage: 'Last page',
    pagesRangeOf: (max: number) => `Pages 1 to ${max} of 500+`,
    goToPageModal: {
      title: 'Go to page',
      pageLabel: 'Page',
      submitLabel: 'Go',
      closeLabel: 'Close',
      closeAriaLabel: 'Close',
      pagesRange: (totalPages: number) => `Pages 1 to ${totalPages}`,
      pagesRangeSingle: 'Pages 1 to 1',
      pageBetween: (totalPages: number) => `Enter a page between 1 and ${totalPages}`,
      placeholder: (max: number) => `1–${max}`,
    },
  },
};

const baseArgs = {
  tableRows: sampleRows,
  columns,
  initialFilterColumns: columns.map((c) => c.id),
  initialSearch: '',
  basePath: '/admins',
  currentQueryParams: {},
  currentPage: 1,
  totalPages: 1,
  limit: 10,
  defaultLimit: 10,
  labels: storyLabels,
};

export const Default: Story = {
  args: baseArgs,
};

export const WithPagination: Story = {
  args: {
    ...baseArgs,
    totalPages: 5,
    currentPage: 2,
  },
};

export const Empty: Story = {
  args: {
    ...baseArgs,
    tableRows: [],
    emptyMessage: 'No admins found.',
  },
};
