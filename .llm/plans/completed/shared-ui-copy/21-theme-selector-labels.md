**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R20, R5, R6, R8, R9, R10

## Runs after

20

## Files

- packages/ui/src/components/navigation/ThemeSelector/ThemeSelector.tsx
- packages/ui/src/components/navigation/ThemeSelector/ThemeSelector.stories.tsx
- packages/ui/src/components/navigation/ThemeSelector/index.ts
- packages/ui/src/index.ts
- apps/web/src/app/(main)/settings/SettingsPageContent.tsx
- apps/management-web/src/app/(main)/settings/SettingsContent.tsx

## Tests

none

Option text stays Light / Dark / Dracula (Spanish Claro / Oscuro / Dracula). The settings field label stays `settings.theme` ("Theme" / "Tema"). No API change. Do not add a unit test or a Playwright spec, and do not edit existing specs.

## Release scratchpad

none

## Issue

none

## Change

`ThemeSelector` (`packages/ui/src/components/navigation/ThemeSelector/ThemeSelector.tsx`) stops importing `next-intl`. It shows three option labels plus an accessible name, so those strings are one required `labels` prop. Plan 20 has already landed. On the two settings files, leave the `useTranslations('ui.tabs')` hook and the `<Tabs navAriaLabel>` prop from that plan.

Do not edit `packages/ui/package.json`, `packages/ui/I18N-KEYS.md`, or `packages/ui/PACKAGES-UI.md`. Do not add a key. Do not delete `ui.themeSelector.useThemeAriaLabel` from either app's catalogs. The component does not read that key today, and this change does not start reading it. Option accessible names stay the option text.

## Prop

Export these from `ThemeSelector.tsx`:

```ts
export type ThemeSelectorLabels = {
  light: string;
  dark: string;
  dracula: string;
  groupAriaLabel: string;
};

export type ThemeSelectorProps = {
  /** Visible field label. Omitted when the control should have no visible label. */
  label?: string;
  labels: ThemeSelectorLabels;
};
```

`THEMES` in `packages/ui/src/lib/settingsCookie.ts` is `'light' | 'dark' | 'dracula'`. Build options with `labels[value]` inside the existing `THEMES.map`. That index is `string` because those three keys are on `ThemeSelectorLabels`. Do not add a type assertion.

Accessible name, same rule as today (`label ?? t('groupAriaLabel')`):

```ts
aria-label={label ?? labels.groupAriaLabel}
```

`label` stays optional. Settings pages pass a visible label from `settings.theme`. The Storybook story passes no `label`, and the accessible name is then `labels.groupAriaLabel`. Do not require `label`. Do not drop `groupAriaLabel`.

`Select` (`packages/ui/src/components/form/Select/Select.tsx`) already renders a `<label>` when `label` is set and uses `aria-label={ariaLabel ?? label}` on the `<select>`. Keep passing both `label` and `aria-label` through.

Delete the `useTranslations` import. Leave `useTheme`, `isTheme`, `THEMES`, and `Select`.

## Exports

`packages/ui/src/components/navigation/ThemeSelector/index.ts` today exports only the component. Add:

```ts
export type { ThemeSelectorLabels, ThemeSelectorProps } from './ThemeSelector';
```

In `packages/ui/src/index.ts`, the value export is `export { ThemeSelector } from './components/navigation/ThemeSelector/index';` (near the other navigation exports). Add the type export on the next line, from that same path. Leave the `Tabs` and `NavBar` export blocks as you find them, including any `navAriaLabel` field already on `TabsProps`. Do not add `NavBarLabels`; plan 22 does that.

## Stories

`ThemeSelector.stories.tsx` has no `NextIntlClientProvider`. Do not add one. The `ThemeProvider` decorator stays. `Default` args:

```ts
const themeLabels = {
  light: 'Light',
  dark: 'Dark',
  dracula: 'Dracula',
  groupAriaLabel: 'Theme',
};

export const Default: Story = {
  args: {
    labels: themeLabels,
  },
};
```

No `label` arg, so the story still has no visible field label.

## Call sites

One site per app. Do not add a hook.

`SettingsPageContent` (`SettingsPageContent` in `apps/web/src/app/(main)/settings/SettingsPageContent.tsx`): next to the existing translation hooks, add `const tTheme = useTranslations('ui.themeSelector')`. The general-tab control is `<ThemeSelector label={tSettings('theme')} />`. Pass:

```tsx
<ThemeSelector
  label={tSettings('theme')}
  labels={{
    light: tTheme('light'),
    dark: tTheme('dark'),
    dracula: tTheme('dracula'),
    groupAriaLabel: tTheme('groupAriaLabel'),
  }}
/>
```

`SettingsContent` (`SettingsContent` in `apps/management-web/src/app/(main)/settings/SettingsContent.tsx`): the same hook and the same props on its `<ThemeSelector label={tSettings('theme')} />`.

`useTranslations` is already imported in both files.

## Leave in place

In both settings files, do not edit `ConfirmDeleteModal`, `PasswordStrengthMeter`, the locale `Select`, the `<Tabs>` element except to keep plan 20's `navAriaLabel`, or any other prop. Do not edit `i18n/originals` or `i18n/overrides`.
