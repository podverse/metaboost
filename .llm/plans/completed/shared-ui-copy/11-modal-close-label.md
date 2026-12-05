**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R13, R5, R6, R7, R8, R9, R10

## Runs after

10

## Files

packages/ui/src/components/modal/Modal/Modal.tsx
packages/ui/src/components/modal/Modal/index.ts
packages/ui/src/index.ts
packages/ui/src/components/modal/Modal/Modal.stories.tsx
packages/ui/src/components/modal/Modal/RateLimitModal.tsx
packages/ui/src/components/modal/ConfirmDeleteModal/ConfirmDeleteModal.tsx
packages/ui/src/components/navigation/Pagination/GoToPageModal.tsx
apps/web/src/components/useApplyToDescendantsModal.tsx
apps/web/src/app/(main)/buckets/BucketForm.tsx
apps/management-web/src/components/buckets/BucketForm.tsx

## Tests

No unit test, no API integration test, no Playwright spec, and no Maestro flow. The close button's accessible name stays `ui.modal.ariaClose` ("Close" in en-US). The button still renders only when `onClose` is set. Do not add or edit a spec. Do not edit locale JSON.

## Release scratchpad

none

## Issue

none

## Change

`Modal` has one user-visible string: the close button `aria-label`, today `t('ariaClose')` from `ui.modal`. Remove the `next-intl` import. One required string, named `closeAriaLabel`, and only when the close button exists.

`NavigationLoadingOverlay` renders `Modal` without `onClose`. It must stay that way. Do not thread a close label through the overlay or `NavigationProvider`.

Use this prop union. Do not use a type assertion.

```ts
type ModalChromeProps = {
  children: React.ReactNode;
  withBackdrop?: boolean;
  backdropOpaque?: boolean;
  clickThrough?: boolean;
  contentTransparent?: boolean;
  className?: string;
};

export type ModalCloseProps =
  | { onClose?: undefined }
  | { onClose: () => void; closeAriaLabel: string };

export type ModalProps = ModalChromeProps & ModalCloseProps;
```

Keep the existing defaults for the chrome props. Render the close button only when `onClose` is a function, with `aria-label={closeAriaLabel}`. Narrow with `'closeAriaLabel' in props && props.onClose !== undefined` (or an equivalent check the type checker accepts) so the label is a `string` in that branch. Do not default the label to `"Close"`.

Callers that sometimes omit `onClose` cannot pass `onClose={condition ? undefined : fn}` together with `closeAriaLabel` and satisfy the union. Export this helper from `Modal.tsx`:

```ts
export function modalCloseProps(
  onClose: (() => void) | undefined,
  closeAriaLabel: string
): ModalCloseProps {
  if (onClose === undefined) {
    return {};
  }
  return { onClose, closeAriaLabel };
}
```

When `onClose` is always a function, pass `onClose` and `closeAriaLabel` directly. Do not call the helper.

Export `modalCloseProps` and `ModalCloseProps` from `packages/ui/src/components/modal/Modal/index.ts`. From `packages/ui/src/index.ts`, add a separate value line `export { modalCloseProps } from './components/modal/Modal/index';` and add `ModalCloseProps` to the existing modal `export type` block (`ModalDialogContentProps`, `ModalProps`, `RateLimitModalProps`). Do not reorder the rest of that file.

## Call sites that always close

These already import `useTranslations`. Add `const tModal = useTranslations('ui.modal')` and pass `closeAriaLabel={tModal('ariaClose')}`. Leave their other `useTranslations` calls in place. Later plans replace those calls. Do not add a comment about that.

- `RateLimitModal.tsx`: `<Modal withBackdrop backdropOpaque onClose={onClose} closeAriaLabel={tModal('ariaClose')}>`. Do not change the rate-limit body copy in this plan.
- `GoToPageModal.tsx`: the `<Modal withBackdrop onClose={handleClose}>` at the return. Add `closeAriaLabel={tModal('ariaClose')}`. Do not change the go-to-page strings in this plan.

## Call sites that hide the close button while work is in progress

Use `modalCloseProps`. Spread it onto `Modal`. The label argument is `tModal('ariaClose')` from `useTranslations('ui.modal')`.

- `ConfirmDeleteModal.tsx`: today `onClose={confirmLoading ? undefined : onCancel}`. Spread `modalCloseProps(confirmLoading ? undefined : onCancel, tModal('ariaClose'))`. Keep `translationKeyPrefix` and the other strings for plan 13.
- `apps/web/src/components/useApplyToDescendantsModal.tsx`: the `<Modal` inside `modal`. This file does not import `next-intl` yet. Add `import { useTranslations } from 'next-intl';` and call it inside the hook. Spread `modalCloseProps(options.loading ? undefined : dismiss, tModal('ariaClose'))`. Import `modalCloseProps` from `@metaboost/ui` on the existing value import. `BucketNotificationsBell.tsx` only calls the hook. Do not edit it.
- `apps/web/src/app/(main)/buckets/BucketForm.tsx`: the `<Modal` in the apply-to-descendants block (`showApplyToDescendantsModal`). `t` is `useTranslations('buckets')`. Add `tModal`. Spread `modalCloseProps(loading ? undefined : () => setShowApplyToDescendantsModal(false), tModal('ariaClose'))`.
- `apps/management-web/src/components/buckets/BucketForm.tsx`: the `<Modal` in the same kind of block. `t` is `useTranslations('common.bucketForm')`. Add `tModal` and the same spread with `setShowApplyToDescendantsModal`.

## Stories

`Modal.stories.tsx` story `WithDialogContent` passes `onClose`. Add `closeAriaLabel: 'Close'`. The other stories do not pass `onClose` and do not get a close label. Plan 10 already added `ariaLabel="Loading"` on the spinner stories. Leave those.

## Do not

- Do not edit `NavigationLoadingOverlay.tsx` or `NavigationContext.tsx`.
- Do not change `RateLimitModal`, `ConfirmDeleteModal`, or `GoToPageModal` public props in this plan.
- Do not edit table components, auth pages, or locale JSON.
- Do not put an English fallback in `Modal`.
