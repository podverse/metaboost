**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R15, R16, R5, R6, R7, R8, R9, R10

## Runs after

11, 12

## Files

packages/ui/src/components/modal/ConfirmDeleteModal/ConfirmDeleteModal.tsx
packages/ui/src/components/modal/ConfirmDeleteModal/ConfirmDeleteModal.stories.tsx
packages/ui/src/components/modal/ConfirmDeleteModal/index.ts
packages/ui/src/index.ts
apps/web/src/lib/useConfirmDeleteUserLabels.ts
apps/web/src/app/(main)/settings/SettingsPageContent.tsx
apps/web/src/components/terms/TermsAcceptanceFlow.tsx
apps/web/src/app/(main)/bucket/[id]/settings/BucketSettingsDeleteClient.tsx

## Tests

No unit test, no API integration test, no Playwright spec, and no Maestro flow. Button text and the confirmation sentence stay the strings each caller already loads (`cancel`, `delete`, `message`, `fallbackName`). The close control still goes away while `confirmLoading` is true. Do not add or edit a spec. Do not edit locale JSON.

## Release scratchpad

none

## Issue

none

## Change

`ConfirmDeleteModal` has several strings. Replace `translationKeyPrefix` and `displayName` with one required `labels` prop. The display name is a value the caller already has, so the caller formats `message` with `t('message', { name })` and passes a finished string. The component does not call `useTranslations` and does not interpolate.

The empty-name substitution stays the caller's job, in one place per call site: `const shownName = name !== '' ? name : t('fallbackName')`, then `t('message', { name: shownName })`. That is the same sentence the component builds today.

```ts
export type ConfirmDeleteModalLabels = {
  message: string;
  cancel: string;
  delete: string;
  closeAriaLabel: string;
};

export type ConfirmDeleteModalProps = {
  open: boolean;
  labels: ConfirmDeleteModalLabels;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLoading?: boolean;
};
```

Remove the `next-intl` import, including the `ui.modal` call from plan 11. Body is `<p>{labels.message}</p>`. Cancel button text is `labels.cancel`. Delete button text is `labels.delete`. Keep the loading and disabled behavior, and keep `variant="secondary"` and `variant="danger"`.

The close button is hidden while `confirmLoading` is true. Spread `modalCloseProps(confirmLoading ? undefined : onCancel, labels.closeAriaLabel)` onto `Modal`. Import `modalCloseProps` from `../Modal/index`. Keep `withBackdrop` and `backdropOpaque`.

Add `packages/ui/src/components/modal/ConfirmDeleteModal/index.ts`:

```ts
export { ConfirmDeleteModal } from './ConfirmDeleteModal';
export type {
  ConfirmDeleteModalLabels,
  ConfirmDeleteModalProps,
} from './ConfirmDeleteModal';
```

Point `packages/ui/src/index.ts` at that index instead of the `.tsx` file. Export both types. Keep the `modalCloseProps` and `RateLimitModalLabels` exports from plans 11 and 12.

## Direct callers

Do not edit `packages/ui/src/components/table/ResourceTableWithFilter/ResourceTableWithFilter.tsx`. It still passes `displayName` and `translationKeyPrefix`. That file will not typecheck until area E (step 06). Leave it.

Two web screens delete the signed-in user with `common.confirmDeleteUser`. Add `apps/web/src/lib/useConfirmDeleteUserLabels.ts` (`'use client'` first line):

```ts
'use client';

import { useTranslations } from 'next-intl';

import type { ConfirmDeleteModalLabels } from '@metaboost/ui';

export function useConfirmDeleteUserLabels(name: string): ConfirmDeleteModalLabels {
  const t = useTranslations('common.confirmDeleteUser');
  const tModal = useTranslations('ui.modal');
  const shownName = name !== '' ? name : t('fallbackName');
  return {
    message: t('message', { name: shownName }),
    cancel: t('cancel'),
    delete: t('delete'),
    closeAriaLabel: tModal('ariaClose'),
  };
}
```

- `SettingsPageContent.tsx` (anchor: `deleteDisplayName` useMemo, and the `<ConfirmDeleteModal` near the end). Keep the useMemo that picks display name, username, email, then `tSettings('deleteAccountFallbackName')`. Pass `labels={useConfirmDeleteUserLabels(deleteDisplayName)}`. Remove `displayName` and `translationKeyPrefix`. Do not edit `Tabs`, `ThemeSelector`, or `PasswordStrengthMeter` in this file. Those belong to other areas.
- `TermsAcceptanceFlow.tsx` (anchor: the `displayName` useMemo and the `<ConfirmDeleteModal` at the bottom). Keep the useMemo that ends in `t('deleteFallbackName')` from `termsGate`. Pass `labels={useConfirmDeleteUserLabels(displayName)}`. Remove `displayName` and `translationKeyPrefix` from the modal element. The useMemo variable can keep its name.

Bucket delete uses a different prefix, so it does not use that hook. In `BucketSettingsDeleteClient.tsx`, `t` is already `useTranslations('buckets')`. Add `const tDelete = useTranslations('buckets.settingsDeleteConfirm')` and `const tModal = useTranslations('ui.modal')`. `shownName` is `bucketName !== '' ? bucketName : tDelete('fallbackName')`. Pass `labels` with `message: tDelete('message', { name: shownName })`, `cancel`, `delete`, and `closeAriaLabel: tModal('ariaClose')`. Remove `displayName` and `translationKeyPrefix`.

## Stories

`ConfirmDeleteModal.stories.tsx` drops `NextIntlClientProvider`, the `messages` object, and the `next-intl` import. Pass English literals that match the story's current catalog copy.

Shared button strings: `cancel: 'Cancel'`, `delete: 'Delete'`, `closeAriaLabel: 'Close'`.

- Closed, Open, and Interactive: `message: 'Are you sure you want to delete My Bucket? This cannot be undone.'`
- OpenWithFallbackName: `message: 'Are you sure you want to delete this bucket? This cannot be undone.'`
- ConfirmLoading: `message: 'Are you sure you want to delete Item to delete? This cannot be undone.'` and `confirmLoading: true`

Remove `translationKeyPrefix` and `displayName` from every story. Keep the interactive open and loading behavior.

## Label contract for step 06

Prop name: `labels`. Type name: `ConfirmDeleteModalLabels`. Exported from `packages/ui/src/components/modal/ConfirmDeleteModal/index.ts` and from `packages/ui/src/index.ts`.

Fields: `message: string`, `cancel: string`, `delete: string`, `closeAriaLabel: string`.

`message` is the finished sentence. `closeAriaLabel` is `ui.modal.ariaClose` and is passed to `Modal`. There is no `translationKeyPrefix` and no `displayName` prop.

For a caller that still has a prefix such as `common.confirmDeleteBucket`, `common.confirmDeleteAdmin`, `common.confirmDeleteTermsVersion`, or `common.confirmDeleteUser`:

```ts
const t = useTranslations(prefix);
const tModal = useTranslations('ui.modal');
const shownName = name !== '' ? name : t('fallbackName');
const labels: ConfirmDeleteModalLabels = {
  message: t('message', { name: shownName }),
  cancel: t('cancel'),
  delete: t('delete'),
  closeAriaLabel: tModal('ariaClose'),
};
```

`common.confirmDeleteTermsVersion.message` has no `{name}` placeholder. Passing `{ name: shownName }` still matches today's `t('message', { name })` call. Do not change that key.

## Do not

- Do not edit `ResourceTableWithFilter.tsx`, `TableWithFilter.tsx`, or any `*TableWithFilter.tsx` app wrapper.
- Do not edit locale JSON. Do not rename keys.
- Do not add an English default on the modal.
