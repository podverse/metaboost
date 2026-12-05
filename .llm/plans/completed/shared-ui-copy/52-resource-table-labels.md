**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R34, R5, R6, R7, R8, R9, R10

## Runs after

13, 14, 50, 51

## Files

packages/ui/src/components/table/ResourceTableWithFilter/ResourceTableWithFilter.tsx
packages/ui/src/index.ts
apps/web/src/lib/useTableWithFilterLabels.ts
apps/web/src/components/BucketsTableWithFilter.tsx
apps/management-web/src/components/AdminsTableWithFilter.tsx
apps/management-web/src/components/BucketsTableWithFilter.tsx
apps/management-web/src/components/UsersTableWithFilter.tsx
apps/management-web/src/components/TermsVersionsTableWithFilter.tsx

## Tests

No unit test, no API integration test, no Playwright spec, and no Maestro flow. Row action names stay the `common.*Table` strings each wrapper already selects. The add button stays `common.addBucket`, `common.addUser`, `common.addAdmin`, or `common.addTermsVersion`. The delete failure sentence stays `errors.deleteFailed` (`Delete failed`). The confirm dialog stays the `common.confirmDelete*` sentence for that table, including the empty-name fallback. The close control stays `ui.modal.ariaClose`. Do not add or edit a spec. Do not edit locale JSON. Plan 51 already added `ui.table.emptyCell`.

## Release scratchpad

none

## Issue

none

## Change

`ResourceTableWithFilter` renders `TableFilterBar`, `Pagination`, and `ConfirmDeleteModal`, and it paints the same empty-cell dash as `TableWithFilter`. It also translates add, actions, view, edit, and delete by looking up key props (`addLabelKey`, `actionsLabelKey`, `viewLabelKey`, `editLabelKey`, `deleteLabelKey`) under `common`, and it passes `confirmDeleteTranslationKeyPrefix` plus `displayName` into the modal. Remove `next-intl` and those key props. The caller passes finished strings.

`labels` is required. It extends plan 51's `TableWithFilterLabels` so filter, pagination, and the empty cell stay one object, and adds the resource strings. `pagination` inside `labels` is always required, including on tables that omit the `pagination` data prop. Building one object at every caller avoids a conditional type. The component still renders `Pagination` only when `pagination !== undefined && pagination.totalPages > 1`.

`view` stays optional. `TermsVersionsTableWithFilter` does not pass `viewLabelKey` today, and the view button and the view-route cell link stay off unless that string is present. The other four wrappers pass it.

The confirm sentence needs the row name, which this component learns when a delete target is set. The caller formats it. `confirmDelete` is a function that returns plan 13's `ConfirmDeleteModalLabels`. There is no `displayName` prop and no `translationKeyPrefix` prop on the modal.

```ts
export type ResourceTableWithFilterLabels = TableWithFilterLabels & {
  add: string;
  actions: string;
  view?: string;
  edit: string;
  delete: string;
  deleteFailed: string;
  confirmDelete: (displayName: string) => ConfirmDeleteModalLabels;
};
```

Imports, each `import type` on its own line. Do not mix `type` into a value import. Import the `ConfirmDeleteModal` value from `../../modal/ConfirmDeleteModal/index` (plan 13's barrel). Keep the `Pagination` value import from `../../navigation/Pagination/index`. Split the existing `TableFilterBar` import so the column type is not inline:

```ts
import { ConfirmDeleteModal } from '../../modal/ConfirmDeleteModal/index';
import type { ConfirmDeleteModalLabels } from '../../modal/ConfirmDeleteModal/index';
import { Pagination } from '../../navigation/Pagination/index';

import { TableFilterBar } from '../TableFilterBar/index';
import type { TableFilterBarColumn } from '../TableFilterBar/index';
import type { TableWithFilterLabels } from '../TableWithFilter/index';
```

Delete from the props type and the destructure: `viewLabelKey`, `addLabelKey`, `actionsLabelKey`, `editLabelKey`, `deleteLabelKey`, `confirmDeleteTranslationKeyPrefix`. Add `labels: ResourceTableWithFilterLabels`. Keep `getDisplayName`. It still supplies the name stored on the delete target.

Delete the `next-intl` import and every `useTranslations` call (`ui.tableFilterBar`, `ui.pagination`, `ui.pagination.goToPageModal`, `common`, `errors`). Delete `filterPlaceholder`, `filterColumnsLabel`, `funnelButtonLabel`, and the `paginationLabels` `useMemo`.

Wiring:

- `useDeleteModal` receives `deleteFailedMessage: labels.deleteFailed`. Keep `onDelete`, `apiBaseUrl`, `currentUserId`, and `onSelfDelete`.
- `<TableFilterBar` receives `labels={labels.filterBar}`.
- Empty cell: `const cellContent = row.cells[col.id] ?? labels.emptyCell`.
- Actions header: `{labels.actions}` where the header cell is rendered. The condition stays `showActions`.
- Add button text: `{labels.add}`. The condition stays `addHref !== undefined`.
- `<Pagination` receives `labels={labels.pagination}`. Keep the existing `currentPage`, `totalPages`, `basePath`, `limit`, `defaultLimit`, `queryParams`, `refreshOnPage`, and `maxGoToPage`. Drop the `paginationLabels !== undefined` part of the render condition. Do not pass `previous` or `next`.
- `<ConfirmDeleteModal` receives `labels={labels.confirmDelete(deleteTarget?.displayName ?? '')}`. Keep `open`, `onConfirm`, `onCancel`, and `confirmLoading`. Remove `displayName` and `translationKeyPrefix`.

View routing today checks `viewLabelKey !== undefined` in two places: the `rowHref` fallback under `rowLinkRoute`, and the `viewHref` passed to `CrudButtons`. Replace both checks with `labels.view !== undefined`. `CrudButtons` `viewLabel` is `labels.view`. `editLabel` is `labels.edit`. `deleteLabel` is `labels.delete`. Those three are the row icon names, not the confirm dialog's buttons.

Leave cookie refresh, sort headers, `getRowActions`, and `rowLinkRoute` behavior as they are.

## Exports

`packages/ui/src/index.ts` already exports `FilterableTableRow`, `ResourceTableWithFilterPagination`, and `ResourceTableWithFilterProps` from the component file. Add `ResourceTableWithFilterLabels` to that list, alphabetically between `FilterableTableRow` and `ResourceTableWithFilterPagination`. Keep every other export. Do not add a new `index.ts` under `ResourceTableWithFilter/`.

## App hook

Plan 51 added `apps/management-web/src/lib/client/useTableWithFilterLabels.ts`. Web has no `TableWithFilter` caller, so that plan did not add the web file. Add `apps/web/src/lib/useTableWithFilterLabels.ts` with the same body. `'use client'` is the first line. `usePaginationLabels` is `./usePaginationLabels` in this directory too (plan 14's `apps/web/src/lib/usePaginationLabels.ts`). The body is:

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

Do not edit the management hook. Do not read `common.tableFilter` or `common.pagination`.

## Callers

Each wrapper below is already a client component. Call `useTableWithFilterLabels()` once in the function body. Spread that result into `labels` and add the resource fields with direct `t('key')` calls. Do not build a key with a template string. Remove the key props and `confirmDeleteTranslationKeyPrefix` from the `<ResourceTableWithFilter` element. Do not add `labels` to the wrapper's own props. Pages that render the wrapper stay as they are.

`shownName` matches plan 13. `common.confirmDeleteTermsVersion.message` has no `{name}` placeholder. Passing `{ name: shownName }` still matches today's `t('message', { name })` call. Do not change that key. `deleteFailed` is `errors.deleteFailed`. Do not use the nested message key whose value is `Failed to delete message`.

Web buckets is the shape. The other files use the same shape with the keys in the table. Management buckets already has `const tCommon = useTranslations('common')` for the visibility labels passed into `fetchBucketsTableFromCookies`. Reuse that binding. Do not declare a second `tCommon`.

```ts
const shared = useTableWithFilterLabels();
const tCommon = useTranslations('common');
const tErrors = useTranslations('errors');
const tDelete = useTranslations('common.confirmDeleteBucket');
const tModal = useTranslations('ui.modal');

const labels: ResourceTableWithFilterLabels = {
  ...shared,
  add: tCommon('addBucket'),
  actions: tCommon('bucketsTable.actions'),
  view: tCommon('bucketsTable.view'),
  edit: tCommon('bucketsTable.edit'),
  delete: tCommon('bucketsTable.delete'),
  deleteFailed: tErrors('deleteFailed'),
  confirmDelete: (displayName: string) => {
    const shownName = displayName !== '' ? displayName : tDelete('fallbackName');
    return {
      message: tDelete('message', { name: shownName }),
      cancel: tDelete('cancel'),
      delete: tDelete('delete'),
      closeAriaLabel: tModal('ariaClose'),
    };
  },
};
```

The table is the map. Terms omits the `view` field. Every other wrapper includes it.

| Wrapper | `add` | actions, view, edit, delete | confirm prefix |
| --- | --- | --- | --- |
| `apps/web/src/components/BucketsTableWithFilter.tsx` | `common.addBucket` | `common.bucketsTable` | `common.confirmDeleteBucket` |
| `apps/management-web/src/components/BucketsTableWithFilter.tsx` | `common.addBucket` | `common.bucketsTable` | `common.confirmDeleteBucket` |
| `apps/management-web/src/components/UsersTableWithFilter.tsx` | `common.addUser` | `common.usersTable` | `common.confirmDeleteUser` |
| `apps/management-web/src/components/AdminsTableWithFilter.tsx` | `common.addAdmin` | `common.adminsTable` | `common.confirmDeleteAdmin` |
| `apps/management-web/src/components/TermsVersionsTableWithFilter.tsx` | `common.addTermsVersion` | `common.termsVersionsTable` actions, edit, delete. Omit `view`. | `common.confirmDeleteTermsVersion` |

Web buckets already calls `useTranslations('buckets')` for the cookie snapshot. Keep that. Management buckets already calls `useTranslations('common')` for `usersTable.visibilityYes` and `usersTable.visibilityNo` inside `fetchBucketsTableFromCookies`. Keep those two calls. `tErrors('deleteFailed')` is a different namespace from that `common` translator.

Terms omits `view` so the name column keeps using `rowLinkRoute` and the view icon stays absent. Do not pass `view`. Do not change `onDelete`. It still returns `{ ok: false, error: { message: 'Delete is not supported.' } }`, and `canDelete` stays false, so that string is not shown.

Import `ResourceTableWithFilterLabels` with `import type` from `@metaboost/ui` when the wrapper annotates `labels`. A value import of `ResourceTableWithFilter` stays a value import.

## Stories

There is no `ResourceTableWithFilter` story. Do not add one.

## Do not

- Do not edit `TableWithFilter.tsx`, `TableFilterBar.tsx`, or `EventsTableWithFilter.tsx`.
- Do not edit `FilterTablePageLayout.tsx` or any `apps/*/src/app/` page.
- Do not edit locale JSON.
- Do not rebuild `PaginationLabels` or `GoToPageModalLabels`. Spread `useTableWithFilterLabels()`.
- Do not pass `displayName` or `translationKeyPrefix` to `ConfirmDeleteModal`.
