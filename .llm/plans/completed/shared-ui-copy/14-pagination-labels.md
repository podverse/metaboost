**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R17, R18, R5, R6, R7, R8, R9, R10

## Runs after

11, 13

## Files

packages/ui/src/components/navigation/Pagination/GoToPageModal.tsx
packages/ui/src/components/navigation/Pagination/Pagination.tsx
packages/ui/src/components/navigation/Pagination/index.ts
packages/ui/src/index.ts
apps/web/src/lib/usePaginationLabels.ts
apps/management-web/src/lib/client/usePaginationLabels.ts
apps/web/src/app/(main)/bucket/[id]/BucketMessagesPanel.tsx
apps/management-web/src/app/(main)/bucket/[id]/BucketMessagesPanel.tsx

## Tests

No unit test, no API integration test, no Playwright spec, and no Maestro flow. Visible copy stays the `ui.pagination` and `ui.pagination.goToPageModal` strings, and the dialog close control stays `ui.modal.ariaClose`. Page links, the capped "500+" range, and the validation error stay on the same branches. Do not add or edit a spec. Do not edit locale JSON. There is no Pagination story. Do not add one.

## Release scratchpad

none

## Issue

none

## Change

`Pagination` and `GoToPageModal` each have several strings. Each takes one required `labels` prop. Remove every `labels.x ?? t(...)` fallback and both `next-intl` imports, including the `ui.modal` call plan 11 added to `GoToPageModal.tsx`.

`ui.pagination.previous` and `ui.pagination.next` are on the old optional `labels` type and in the JSON files, and `Pagination.tsx` never reads them. Do not put them on the new type. Do not delete the JSON keys.

The dialog knows `totalPages` when it renders the range, the placeholder, and the validation error. Those fields are functions. `pagesRangeSingle` has no placeholder. It stays a string. `Pagination` knows the capped max when `maxGoToPage` is set and `totalPages` is greater than that max. That sentence is `pagesRangeOf` on `PaginationLabels`, also a function.

`Pagination` passes `labels.goToPageModal` through to `GoToPageModal`. The one field it replaces is `pagesRange`, and only in the capped branch, so the dialog still calls `pagesRange(totalPages)` and gets the "of 500+" sentence. It does not call `useTranslations` to build that sentence.

```ts
export type GoToPageModalLabels = {
  title: string;
  pageLabel: string;
  submitLabel: string;
  closeLabel: string;
  closeAriaLabel: string;
  pagesRange: (totalPages: number) => string;
  pagesRangeSingle: string;
  pageBetween: (totalPages: number) => string;
  placeholder: (max: number) => string;
};

export type PaginationLabels = {
  goToPage: string;
  ariaPagination: string;
  ariaFirstPage: string;
  ariaPreviousPage: string;
  ariaNextPage: string;
  ariaLastPage: string;
  pagesRangeOf: (max: number) => string;
  goToPageModal: GoToPageModalLabels;
};
```

`GoToPageModalProps.labels` is required `GoToPageModalLabels`. Delete the optional inline object. `PaginationProps.labels` is required `PaginationLabels`. Delete the optional inline object and the `labels = {}` default.

### GoToPageModal

- Title, page field label, submit, and the visible Close button use `labels.title`, `labels.pageLabel`, `labels.submitLabel`, and `labels.closeLabel`.
- `Modal` always has `onClose={handleClose}` here. Pass `closeAriaLabel={labels.closeAriaLabel}` directly. Do not call `modalCloseProps`.
- Range: `totalPages > 0 ? labels.pagesRange(totalPages) : labels.pagesRangeSingle`.
- Placeholder: `labels.placeholder(totalPages)`.
- Validation error: `labels.pageBetween(totalPages)`.
- Keep the input reset, the min and max, and the submit behavior.

Split the type import. The file currently uses `import { GoToPageModal, type GoToPageModalProps }`. Use a value import and a separate `import type` line.

### Pagination

```ts
const capped = maxGoToPage !== undefined && totalPages > maxGoToPage;
const effectiveGoToTotalPages = capped ? maxGoToPage : totalPages;
const goToPageModalLabels: GoToPageModalLabels = capped
  ? {
      ...labels.goToPageModal,
      pagesRange: () => labels.pagesRangeOf(effectiveGoToTotalPages),
    }
  : labels.goToPageModal;
```

Pass `totalPages={effectiveGoToTotalPages}` and `labels={goToPageModalLabels}` to `GoToPageModal`. The nav `aria-label` is `labels.ariaPagination`. The four icon controls use `labels.ariaFirstPage`, `labels.ariaPreviousPage`, `labels.ariaNextPage`, and `labels.ariaLastPage`. The text button uses `labels.goToPage`. Do not render `previous` or `next`.

Export `GoToPageModalLabels` and `PaginationLabels` from `packages/ui/src/components/navigation/Pagination/index.ts` and from the pagination `export type` in `packages/ui/src/index.ts` (the line that already exports `PaginationProps` and `GoToPageModalProps`). Keep the modal and confirm-delete exports added by earlier plans.

## App hook

Both apps read the same keys. Web has no `src/hooks/` directory. Management keeps client modules in `src/lib/client/`. Add the same function in both places, `'use client'` first line:

- `apps/web/src/lib/usePaginationLabels.ts`
- `apps/management-web/src/lib/client/usePaginationLabels.ts`

```ts
'use client';

import { useTranslations } from 'next-intl';

import type { PaginationLabels } from '@metaboost/ui';

export function usePaginationLabels(): PaginationLabels {
  const t = useTranslations('ui.pagination');
  const tGoTo = useTranslations('ui.pagination.goToPageModal');
  const tModal = useTranslations('ui.modal');
  return {
    goToPage: t('goToPage'),
    ariaPagination: t('ariaPagination'),
    ariaFirstPage: t('ariaFirstPage'),
    ariaPreviousPage: t('ariaPreviousPage'),
    ariaNextPage: t('ariaNextPage'),
    ariaLastPage: t('ariaLastPage'),
    pagesRangeOf: (max: number) => t('pagesRangeOf', { max }),
    goToPageModal: {
      title: tGoTo('title'),
      pageLabel: tGoTo('pageLabel'),
      submitLabel: tGoTo('submitLabel'),
      closeLabel: tGoTo('closeLabel'),
      closeAriaLabel: tModal('ariaClose'),
      pagesRange: (totalPages: number) => tGoTo('pagesRange', { totalPages }),
      pagesRangeSingle: tGoTo('pagesRangeSingle'),
      pageBetween: (totalPages: number) => tGoTo('pageBetween', { totalPages }),
      placeholder: (max: number) => tGoTo('placeholder', { max }),
    },
  };
}
```

Do not read `common.pagination` in management-web. That object is a different, shorter catalog entry. The component's keys are `ui.pagination`.

- `apps/web/src/app/(main)/bucket/[id]/BucketMessagesPanel.tsx` is already a client component. Call the hook and pass `labels={usePaginationLabels()}` on the existing `<Pagination>`. Do not edit `BucketMessageList`. Area C owns that element in this file.
- `apps/management-web/src/app/(main)/bucket/[id]/BucketMessagesPanel.tsx` has no `'use client'` line. Add it as the first line, then the same `labels` prop. Do not edit `BucketMessageList`.

`import type` stays on its own line.

## Label contract for step 06

`Pagination` prop: `labels: PaginationLabels` (required).

`GoToPageModal` prop: `labels: GoToPageModalLabels` (required).

Both types are exported from `packages/ui/src/components/navigation/Pagination/index.ts` and from `packages/ui/src/index.ts`.

`PaginationLabels.goToPageModal` is `GoToPageModalLabels`. Pass that object through. Do not rebuild its strings in `TableWithFilter` or `ResourceTableWithFilter`. The capped-range replacement of `pagesRange` stays inside `Pagination`.

App code in either app calls `usePaginationLabels()` from the file above and passes the return value. Do not build a second labels object. The tables today pass `previous` and `next`. Those fields are not on `PaginationLabels`. Drop them when area E updates the tables.

`GoToPageModalLabels.closeAriaLabel` is the `Modal` X button (`ui.modal.ariaClose`). `closeLabel` is the visible Close button in the dialog (`ui.pagination.goToPageModal.closeLabel`). Keep both.

## Do not

- Do not edit `TableWithFilter.tsx`, `ResourceTableWithFilter.tsx`, or any `*TableWithFilter.tsx` wrapper. After this plan those two shared table files pass a `labels` object that is missing required fields, so they will not typecheck until step 06. Do not patch them here.
- Do not edit locale JSON. Do not delete `previous` or `next`.
- Do not leave a `?? t(...)` fallback.
