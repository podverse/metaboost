**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R19, R5, R6, R7, R9, R10

## Runs after

none

## Files

- packages/ui/src/components/navigation/Tabs/Tabs.tsx
- packages/ui/src/components/navigation/Tabs/Tabs.stories.tsx
- packages/ui/src/components/bucket/BucketSettingsTabs/BucketSettingsTabs.tsx
- apps/web/src/components/NavTabs.tsx
- apps/management-web/src/components/NavTabs.tsx
- apps/web/src/app/(main)/settings/SettingsPageContent.tsx
- apps/management-web/src/app/(main)/settings/SettingsContent.tsx
- apps/web/src/app/(main)/bucket/[id]/BucketDetailTabsClient.tsx
- apps/management-web/src/app/(main)/bucket/[id]/BucketDetailTabsClient.tsx
- apps/management-web/src/app/(main)/user/[id]/edit/EditUserTabs.tsx
- apps/web/src/app/(main)/bucket/[id]/settings/BucketSettingsContent.tsx
- apps/management-web/src/app/(main)/bucket/[id]/settings/page.tsx
- apps/management-web/src/app/(main)/bucket/[id]/settings/BucketSettingsTabsSlotMount.tsx

## Tests

none

Visible tab labels, the landmark text "Section navigation" / "Navegación de sección", routes, and active-tab matching stay the same. No API change. Do not add a unit test or a Playwright spec, and do not edit existing specs.

## Release scratchpad

none

## Issue

none

## Change

`Tabs` (`packages/ui/src/components/navigation/Tabs/Tabs.tsx`) stops importing `next-intl`. It has one user-visible string, the `<nav>` landmark, so it takes one required prop. That matches Podverse `packages/ui/src/components/navigation/Breadcrumbs/Breadcrumbs.tsx` (`navAriaLabel: string`, required, no English default).

Do not introduce a `TabsLabels` type. Do not give the prop an English default. Do not edit `packages/ui/package.json`, `packages/ui/src/index.ts`, `packages/ui/I18N-KEYS.md`, or `packages/ui/PACKAGES-UI.md`. `TabsProps` is already exported from `packages/ui/src/components/navigation/Tabs/index.ts` and from `packages/ui/src/index.ts`, so the new field rides that export. `BucketSettingsTabsProps` is already exported the same way.

Leave `usePathname` from `next/navigation`. Leave `TabItem.label` as the caller-supplied visible tab text. Leave `exactMatch`, `activeHref`, and `activeItemKey` as they are.

## Prop

On `TabsProps`, add a required field:

```ts
/** Landmark label for the `<nav>`. The app passes the localized string. */
navAriaLabel: string;
```

`Tabs` renders `<nav aria-label={navAriaLabel}>`. Delete the `useTranslations` import and the `const t = useTranslations('ui.tabs')` line.

Catalog key, unchanged, read by every app caller: `ui.tabs.navAriaLabel`. English value stays `Section navigation`. Spanish value stays `Navegación de sección`. Do not add a key.

## Stories

`Tabs.stories.tsx` has no `NextIntlClientProvider`. Do not add one. Add this const and pass it on `Default`, `AdminsActive`, and `WrappingNarrow`:

```ts
const navAriaLabel = 'Section navigation';
```

## Shared component that renders Tabs

`BucketSettingsTabs` (`BucketSettingsTabs` in `packages/ui/src/components/bucket/BucketSettingsTabs/BucketSettingsTabs.tsx`) cannot call `useTranslations`. Add required `navAriaLabel: string` to `BucketSettingsTabsProps` and pass it to `<Tabs>`. Tab item labels stay the existing href/label props. The self-import of `Tabs` and `Link` from `@metaboost/ui` stays.

## App call sites

Each direct `<Tabs>` and each `<BucketSettingsTabs>` passes `navAriaLabel={tTabs('navAriaLabel')}` from `useTranslations('ui.tabs')` on a client, or `getTranslations('ui.tabs')` on a server. One string repeated at several sites is not a labels object, so do not add a hook.

`NavTabs` in `apps/web/src/components/NavTabs.tsx` and `apps/management-web/src/components/NavTabs.tsx` has no other callers. Both files still have to typecheck. In each, call `useTranslations('ui.tabs')` and pass `navAriaLabel`. Leave `NavTabsProps` as `{ items: TabItem[] }`.

Client components that already import `next-intl` only add the second hook. Components that do not import it yet add `import { useTranslations } from 'next-intl';` with the external imports (`next/navigation` before `next-intl`).

| Call site | Anchor | How it gets the string |
| --- | --- | --- |
| `SettingsPageContent` | `fullWidthAboveConstrained` `<Tabs>` near the `ContentPageLayout` return | `const tTabs = useTranslations('ui.tabs')` next to the existing `useTranslations('profile')` / `useTranslations('settings')` hooks |
| `SettingsContent` | same `<Tabs>` shape | same hook |
| `BucketDetailTabsClient` (web and management-web) | the `<Tabs>` return | new `useTranslations('ui.tabs')` hook |
| `EditUserTabs` | the `<Tabs>` return; existing hook is `useTranslations('common.userForm')` | add `useTranslations('ui.tabs')` beside it |
| `BucketSettingsContent` | `setTabsSlot(<BucketSettingsTabs ...>)` inside `useLayoutEffect` | `const tTabs = useTranslations('ui.tabs')` beside `useTranslations('buckets')`, pass the prop, add `tTabs` to the effect dependency list |
| management-web `bucket/[id]/settings/page.tsx` | `<BucketSettingsTabsSlotMount>` in the server page `BucketSettingsPage` | `const tTabs = await getTranslations('ui.tabs')` beside `getTranslations('buckets')`, pass `navAriaLabel={tTabs('navAriaLabel')}` |

`BucketSettingsTabsSlotMount` spreads `BucketSettingsTabsProps` onto `BucketSettingsTabs`. Add `props.navAriaLabel` to the `useLayoutEffect` dependency array. Do not collapse that array into `props`.

## Leave in place

`SettingsPageContent` is also edited by later plans in this set (theme selector, and areas A and D). `SettingsContent` is also edited for the theme selector and by area D. In both files, change only the new `ui.tabs` hook and the `<Tabs>` `navAriaLabel` prop. Leave `ConfirmDeleteModal`, `PasswordStrengthMeter`, `ThemeSelector`, the locale `Select`, and every other prop as you find them.

Do not edit app layouts. Do not edit `i18n/originals` or `i18n/overrides`.
