**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R32, R5, R6, R7, R8, R9, R10

## Runs after

none

## Files

packages/ui/src/components/table/TableFilterBar/TableFilterBar.tsx
packages/ui/src/components/table/TableFilterBar/TableFilterBar.stories.tsx
packages/ui/src/components/table/TableFilterBar/index.ts
packages/ui/src/index.ts
packages/ui/src/components/table/TableWithFilter/TableWithFilter.tsx
packages/ui/src/components/table/ResourceTableWithFilter/ResourceTableWithFilter.tsx

## Tests

No unit test, no API integration test, no Playwright spec, and no Maestro flow. The search field, the funnel button, and the column popover stay the `ui.tableFilterBar` strings the two table components already pass (`placeholder`, `filterColumnsLabel`, `funnelButtonLabel`). Layout, behavior, and conditions do not change. Do not add or edit a spec. Do not edit locale JSON.

## Release scratchpad

none

## Issue

none

## Change

`TableFilterBar` has three user-visible strings. They are already optional props with `t(...)` fallbacks from `ui.tableFilterBar`. Replace the three props and the fallbacks with one required `labels` prop. Remove the `next-intl` import. There is no English default.

Podverse `TableFilterBar` takes separate strings (`searchPlaceholder`, `filterColumnsLabel`, `funnelAriaLabel`, `clearFilterAriaLabel`). Do not copy that prop list. This set's rule for several strings is one `labels` object, and MetaBoost has no clear control. Keep the three field names this component already uses. Do not add a clear button.

```ts
export type TableFilterBarLabels = {
  placeholder: string;
  filterColumnsLabel: string;
  funnelButtonLabel: string;
};

export type TableFilterBarProps = {
  searchValue: string;
  onSearchChange: (value: string) => void;
  columns: TableFilterBarColumn[];
  selectedColumnIds: string[];
  onSelectedColumnIdsChange: (ids: string[]) => void;
  labels: TableFilterBarLabels;
};
```

Delete `placeholder`, `filterColumnsLabel`, and `funnelButtonLabel` from the props type and from the destructure. Delete `effectivePlaceholder`, `effectiveFilterColumnsLabel`, and `effectiveFunnelButtonLabel`.

- Search `Input` `placeholder` and `aria-label` are both `labels.placeholder`. One string, both attributes. Do not add a second accessible name.
- Funnel `button` `aria-label` and `title` are both `labels.funnelButtonLabel`.
- Popover `aria-label` and `popoverTitle` text are both `labels.filterColumnsLabel`.

Leave the popover, the checkbox list, the outside-click handler, and the Escape handler as they are. Do not touch the `e.target as Node` assertion.

## Parents still translate

`TableWithFilter` and `ResourceTableWithFilter` still call `useTranslations` in this plan. Plans 51 and 52 remove those calls. Here, only the `TableFilterBar` element changes.

In both files the three consts already exist: `filterPlaceholder`, `filterColumnsLabel`, `funnelButtonLabel`, each from `tFilterBar`. Replace the three props on `<TableFilterBar` with:

```tsx
labels={{
  placeholder: filterPlaceholder,
  filterColumnsLabel,
  funnelButtonLabel,
}}
```

Do not edit the pagination `useMemo`, the `ConfirmDeleteModal` element, the `*LabelKey` props, or the em dash cell fallback. After plan 14 the pagination object is missing required fields. Leave that. These two files stay untyped against `PaginationLabels` until plans 51 and 52.

Do not edit `*TableWithFilter.tsx` wrappers under `apps/`.

## Exports

`packages/ui/src/components/table/TableFilterBar/index.ts` exports `TableFilterBarColumn` and `TableFilterBarProps`. Add `TableFilterBarLabels` between them so the list is alphabetical.

In `packages/ui/src/index.ts`, the TableFilterBar type export lists `TableFilterBarColumn` and `TableFilterBarProps`. Add `TableFilterBarLabels` between them. Keep every other export, including `PaginationLabels`, `GoToPageModalLabels`, and `ConfirmDeleteModalLabels` from plans 10–14.

## Stories

`TableFilterBar.stories.tsx` has no `NextIntlClientProvider`. Do not add one. Move the English literals each story already passes into `labels`. Do not replace them with the catalog's shorter wording.

Both `Default` and `TwoColumns`:

```tsx
labels={{
  placeholder: 'Filter table…',
  filterColumnsLabel: 'Search in columns',
  funnelButtonLabel: 'Choose which columns to search',
}}
```

Remove the three old props. Remove the three `argTypes` entries (`placeholder`, `filterColumnsLabel`, `funnelButtonLabel`). Keep the column fixtures and the local state.

## Checked, no edit

`packages/ui/src/components/layout/FilterTablePageLayout/FilterTablePageLayout.tsx` takes `title`, `breadcrumbs`, `error`, and `children`. It does not import `next-intl` and it has no user-visible literal. Do not edit it or its callers.

## Do not

- Do not edit locale JSON. Do not rename `ui.tableFilterBar` keys.
- Do not read `common.tableFilter`. That management-web object is a different, unused catalog entry.
- Do not edit a page under `apps/*/src/app/`.
- Do not add an English default on `TableFilterBar`.
