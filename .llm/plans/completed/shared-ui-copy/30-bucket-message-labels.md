**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

# Bucket message labels

`MessageCard` and `BucketMessageList` stop importing `next-intl`. Every string they show comes from a required `labels` prop. Callers in web and management-web pass the strings they already show. Screen copy does not change.

Parity source: Podverse `.cursor/rules/shared-ui-i18n.mdc`, `Breadcrumbs` (`navAriaLabel`), and `CursorPagination` (`prevLabel`, `nextLabel`, `pageLabel`). The set rule for several strings is one required `labels` object. In this repo, `BucketSummaryLabels` is the same shape. No Podverse edit: `@podverse/ui` already takes those strings as props and does not call `next-intl`.

## Rows

R22, R23, R5, R6, R7, R8, R9, R10

## Runs after

none

## Files

packages/ui/src/components/bucket/MessageCard/MessageCard.tsx
packages/ui/src/components/bucket/MessageCard/index.ts
packages/ui/src/components/bucket/MessageCard/MessageCard.stories.tsx
packages/ui/src/components/bucket/BucketMessageList/BucketMessageList.tsx
packages/ui/src/components/bucket/BucketMessageList/index.ts
packages/ui/src/components/bucket/BucketMessageList/BucketMessageList.stories.tsx
packages/ui/src/components/bucket/BucketMessageList/BucketMessageList.test.tsx
packages/ui/src/components/bucket/BucketMessagesPageContent/BucketMessagesPageContent.tsx
packages/ui/src/index.ts
apps/web/src/app/(main)/bucket/[id]/page.tsx
apps/web/src/app/(main)/bucket/[id]/BucketMessagesTabClient.tsx
apps/web/src/app/(main)/bucket/[id]/BucketMessagesPanel.tsx
apps/web/src/app/(main)/bucket/[id]/messages/BucketMessagesPageClient.tsx
apps/management-web/src/app/(main)/bucket/[id]/page.tsx
apps/management-web/src/app/(main)/bucket/[id]/BucketMessagesSectionClient.tsx
apps/management-web/src/app/(main)/bucket/[id]/BucketMessagesPanel.tsx
apps/management-web/src/app/(main)/bucket/[id]/messages/BucketMessagesPageClient.tsx
apps/management-web/i18n/originals/en-US.json
apps/management-web/i18n/originals/es.json

## Tests

Unit: add `packages/ui/src/components/bucket/BucketMessageList/BucketMessageList.test.tsx`. Render with `@testing-library/react` and Vitest, the same way `packages/ui/src/components/feedback/AppErrorBoundary/AppErrorBoundary.test.tsx` does. Cover the four cases under Steps. No API integration tests.

Playwright: do not add or edit specs. Visible copy, routes, and the delete and block requests stay as they are. Existing specs already open these screens: `apps/web/e2e/bucket-messages-bucket-owner.spec.ts`, `apps/web/e2e/bucket-messages-bucket-admin.spec.ts`, `apps/web/e2e/bucket-messages-non-admin.spec.ts`, `apps/web/e2e/bucket-messages-unauthenticated.spec.ts`, and the management-web `e2e/bucket-messages-*.spec.ts` files.

No Maestro flow.

## Release scratchpad

none

## Issue

none

## Prop shape

Export these types from the component files, from each component `index.ts`, and from `packages/ui/src/index.ts` (add the names to the existing `export type` blocks for `MessageCard` and `BucketMessageList`. Do not reorder other exports).

```ts
export type MessageCardLabels = {
  anonymousLabel: string;
  miniBreadcrumbAriaLabel: string;
  messageMenuAriaLabel: string;
  detailsOpenLabel: string;
  detailsCloseLabel: string;
};

export type BucketMessageListLabels = {
  emptyMessage: string;
  deleteLabel: string;
  blockSenderLabel: string;
  card: MessageCardLabels;
};
```

`MessageCard` takes one required `labels: MessageCardLabels`. Remove the optional props `anonymousLabel`, `detailsOpenLabel`, and `detailsCloseLabel` from `MessageCardProps`.

`BucketMessageList` takes one required `labels: BucketMessageListLabels`. Remove the optional prop `emptyMessage` from `BucketMessageListProps`. Remove `detailsOpenLabel` and `detailsCloseLabel` from `BucketMessageListItem`. Nothing in the repo sets those item fields.

`BucketMessagesPageContent` does not grow its own labels type. It takes `labels: BucketMessageListLabels` and passes that object through. Remove its `emptyMessage` prop.

There is no app-side hook. Each app builds the object once, in `BucketDetailPage`, and threads the same object down. The redirect-only page clients receive it as a prop and do not call `useTranslations` for it.

## Strings today

`MessageCard` (`useTranslations('buckets')` in `MessageCard`):

| What the screen shows | Key | Becomes |
| --- | --- | --- |
| Sender name when `senderName` is null or `''` | `buckets.anonymous` | `labels.anonymousLabel` |
| `aria-label` on the mini-breadcrumb row | `buckets.messages` | `labels.miniBreadcrumbAriaLabel` |
| Caret button `aria-label` | `buckets.messageMenuAriaLabel` | `labels.messageMenuAriaLabel` |
| Details summary, closed text | `buckets.messageDetails.show` | `labels.detailsOpenLabel` |
| Details summary, open text | `buckets.messageDetails.hide` | `labels.detailsCloseLabel` |

`BucketMessageList` (`useTranslations('buckets')` in `BucketMessageList`):

| What the screen shows | Key or literal | Becomes |
| --- | --- | --- |
| Overflow row | `buckets.delete` | `labels.deleteLabel` |
| Overflow row when block is offered | `buckets.blockSender` | `labels.blockSenderLabel` |
| Empty list | prop `emptyMessage`, or the literals `No public messages yet.` / `No messages yet.` | `labels.emptyMessage` only |

Leave these as they are. They are not catalog strings:

- The mini-breadcrumb separator character `>`.
- The snippet ellipsis in `snippet`.
- `new Date(createdAt).toLocaleString()` on the card.

## Keys

Web already has every key. Do not edit `apps/web/i18n/`. Do not rename keys. Do not delete `buckets.noPublicMessagesYet`. No caller reads it; the list's public empty sentence was a hardcoded literal, and no caller passes `variant="public"`.

Management already has `buckets.delete`, `buckets.messages`, `buckets.messageMenuAriaLabel`, and `common.bucketDetail.noMessagesYet`. Add the four missing keys under `buckets`, in both `apps/management-web/i18n/originals/en-US.json` and `es.json`, immediately after `messageMenuAriaLabel` and before `noMessagesYet`. Copy the words from web. Do not recase them.

en-US:

```json
"messageDetails": {
  "show": "Show details",
  "hide": "Hide details"
},
"blockSender": "Block sender",
"anonymous": "Anonymous",
```

es:

```json
"messageDetails": {
  "show": "Mostrar detalles",
  "hide": "Ocultar detalles"
},
"blockSender": "Bloquear remitente",
"anonymous": "Anónimo",
```

Then, from the repo root, run `npm run i18n:sync` and `npm run i18n:compile` so `apps/management-web/i18n/overrides/es.json` gains the new keys. Do not hand-edit `i18n/overrides/` or `i18n/compiled/`. Do not put English into `es.json`.

Management's empty sentence stays `tCommon('bucketDetail.noMessagesYet')`. Do not switch that screen to `buckets.noMessagesYet`.

## Where the object is built

Web, `apps/web/src/app/(main)/bucket/[id]/page.tsx`, function `BucketDetailPage`, next to the existing `const t = await getTranslations('buckets')` (that call is already there). Pass it to `BucketMessagesTabClient` and delete the `emptyMessage={t('noMessagesYet')}` prop on that element.

```ts
const labels: BucketMessageListLabels = {
  emptyMessage: t('noMessagesYet'),
  deleteLabel: t('delete'),
  blockSenderLabel: t('blockSender'),
  card: {
    anonymousLabel: t('anonymous'),
    miniBreadcrumbAriaLabel: t('messages'),
    messageMenuAriaLabel: t('messageMenuAriaLabel'),
    detailsOpenLabel: t('messageDetails.show'),
    detailsCloseLabel: t('messageDetails.hide'),
  },
};
```

Management, `apps/management-web/src/app/(main)/bucket/[id]/page.tsx`, function `BucketDetailPage`. It already has `const tCommon = await getTranslations('common')`. Add `const tBuckets = await getTranslations('buckets')`. Pass `labels` to `BucketMessagesSectionClient` and delete `emptyMessage={tCommon('bucketDetail.noMessagesYet')}`.

```ts
const labels: BucketMessageListLabels = {
  emptyMessage: tCommon('bucketDetail.noMessagesYet'),
  deleteLabel: tBuckets('delete'),
  blockSenderLabel: tBuckets('blockSender'),
  card: {
    anonymousLabel: tBuckets('anonymous'),
    miniBreadcrumbAriaLabel: tBuckets('messages'),
    messageMenuAriaLabel: tBuckets('messageMenuAriaLabel'),
    detailsOpenLabel: tBuckets('messageDetails.show'),
    detailsCloseLabel: tBuckets('messageDetails.hide'),
  },
};
```

Import the type with `import type` on its own line from `@metaboost/ui`. Both pages already have a type import from that package. Add `BucketMessageListLabels` to it.

Thread `labels` through these props, and remove `emptyMessage` from each:

- `BucketMessagesTabClient` → `BucketMessagesPanel` → `BucketMessageList` (web)
- `BucketMessagesSectionClient` → `BucketMessagesPanel` → `BucketMessageList` (management-web)
- `BucketMessagesPageClient` → `BucketMessagesPageContent` → `BucketMessageList` (both apps)

`apps/web/src/app/(main)/bucket/[id]/messages/page.tsx` and the management-web twin only redirect. They do not render the client. Still update `BucketMessagesPageClient` in both apps so the prop types compile. Do not build a second labels object there.

`BucketMessagesTabClient` keeps `useTranslations('buckets')` for `mapBucketMessagesToListItems`. That mapper fills amount lines and detail rows on the item. It does not set card chrome. Do not change `apps/web/src/lib/bucketMessagesMapShared.ts`.

## Steps

1. Add `MessageCardLabels` in `MessageCard.tsx`. Add required `labels` to `MessageCardProps`. Delete `anonymousLabel`, `detailsOpenLabel`, and `detailsCloseLabel`.
2. Remove `import { useTranslations } from 'next-intl'` and the `useTranslations('buckets')` call. Keep `'use client'`.
3. Use the labels fields with no fallback:
   - Sender: non-empty `senderName`, otherwise `labels.anonymousLabel`.
   - Mini-breadcrumb row: `aria-label={labels.miniBreadcrumbAriaLabel}`.
   - `CaretMenuDropdown`: `aria-label={labels.messageMenuAriaLabel}`.
   - Details summary: `labels.detailsOpenLabel` and `labels.detailsCloseLabel`, with no `??`.
4. Re-export `MessageCardLabels` from `MessageCard/index.ts` and from `packages/ui/src/index.ts`.
5. Add `BucketMessageListLabels` in `BucketMessageList.tsx`. Add required `labels`. Remove `emptyMessage` from the props. Remove `detailsOpenLabel` and `detailsCloseLabel` from `BucketMessageListItem`.
6. Remove the `next-intl` import, `useTranslations`, `useState`, `useEffect`, and the `react` import. Keep `'use client'`. Render the `messages` prop. Do not copy it into state.
7. Empty list: `<Text variant="muted">{labels.emptyMessage}</Text>`. Delete both English literals. `variant` stays on the props and still controls only this line: `const showActions = variant === 'management' && bucketId !== undefined`. It no longer picks a sentence.
8. Delete `handleDelete` and the `confirm(...)` branch. The overflow menu is rendered only when `onDelete` is defined, and that branch returned before `confirm`, so the dialog never ran. Do not add a key for it. The menu calls `onDelete` directly:

```tsx
const senderGuid = m.senderGuid;
const blockSender =
  onBlockSender !== undefined &&
  senderGuid !== undefined &&
  senderGuid !== null &&
  senderGuid !== ''
    ? {
        label: labels.blockSenderLabel,
        onBlock: () => {
          void onBlockSender(m.id, senderGuid, m.senderName ?? null);
        },
      }
    : undefined;
```

Spread `blockSender` onto the overflow menu only when it is defined. Do not use `as`. Pass `labels={labels.card}` to `MessageCard`. Do not pass `detailsOpenLabel`, `detailsCloseLabel`, or `anonymousLabel`.

9. Re-export `BucketMessageListLabels` from `BucketMessageList/index.ts` and from `packages/ui/src/index.ts`.
10. `BucketMessagesPageContent`: replace `emptyMessage` with `labels: BucketMessageListLabels` and pass `labels` to `BucketMessageList`. Leave `variant="management"`.
11. Thread `labels` and drop `emptyMessage` on the six app files listed under Files. Build the object only in the two `BucketDetailPage` functions, with the exact keys above.
12. Add the management keys and run the two i18n scripts.
13. Add the stories and the unit test below.

On the two `BucketMessagesPanel.tsx` files and on `packages/ui/src/index.ts`, edit only the list labels and the two type exports. Do not change the `Pagination` element or its props. Another plan in this set adds pagination label props in those same panels and other exports in `index.ts`.

## Stories

No `MessageCard` or `BucketMessageList` stories exist. Add them. Pass English literals. Do not import `next-intl` and do not wrap with `NextIntlClientProvider`. Follow `BucketSummary.stories.tsx`: `Meta`, `StoryObj`, `tags: ['autodocs']`, default export `meta` (Storybook requires that default). Named story exports.

Literals, matching en-US:

- anonymousLabel: `Anonymous`
- miniBreadcrumbAriaLabel: `Messages`
- messageMenuAriaLabel: `Open message actions menu`
- detailsOpenLabel: `Show details`
- detailsCloseLabel: `Hide details`
- deleteLabel: `Delete`
- blockSenderLabel: `Block sender`
- emptyMessage: `No messages yet.`

`MessageCard.stories.tsx`:

- `WithSender` — `senderName` set, `bodyVariant="full"`, no overflow menu, no details.
- `AnonymousWithMenu` — `senderName={null}`, one details section with one row, `overflowMenu` with Delete and Block sender, and two `miniBreadcrumbItems`. `createdAt` is `2026-01-15T15:04:00.000Z`.

`BucketMessageList.stories.tsx`:

- `WithMessages` — one item, `variant="management"`, a `bucketId`, `onDelete` no-op, the labels object above.
- `Empty` — `messages={[]}`, the same labels.

## Unit test

`BucketMessageList.test.tsx`. One labels object with distinct values (`Empty label`, `Delete label`, `Block label`, `Anon label`, `Crumb label`, `Menu label`, `Open label`, `Close label`) so a fallback would fail the assertion.

1. `messages={[]}` renders `Empty label` and does not render `No messages yet.` or `No public messages yet.`
2. One item with `senderName: null` and no details renders `Anon label` and does not render `Open label`.
3. One item with one details section renders `Open label` and `Close label`.
4. `variant="management"`, `bucketId` set, `onDelete` and `onBlockSender` spies, item `senderGuid` a non-empty string: the button named `Menu label` is present (`CaretMenuDropdown` puts `aria-label` on a `<button>`). Click it. Buttons named `Delete label` and `Block label` are present. Clicking them calls `onDelete` with the message id and `onBlockSender` with the id, the sender guid, and the sender name.

Do not assert class names, dates, or the snippet helper.

## Do not

- Do not edit `packages/ui/package.json`, `packages/ui/I18N-KEYS.md`, or `packages/ui/PACKAGES-UI.md`. Area F removes the `next-intl` dependency and rewrites those docs after this plan.
- Do not edit `.llm/plans/active/metaboost-refresh/`.
- Do not add `packages/i18n-catalog`.
- Do not change Podverse.
- Do not file a GitHub issue.
- Do not append `release-notes/scratchpad.md`.
