**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R14, R5, R6, R7, R8, R9, R10, R38, R39

## Runs after

10, 11

## Files

packages/ui/src/components/modal/Modal/RateLimitModal.tsx
packages/ui/src/components/modal/Modal/index.ts
packages/ui/src/index.ts
packages/helpers/src/time/rateLimitRetryDuration.ts
packages/helpers/src/time/rateLimitRetryDuration.test.ts
packages/helpers/src/index.ts
apps/web/src/lib/useRateLimitModalLabels.ts
apps/web/src/app/auth/verify-email/page.tsx
apps/web/src/app/auth/confirm-email-change/page.tsx
apps/web/src/app/auth/set-password/page.tsx
apps/web/src/app/(auth)/signup/page.tsx
apps/web/src/app/(auth)/reset-password/page.tsx
apps/web/src/app/(auth)/login/page.tsx
apps/web/src/app/(auth)/forgot-password/page.tsx
apps/web/src/app/(main)/invite/[token]/InvitePageClient.tsx
apps/management-web/src/app/(auth)/login/page.tsx

## Tests

Unit: add `packages/helpers/src/time/rateLimitRetryDuration.test.ts`. Vitest, same shape as `packages/helpers/src/time/addMonths.test.ts`. Import `rateLimitRetryDuration` from `./rateLimitRetryDuration.js`. Cover these inputs and no others:

- `undefined`, `null`, `NaN`, `Infinity`, `-Infinity`, `0`, `-1` each return `undefined`.
- `0.1` and `1` return `{ unit: 'seconds', count: 1 }`.
- `59` returns `{ unit: 'seconds', count: 59 }`.
- `59.1` returns `{ unit: 'minutes', count: 1 }` (ceil to 60, then minutes).
- `60` returns `{ unit: 'minutes', count: 1 }`.
- `61` returns `{ unit: 'minutes', count: 2 }`.
- `120` returns `{ unit: 'minutes', count: 2 }`.
- `120.1` returns `{ unit: 'minutes', count: 3 }`.

No API integration test. No Playwright spec. No Maestro flow. Rate limits are disabled in E2E, and **e2e-page-tests** says not to assert 429. Visible copy stays the strings under `ui.rateLimitModal` plus `ui.modal.ariaClose`. Do not add or edit a spec. Do not edit locale JSON. Do not unit-test the hook; it only calls `t()`. There is no RateLimitModal story. Do not add one.

## Release scratchpad

none

## Issue

none

## Change

`RateLimitModal` has three plain strings. One required `labels` prop. The component does not take `retryAfterSeconds`, does not take function fields, and does not choose minutes or seconds.

Plan 11 leaves this file calling `useTranslations` for `ui.rateLimitModal` and for `ui.modal`, and passing `closeAriaLabel={tModal('ariaClose')}` into `Modal`. Remove both calls, the `next-intl` import, the `useMemo` import, and the body computation. Keep the `'use client'` directive. Keep `withBackdrop` and `backdropOpaque`. `Modal` is always closable here, so pass `onClose` and `closeAriaLabel={labels.closeAriaLabel}` directly. Do not call `modalCloseProps`.

```ts
export type RateLimitModalLabels = {
  title: string;
  body: string;
  closeAriaLabel: string;
};

export type RateLimitModalProps = {
  open: boolean;
  onClose: () => void;
  labels: RateLimitModalLabels;
};
```

Heading text is `labels.title`. The paragraph is `labels.body`. When `open` is false, return `null` as the file does today.

Export `RateLimitModalLabels` from `packages/ui/src/components/modal/Modal/index.ts` and from the modal `export type` block in `packages/ui/src/index.ts`, next to `RateLimitModalProps`. Keep the `modalCloseProps` export from plan 11. Do not reorder the rest of that file. Do not import `@metaboost/helpers` from `packages/ui`.

## Duration helper

Both apps need the same wait arithmetic, and it is a duration calculation, so it lives in `@metaboost/helpers` (`packages/helpers/src/time/`), not in the modal and not copied into each app. There is no existing helper that rounds a retry-after value into minutes or seconds.

Add `packages/helpers/src/time/rateLimitRetryDuration.ts`. Import `SECONDS_PER_MINUTE` from `./constants.js` (Tier A `.js` specifier). That constant is 60, the same cutoff as `secs >= 60` in `RateLimitModal.tsx` today. Do not add a new constant. Do not export `SECONDS_PER_MINUTE` from the package index; it stays an internal import.

Ceil the seconds first, then choose the unit. That order is what the screen shows today: `59.1` becomes 1 minute, and `61` becomes 2 minutes.

```ts
import { SECONDS_PER_MINUTE } from './constants.js';

/** Unit and count for a rate-limit wait sentence. Undefined when the wait is absent, not finite, or not positive. */
export type RateLimitRetryDuration = {
  unit: 'minutes' | 'seconds';
  count: number;
};

export function rateLimitRetryDuration(
  retryAfterSeconds: number | null | undefined,
): RateLimitRetryDuration | undefined {
  if (
    retryAfterSeconds === undefined ||
    retryAfterSeconds === null ||
    !Number.isFinite(retryAfterSeconds) ||
    retryAfterSeconds <= 0
  ) {
    return undefined;
  }
  const secs = Math.ceil(retryAfterSeconds);
  if (secs >= SECONDS_PER_MINUTE) {
    return { unit: 'minutes', count: Math.ceil(secs / SECONDS_PER_MINUTE) };
  }
  return { unit: 'seconds', count: secs };
}
```

In `packages/helpers/src/index.ts`, after the `toDateTimeLocalValue` export, add a value line and a separate type line:

```ts
export { rateLimitRetryDuration } from './time/rateLimitRetryDuration.js';
export type { RateLimitRetryDuration } from './time/rateLimitRetryDuration.js';
```

## Web hook

Eight web call sites build the same three strings. The app has no `src/hooks/` directory. Add `apps/web/src/lib/useRateLimitModalLabels.ts` with `'use client'` as the first line. The hook takes `retryAfterSeconds`. It returns `RateLimitModalLabels`. It does not format a time phrase itself.

```ts
'use client';

import { useTranslations } from 'next-intl';

import { rateLimitRetryDuration } from '@metaboost/helpers';
import type { RateLimitModalLabels } from '@metaboost/ui';

export function useRateLimitModalLabels(
  retryAfterSeconds: number | null | undefined,
): RateLimitModalLabels {
  const t = useTranslations('ui.rateLimitModal');
  const tModal = useTranslations('ui.modal');
  const duration = rateLimitRetryDuration(retryAfterSeconds);
  let body: string;
  if (duration === undefined) {
    body = t('bodyFallback');
  } else {
    switch (duration.unit) {
      case 'minutes':
        body = t('bodyWithTime', { time: t('timeMinutes', { count: duration.count }) });
        break;
      case 'seconds':
        body = t('bodyWithTime', { time: t('timeSeconds', { count: duration.count }) });
        break;
    }
  }
  return {
    title: t('title'),
    body,
    closeAriaLabel: tModal('ariaClose'),
  };
}
```

The `switch` is exhaustive: both `unit` members assign `body`, and there is no `default`. A new `unit` must fail the typecheck because `body` would be unset. Do not use a type assertion. Do not add a `default` that calls `t(...)`.

Import the hook with a value import. `import type` stays on its own line. Styles stay last.

Call `const rateLimitLabels = useRateLimitModalLabels(rateLimitRetrySeconds)` in the component that already owns that state, with the other hooks, before any `return`. Pass `labels={rateLimitLabels}` on the existing `<RateLimitModal>`. Remove `retryAfterSeconds` from that element. Keep `open` and `onClose`.

The component is `VerifyEmailContent` in `verify-email/page.tsx`, `ConfirmEmailChangeContent` in `confirm-email-change/page.tsx`, `ResetPasswordContent` in `reset-password/page.tsx`, and `InvitePageClient` in `InvitePageClient.tsx`. The other four pages call it in the default export.

Import path `../../../lib/useRateLimitModalLabels` from the seven `page.tsx` files. Import path `../../../../lib/useRateLimitModalLabels` from `InvitePageClient.tsx`. Those pages do not import `rateLimitRetryDuration`.

`verify-email/page.tsx` and `confirm-email-change/page.tsx` also render `LoadingSpinner`. Do not change that element. Do not change `LoginForm`, `SignupForm`, or the other auth form props. Those belong to area D. Plan 43 leaves `RateLimitModal` alone except to say not to spread form labels onto it.

## Management web

One call site, `apps/management-web/src/app/(auth)/login/page.tsx`. Do not add a hook. The page already imports `useTranslations` and `AUTH_MESSAGE_LOGIN_FAILED` from `@metaboost/helpers`. Add `rateLimitRetryDuration` to that helpers import. Add `useTranslations('ui.rateLimitModal')` and `useTranslations('ui.modal')`.

Build `labels` in the page with the same three fields and the same `t` calls as the web hook, including the same exhaustive `switch` on `rateLimitRetryDuration(rateLimitRetrySeconds)`. Keep that switch in the page. Do not copy `Math.ceil` or the 60-second comparison into the page. Add `labels={...}` on the existing `<RateLimitModal>` and remove `retryAfterSeconds`. Do not change `LoginForm`.

## Do not

- Do not edit `Modal.tsx` except through the props it already requires.
- Do not edit locale JSON. Both apps already have `ui.rateLimitModal` (`title`, `bodyWithTime`, `bodyFallback`, `timeMinutes`, `timeSeconds`) and `ui.modal.ariaClose`.
- Do not put the minute-versus-second branch in `RateLimitModal` or in a second copy beside the helper.
- Do not show minutes only. A wait under 60 seconds after `Math.ceil` stays in seconds.
- Do not edit `../podverse`.
- Do not add an app file that only re-exports `rateLimitRetryDuration`.
