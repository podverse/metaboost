**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R12, R5, R6, R7, R8, R9, R10

## Runs after

none

## Files

packages/ui/src/components/feedback/LoadingSpinner/LoadingSpinner.tsx
packages/ui/src/components/feedback/LoadingSpinner/LoadingSpinner.stories.tsx
packages/ui/src/components/modal/Modal/NavigationLoadingOverlay.tsx
packages/ui/src/components/modal/Modal/index.ts
packages/ui/src/components/modal/Modal/Modal.stories.tsx
packages/ui/src/contexts/NavigationContext.tsx
apps/web/src/app/layout.tsx
apps/management-web/src/app/layout.tsx
apps/web/src/app/(main)/bucket/[id]/loading.tsx
apps/management-web/src/app/(main)/bucket/[id]/loading.tsx
apps/web/src/app/auth/verify-email/page.tsx
apps/web/src/app/auth/confirm-email-change/page.tsx

## Tests

No unit test, no API integration test, no Playwright spec, and no Maestro flow. The accessible name stays the existing string from `ui.loadingSpinner.ariaLabel` ("Loading" in en-US). Layout, behavior, and conditions do not change, so do not add or edit a spec. Do not edit `i18n/originals` or `i18n/overrides`.

## Release scratchpad

none

## Issue

none

## Change

`LoadingSpinner` has one user-visible string, the status `aria-label`. Follow the one-string rule: a required prop, no English default, no `useTranslations`.

Parity source is Podverse `.cursor/rules/shared-ui-i18n.mdc` and `Breadcrumbs` (`navAriaLabel: string`). This component is one string, so it does not get a `labels` object.

Remove the `next-intl` import from `LoadingSpinner.tsx`. Add a required prop:

```ts
ariaLabel: string;
```

Render `aria-label={ariaLabel}`. Keep `size`, `variant`, and `className` as they are. Do not add a default for `ariaLabel`.

`NavigationLoadingOverlay` does not show a close button. It does not take a close label. Add:

```ts
export type NavigationLoadingOverlayProps = {
  ariaLabel: string;
};
```

Pass `ariaLabel` through to `LoadingSpinner`. Export the props type from `packages/ui/src/components/modal/Modal/index.ts` on its own `export type` line. Do not re-export it from `packages/ui/src/index.ts`.

`NavigationProvider` in `packages/ui/src/contexts/NavigationContext.tsx` renders the overlay. Add a required prop `loadingAriaLabel: string` beside `children`. Pass it as `ariaLabel={loadingAriaLabel}`. Define `NavigationProviderProps` in that file. Do not export it from the package index. Do not import `next-intl` in the provider or the overlay.

## Call sites

Server components use `getTranslations` from `next-intl/server`, the same import both layouts already use for `getLocale` and `getMessages`. Add `getTranslations` to that import. Key path: `ui.loadingSpinner`, key `ariaLabel`.

- `apps/web/src/app/layout.tsx` and `apps/management-web/src/app/layout.tsx` are already async server components. `const tSpinner = await getTranslations('ui.loadingSpinner')`, then `<NavigationProvider loadingAriaLabel={tSpinner('ariaLabel')}>`. Change nothing else in the layouts.
- `apps/web/src/app/(main)/bucket/[id]/loading.tsx` and `apps/management-web/src/app/(main)/bucket/[id]/loading.tsx` become async. `const t = await getTranslations('ui.loadingSpinner')`, then `<LoadingSpinner size="lg" ariaLabel={t('ariaLabel')} />`.
- `apps/web/src/app/auth/verify-email/page.tsx` and `apps/web/src/app/auth/confirm-email-change/page.tsx` are client components and already import `useTranslations`. Add `const tSpinner = useTranslations('ui.loadingSpinner')` and `ariaLabel={tSpinner('ariaLabel')}` on the existing `<LoadingSpinner size="md" />`. Do not edit the `RateLimitModal` in those files. Plan 12 does that.

One string at each site, not a shared labels object. Do not add a hook.

## Stories

English literal `Loading`, the current en-US value. No `NextIntlClientProvider`. Do not edit `packages/ui/.storybook/preview.tsx`.

- `LoadingSpinner.stories.tsx`: set `args: { ariaLabel: 'Loading' }` on the meta so Default and Primary inherit it. The Sizes render function must pass `ariaLabel="Loading"` on each `<LoadingSpinner>`, because that render does not use story args.
- `Modal.stories.tsx`: the Transparent and WithBackdrop stories render `<LoadingSpinner size="xl" />`. Add `ariaLabel="Loading"` on those two. Do not add a close label in this plan. Plan 11 edits the dialog story.

## Do not

- Do not edit `Modal.tsx`, `RateLimitModal.tsx`, `ConfirmDeleteModal`, `Pagination`, or the table components.
- Do not add locale keys. Both apps already have `ui.loadingSpinner.ariaLabel` in `en-US.json` and `es.json`.
- Do not put an English fallback in the component.
