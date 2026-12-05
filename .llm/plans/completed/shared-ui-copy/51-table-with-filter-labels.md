**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R33, R5, R6, R7, R8, R9, R10

## Runs after

14, 50

## Files

packages/ui/src/components/table/TableWithFilter/TableWithFilter.tsx
packages/ui/src/components/table/TableWithFilter/index.ts
packages/ui/src/components/table/TableWithFilter/TableWithFilter.stories.tsx
packages/ui/src/index.ts
apps/management-web/src/lib/client/useTableWithFilterLabels.ts
apps/management-web/src/components/EventsTableWithFilter.tsx
apps/web/i18n/originals/en-US.json
apps/web/i18n/originals/es.json
apps/web/i18n/overrides/es.json
apps/management-web/i18n/originals/en-US.json
apps/management-web/i18n/originals/es.json
apps/management-web/i18n/overrides/es.json

## Tests

No unit test, no API integration test, no Playwright spec, and no Maestro flow. Filter chrome stays `ui.tableFilterBar`. Pagination stays `ui.pagination` and `ui.pagination.goToPageModal`, passed through `usePaginationLabels` from plan 14. The empty-cell glyph stays U+2014 EM DASH. Do not add or edit a spec. Do not edit an existing Playwright assertion.

## Release scratchpad

none

## Issue

none

## Change

`TableWithFilter` renders `TableFilterBar` and `Pagination`, and it paints an em dash when a cell value is missing. It has several strings, so it takes one required `labels` prop. Nested components keep their own label types. This component passes those objects down. It does not rebuild them, and it does not call `useTranslations`.

Plan 14's `PaginationLabels` is required. `pagesRangeOf` and `goToPageModal` stay on that type. Pass `labels.pagination` through. Do not pass `previous` or `next`. The capped "500+" replacement of `pagesRange` stays inside `Pagination`.

The em dash is the same kind of glyph plan 22 moved out of `NavBar`. It has no key today. Add one. The component does not choose a fallback character.

```ts
export type TableWithFilterLabels = {
  filterBar: TableFilterBarLabels;
  emptyCell: string;
  pagination: PaginationLabels;
};
```

Imports, each `import type` on its own line. Do not mix `type` into a value import. Keep the existing value import of `Pagination` from `../../navigation/Pagination/index`.

```ts
import { Pagination } from '../../navigation/Pagination/index';
import type { PaginationLabels } from '../../navigation/Pagination/index';

import { TableFilterBar } from '../TableFilterBar/index';
import type { TableFilterBarColumn, TableFilterBarLabels } from '../TableFilterBar/index';
```

Add `labels: TableWithFilterLabels` to `TableWithFilterProps`. It is required. Delete the `next-intl` import and the three `useTranslations` calls (`ui.tableFilterBar`, `ui.pagination`, `ui.pagination.goToPageModal`). Delete `filterPlaceholder`, `filterColumnsLabel`, `funnelButtonLabel`, and the `paginationLabels` `useMemo`.

- `<TableFilterBar` receives `labels={labels.filterBar}`. Remove the three string props plan 50 added.
- Empty cell: `row.cells[col.id] ?? labels.emptyCell`. The anchor is the `Table.Cell` inside `rowsToShow.map`.
- `<Pagination` receives `labels={labels.pagination}`. Keep `currentPage`, `totalPages`, `basePath`, `limit`, `defaultLimit`, `queryParams`, `refreshOnPage`, and `maxGoToPage`.

`emptyMessage` stays an optional caller string. Do not move it onto `labels`.

Leave search debounce, cookie list mode, sort headers, and `trailingToolbar` as they are.

## Exports

`packages/ui/src/components/table/TableWithFilter/index.ts` exports `FilterableTableRow` and `TableWithFilterProps`. Add `TableWithFilterLabels` between them.

In `packages/ui/src/index.ts`, the TableWithFilter type export is `TableWithFilterProps` only. Export `TableWithFilterLabels` and `TableWithFilterProps` from that same path. Keep every other export.

## New key

Under `ui`, after the `tableFilterBar` object and before `tabs`, add a `table` object in both apps. Same key order in `en-US.json` and `es.json`. The value in every originals file is the U+2014 EM DASH copied from `TableWithFilter.tsx`. It is not an English word, so the Spanish file uses that glyph too. Do not leave the Spanish value empty. Do not change `tableFilterBar` or `tabs`.

```json
"tableFilterBar": { "...existing...": "..." },
"table": {
  "emptyCell": "—"
},
"tabs": { "...existing...": "..." }
```

The anchor is `ui.tableFilterBar` immediately followed by `ui.tabs` in:

- `apps/web/i18n/originals/en-US.json`
- `apps/web/i18n/originals/es.json`
- `apps/management-web/i18n/originals/en-US.json`
- `apps/management-web/i18n/originals/es.json`

Then, from the repo root, run `npm run i18n:sync` and `npm run i18n:compile`. Compile adds `emptyCell` under `ui.table` in both `i18n/overrides/es.json` files as an empty string, so the originals value is what renders. Do not hand-edit `i18n/compiled/`. Do not put the em dash in the override files. Do not edit `packages/ui/I18N-KEYS.md`. Area F documents the key.

## App hook

Management-web is the only app that renders `TableWithFilter`. Web's copy of this hook is plan 52, because web's only caller is a resource table. Add this file, `'use client'` first line:

`apps/management-web/src/lib/client/useTableWithFilterLabels.ts`

```ts
'use client';

import { useTranslations } from 'next-intl';

import type { TableWithFilterLabels } from '@metaboost/ui';

import { usePaginationLabels } from './usePaginationLabels';

export function useTableWithFilterLabels(): TableWithFilterLabels {
  const tFilter = useTranslations('ui.tableFilterBar');
  const tTable = useTranslations('ui.table');
  const pagination = usePaginationLabels();
  return {
    filterBar: {
      placeholder: tFilter('placeholder'),
      filterColumnsLabel: tFilter('filterColumnsLabel'),
      funnelButtonLabel: tFilter('funnelButtonLabel'),
    },
    emptyCell: tTable('emptyCell'),
    pagination,
  };
}
```

Do not read `common.tableFilter` or `common.pagination`. `common.tableFilter` is an unused management catalog entry. `usePaginationLabels` already reads `ui.pagination`.

`EventsTableWithFilter` (anchor: the `<TableWithFilter` element) is already a client component. Call the hook once in the function body: `const labels = useTableWithFilterLabels()`. Pass `labels={labels}` on that element, after the `{...rest}` spread so the spread cannot drop it. Do not add `labels` to `EventsTableWithFilterProps`. Do not edit `EventsListClientSection.tsx`.

## Stories

`TableWithFilter.stories.tsx` has no `NextIntlClientProvider`. Do not add one. The component currently translates inside the story with no provider. After this plan the story passes catalog English. Define one const and put it on `baseArgs`, so `Default`, `WithPagination`, and `Empty` all receive it.

Filter strings are the `ui.tableFilterBar` catalog sentences, not the longer literals in `TableFilterBar.stories.tsx`. Pagination strings match `ui.pagination` and `ui.pagination.goToPageModal`. `closeAriaLabel` is `ui.modal.ariaClose` (`Close`). The range placeholder uses the catalog's en dash (U+2013) in `1–`.

```ts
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
```

Import `TableWithFilterLabels` with `import type` from `./TableWithFilter`. Keep `emptyMessage: 'No admins found.'` on `Empty`.

## Do not

- Do not edit `ResourceTableWithFilter.tsx` or any resource `*TableWithFilter.tsx` wrapper. Plan 52 owns those.
- Do not edit `FilterTablePageLayout.tsx`.
- Do not add a second pagination labels object. Call `usePaginationLabels`.
- Do not delete `ui.pagination.previous` or `ui.pagination.next` from JSON.
