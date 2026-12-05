**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R21, R5, R6, R8, R9, R10

## Runs after

21

## Files

- packages/ui/src/components/navigation/NavBar/NavBar.tsx
- packages/ui/src/components/navigation/NavBar/NavBar.stories.tsx
- packages/ui/src/components/navigation/NavBar/index.ts
- packages/ui/src/index.ts
- apps/web/src/components/NavBar.tsx
- apps/management-web/src/components/NavBar.tsx
- apps/web/i18n/originals/en-US.json
- apps/web/i18n/originals/es.json
- apps/web/i18n/overrides/es.json
- apps/management-web/i18n/originals/en-US.json
- apps/management-web/i18n/originals/es.json
- apps/management-web/i18n/overrides/es.json

## Tests

none

Login link text stays "Log in" / "Iniciar sesión". Logout stays "Logout" / "Cerrar sesión". The menu landmark stays "User menu" / "Menú de usuario". The empty-name glyph stays the em dash already rendered in `NavBar`. No API change. Do not add a unit test or a Playwright spec, and do not edit existing specs.

## Release scratchpad

none

## Issue

none

## Change

`NavBar` (`packages/ui/src/components/navigation/NavBar/NavBar.tsx`) stops importing `next-intl`. It shows several strings, so they are one required `labels` prop. Plan 21 has already landed. In `packages/ui/src/index.ts`, leave the `ThemeSelectorLabels` export and every other export as you find them.

App shells stay the wrappers. `apps/web/src/app/(main)/layout.tsx` and `apps/management-web/src/app/(main)/layout.tsx` keep rendering the app `NavBar` and do not gain translation calls. Do not edit them.

Do not edit `packages/ui/package.json`, `packages/ui/I18N-KEYS.md`, or `packages/ui/PACKAGES-UI.md`. Area F documents the new key.

## Prop

The component reads three catalog keys under `ui.header` and one glyph that has no key today. That glyph is the last branch of `user.displayName ?? user.username ?? user.email ?? '—'` in `NavBar` (U+2014 EM DASH). Move it onto the labels object and add the key below.

Export from `NavBar.tsx`:

```ts
export type NavBarLabels = {
  logout: string;
  logIn: string;
  userMenuAria: string;
  emptyUserLabel: string;
};
```

Add required `labels: NavBarLabels` to `NavBarProps`. Wire it as:

- Dropdown `aria-label={labels.userMenuAria}` (the prop is `aria-label` on `Dropdown` in `packages/ui/src/components/navigation/Dropdown/Dropdown.tsx`).
- Logout row `label: labels.logout` inside the `items` array that already appends the button after `navItems`.
- Logged-out link text `{labels.logIn}` inside `styles.loginLink`.
- User trigger text `{user.displayName ?? user.username ?? user.email ?? labels.emptyUserLabel}`. Keep `??`, so an empty string still shows and only null or undefined moves to the next value.

Delete the `useTranslations` import and `const t = useTranslations('ui.header')`. Leave `navItems`, `title`, `homeHref`, `loginHref`, `onLogout`, `LinkComponent`, and `NavBarUser` as they are. `navItems[].label` stays caller-supplied (the wrappers pass `common.settings` and, on management-web, the layout's main items).

## Exports

`packages/ui/src/components/navigation/NavBar/index.ts` already exports `NavBarProps`, `NavBarUser`, and `NavBarLinkComponentProps`. Add `NavBarLabels` to that type export.

In `packages/ui/src/index.ts`, the NavBar type export lists `NavBarLinkComponentProps`, `NavBarProps`, and `NavBarUser`. Add `NavBarLabels` to that list, in alphabetical order: `NavBarLabels`, `NavBarLinkComponentProps`, `NavBarProps`, `NavBarUser`.

## New key

Under `ui.header`, after `userMenuAria`, add `emptyUserLabel` in both apps. Same key order in `en-US.json` and `es.json`. Value in every originals file is the same U+2014 EM DASH copied from `NavBar.tsx`. It is not an English word, so the Spanish file uses that glyph too. Do not leave the Spanish value empty. Do not change `logout`, `logIn`, or `userMenuAria`.

Resulting object in each originals file:

```json
"header": {
  "logout": "…existing…",
  "logIn": "…existing…",
  "userMenuAria": "…existing…",
  "emptyUserLabel": "—"
}
```

Then, from the repo root, run `npm run i18n:sync` and `npm run i18n:compile`. Compile adds `emptyUserLabel` to both `i18n/overrides/es.json` files as an empty string so the originals value is what renders. Do not hand-edit `i18n/compiled/`. Do not put the em dash in the override files.

## Stories

`NavBar.stories.tsx` has no `NextIntlClientProvider`. Do not add one. Define one const and pass it on `WithUser`, `WithUserNoDisplayName`, `LoggedOut`, and `LoggedOutNoLoginLink`:

```ts
const headerLabels = {
  logout: 'Logout',
  logIn: 'Log in',
  userMenuAria: 'User menu',
  emptyUserLabel: '—',
};
```

`logIn` stays the two-word catalog string `Log in`. Use the same em dash character as the component.

## App wrappers

One wrapper per app already builds the bar, so do not add a hook.

`apps/web/src/components/NavBar.tsx`, function `NavBar`: it already calls `useTranslations('common')` for the settings item. Add `const tHeader = useTranslations('ui.header')` and pass this to `UINavBar` along with the existing props:

```tsx
labels={{
  logout: tHeader('logout'),
  logIn: tHeader('logIn'),
  userMenuAria: tHeader('userMenuAria'),
  emptyUserLabel: tHeader('emptyUserLabel'),
}}
```

`apps/management-web/src/components/NavBar.tsx`, function `NavBar`: the same `tHeader` hook and the same `labels` object. Keep `mainNavItems` and the settings item from `useTranslations('common')`.

## Leave in place

Do not edit settings pages, `Tabs`, or `ThemeSelector`. Do not change brand title, home href, login href, or logout navigation.
