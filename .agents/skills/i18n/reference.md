# i18n in Metaboost

Use this skill whenever you add or change user-facing strings, add a locale, or generate translations. It ensures key parity, correct file layout, and the right commands.

## Layered catalog

Author UI translations in `packages/i18n-catalog`:

| Layer         | Use for                                                                      |
| ------------- | ---------------------------------------------------------------------------- |
| `shared/`     | Keys used by both web and management-web with the same value in every locale |
| `consumer/`   | Web-only keys                                                                |
| `management/` | Management-web-only keys                                                     |
| `mobile/`     | Future mobile overlay; may start empty                                       |

Each layer has:

- **`originals/`** — Source of truth. `en-US.json` is maintained by hand. Other locale files (for example `es.json`) must have the **exact same key structure and key order** as `en-US.json`, with values in that locale’s language.
- **`overrides/`** — Sparse human-verified corrections for non–en-US locales. A missing key falls back to originals. Non-empty override values win at compile time. `{}` is valid. Agents do not edit override files. Committed.

Compile writes merged output to `apps/web/i18n/compiled/` (`shared` → `consumer`) and `apps/management-web/i18n/compiled/` (`shared` → `management`). Runtime loads **compiled**. Do not keep `originals/` or `overrides/` under `apps/*/i18n/`.

The same key path must not appear in more than one layer that merges into the same app. `consumer` and `management` never merge together.

`packages/helpers-i18n` keeps its own originals/overrides/compiled tree for backend email and password strings. Do not put those keys into the UI layers.

Catalog JSON uses 2-space indentation and a trailing newline.

## Commands (run from repo root)

- **`npm run i18n:sync`** — Sync originals from en-US for shared, consumer, management, mobile, and helpers-i18n: add any keys present in en-US but missing in other locales’ originals as **English stubs**, preserving key order. Replace those stubs with the target language in the same change that adds the English key. The **compile** step does not sync from en-US. Run this script locally.
- **`npm run i18n:compile`** — Merge catalog layers into app `compiled/` output and compile **helpers-i18n**. Compile does not rewrite `overrides/`. Run after changing originals or overrides.
- **`npm run i18n:validate`** — Check that every `originals/<locale>.json` has the same keys **and key order** as `en-US`; every originals file has no empty values; `overrides/<locale>.json` exists for each non–en-US locale (`{}` is valid); extra override keys, empty override strings, and non-string leaves are rejected; `{placeholder}` and ICU parity hold against `en-US`; duplicate key paths across layers that merge into the same app are rejected. Validates the four catalog layers and helpers-i18n. Run in CI and locally before committing i18n changes.
- **`npm run i18n:status`** — Report per locale, across catalog layers and helpers-i18n: total keys, human-verified count (leaf keys in `overrides/`), needs-review count (keys served from `originals/` only), and verified percentage. `en-US` is the 100% baseline. Supports `--by-component` and `--json`.
- **`npm run i18n:weblate:configure`** — Create or update Hosted Weblate project `metaboost` in the MetaBoost Libre workspace and add components `shared`, `consumer`, `management`, and `helpers-i18n`. Pull the Weblate clone of `develop` first. When `web` is still the GitHub parent, remove an incomplete `shared` linked to `web`, then rename `web` to `shared`. After those exist, relink `helpers-i18n` to `shared` and delete obsolete MetaBoost component `management-web`. Leave `helpers-i18n`, the glossary, and project `podverse` in place. A re-run skips settings that are already current and deletes only leftover old components after the current ones exist. `--dry-run` works without a token. A live run is operator-only.
- **`npm run i18n:weblate:seed`** — Upload each component's `originals/<locale>.json` as fuzzy drafts with `conflicts=ignore`. A re-run skips a translation that is already fully translated or marked for editing. Supports `--dry-run`, `--component`, and `--locale`. A live run is operator-only.

MetaBoost uses a separate Libre workspace and project `metaboost`. Do not add MetaBoost to the Podverse workspace or to project `podverse`. `WEBLATE_WORKSPACE` is the MetaBoost workspace UUID and is not a secret. Live commands prompt for `WEBLATE_API_TOKEN` with hidden input when it is unset. Do not paste the token into chat or onto a command.

## Adding or changing keys

1. Edit **`packages/i18n-catalog/<layer>/originals/en-US.json`**. Use nested keys and namespaces (for example `auth.login.title`, `common.loading`, `ui.auth.login.email`). Do **not** leave empty values in en-US. Shared keys go in `shared`. Web-only keys go in `consumer`. Management-web-only keys go in `management`. Future mobile-only keys go in `mobile`.
2. **Other locales:** Add the same key path to each locale’s originals in that layer, in the same key order, with a translation in that language. `npm run i18n:sync` copies missing keys as English stubs; replace those stubs before validate. Do **not** edit `overrides/`.
3. Run **`npm run i18n:compile`** and **`npm run i18n:validate`**.
4. In app code, `useTranslations('auth')` then `t('login.title')`. When `@metaboost/ui` shows the
   string, the app calls `useTranslations` or `getTranslations` and passes the string as a prop.
   The package does not call `useTranslations`.

## Key conventions

- **Namespaces:** `auth`, `common`, `dashboard`, `settings`, `errors`, **`ui`** (see below).
- **UI package:** `@metaboost/ui` does not import `next-intl`. Apps pass every user-visible string
  as props. One string is a `Label` prop. Several strings are one `labels` object. Keys live in
  the catalog layers (`ui.*`, `buckets.*`, `common.*`, `errors.*`). The prop-to-key map
  is `packages/ui/I18N-KEYS.md`. A new shared string is a key in the correct layer, plus a
  line in that file.

## Generating translations (other locales)

There is **no built-in auto-translate**. Translations for non–en-US locales can be generated with an **LLM of your choosing** (for example Cursor chat): provide `en-US.json` (or the relevant namespace) and ask for a translation that preserves the exact JSON key structure and only changes string values. Then:

1. Write the result to the correct layer `originals/<locale>.json`. Do not edit `overrides/`.
2. Run **`npm run i18n:compile`** and **`npm run i18n:validate`** to ensure key parity and compile.

## Non–en-US originals must be in the target language

**Do not leave English text in non–en-US originals** after that locale is translated (for example `es.json`). Spanish originals must be in Spanish; other locales in their language. Sync may copy English stubs for missing keys; replace those stubs in the same change.

## Validation rules (what i18n:validate enforces)

- `en-US.json` exists in originals and has no empty or undefined values.
- Every other `originals/<locale>.json` has no empty values, the same keys as `en-US`, and the **same key order** (depth-first).
- `overrides/<locale>.json` exists for every non–en-US locale. `{}` is valid. `overrides/en-US.json` is rejected.
- Overrides may be sparse. Missing keys and sparse key order are allowed. Extra keys, empty string values, and non-string leaves are rejected.
- `{placeholder}` tokens and ICU syntax match `en-US` in originals and in non-empty override leaves. Plural categories may use that locale’s CLDR forms and must keep `other`.
- XML, HTML, and rich-text tags match `en-US`. A translation must not add `javascript:`, a script tag, an event handler, or a URL that English does not have.
- The same key path is rejected when it appears in more than one layer that merges into the same app.

## Locale list and environment variables

Locale list and default are defined once in **`packages/helpers/src/locale/constants.ts`** (`ALL_AVAILABLE_LOCALES`, `DEFAULT_LOCALE`, `Locale`). Web and management-web import from `@metaboost/helpers`; backend (helpers-i18n) re-exports from helpers. Runtime behavior is filtered by env vars `DEFAULT_LOCALE` and `SUPPORTED_LOCALES`.

### Supported locales

`en-US`, `es`, `fr`, `el-GR`, `da`, `de`, `ia`, `it`, `ja`, `lt`, `nb`, `nl`, `oc`, `pt`, `pt-BR`, `ru`, `sv`, `ta`, `tr`.

New-locale catalogs start as English stubs until that locale is translated. Requested tags are matched with `matchSupportedLocale` in `@metaboost/helpers`: case-insensitive, `_` becomes `-`, exact `pt-BR` wins over base `pt`, `el` and `el-GR` resolve to `el-GR`, and `nb-NO` / `nb_NO` resolve to `nb`.

### Sync points (all locations to update when adding a locale or changing default/supported)

| Purpose                                   | File                                                                                                                                                              |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Locale constants (single source of truth) | `packages/helpers/src/locale/constants.ts` — `ALL_AVAILABLE_LOCALES`, `DEFAULT_LOCALE`. Web, management-web, and helpers-i18n use these via `@metaboost/helpers`. |
| Web: env var documentation                | `apps/web/sidecar/.env.example` — `DEFAULT_LOCALE`, `SUPPORTED_LOCALES`                                                                                           |
| Management-web: env var documentation     | `apps/management-web/sidecar/.env.example` — `DEFAULT_LOCALE`, `SUPPORTED_LOCALES`                                                                                |

- **`DEFAULT_LOCALE`** (env) — Overrides the default locale (for example `en-US`). Must be one of the values in that app’s `ALL_AVAILABLE_LOCALES`.
- **`SUPPORTED_LOCALES`** (env) — Unset or `all-available`: use the full hardcoded list. Comma-delimited (for example `en-US,es`): only those locales are active; values must be in `ALL_AVAILABLE_LOCALES`.

**When you add a new locale** (for example `fr`): add the locale to **`packages/helpers/src/locale/constants.ts`** (`ALL_AVAILABLE_LOCALES`). Then add `originals/fr.json` and sparse `overrides/fr.json` (`{}` is valid) for each catalog layer and for `packages/helpers-i18n`, and run compile and validate. Web and management-web read the list from `@metaboost/helpers`; no need to edit their request.ts. Ensure the sidecar `.env.example` files (`apps/web/sidecar/.env.example`, `apps/management-web/sidecar/.env.example`)
document `DEFAULT_LOCALE` and `SUPPORTED_LOCALES` if you rely on them; app `.env.example` files
contain only `RUNTIME_CONFIG_URL`.

## Where things live

| Item                                  | Location                                                                                                                                                                                                |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalog originals                     | `packages/i18n-catalog/<layer>/originals/` (for example `en-US.json`, `es.json`)                                                                                                                        |
| Catalog overrides                     | `packages/i18n-catalog/<layer>/overrides/` (for example `es.json`)                                                                                                                                      |
| App compiled                          | `apps/<app>/i18n/compiled/` (generated; do not edit)                                                                                                                                                    |
| App locale list / request config      | Apps import `ALL_AVAILABLE_LOCALES` from `@metaboost/helpers`; `request.ts` (or app i18n config) uses that for locale list.                                                                             |
| Backend i18n (API / management-api)   | `packages/helpers-i18n/` — same originals/overrides/compiled; `resolveLocale()`, `getPasswordValidationMessages()`, email content helpers. User-facing messages only (password validation, email body). |
| Locale constants (all apps + backend) | `packages/helpers/src/locale/constants.ts`; import from `@metaboost/helpers` everywhere.                                                                                                                |
| UI keys reference                     | `packages/ui/I18N-KEYS.md`                                                                                                                                                                              |
| Full doc                              | `docs/localization/I18N.md`                                                                                                                                                                             |

## i18n workflow

`.github/workflows/i18n.yml` runs on pull requests that touch catalog originals or overrides,
helpers-i18n catalogs, `scripts/i18n/`, or the root `package.json`. It runs `npm run i18n:validate`.
Hosted Weblate pull requests also run `.github/workflows/weblate-review.yml`. Review those
pull requests with the **weblate-pr-review** rule. Sync and compile stay local:
`npm run i18n:sync`, then `npm run i18n:compile`. Compiled catalogs stay gitignored.

`.github/workflows/weblate-seed.yml` seeds Hosted Weblate on `workflow_dispatch` and on pushes to
`develop` that touch catalog or helpers-i18n originals. It skips cleanly when `WEBLATE_API_TOKEN` is
unset. Live configure and seed stay operator-only.

## Quick checklist when you add or change strings

- [ ] Add or edit key in the correct `packages/i18n-catalog/<layer>/originals/en-US.json` (no empty values).
- [ ] If the string is shown by `@metaboost/ui`, add the key to the layer for each app that renders
      the string, and record the prop in `packages/ui/I18N-KEYS.md`.
- [ ] Add the same key to every other locale’s originals in that layer, in the target language. Do
      not edit `overrides/`.
- [ ] Run `npm run i18n:compile` and `npm run i18n:validate`.
- [ ] Apps call `useTranslations`. Shared components receive the result as props. Do not import
      `next-intl` from `packages/ui`.

When **adding a new locale** (for example `fr`): add the locale to **`packages/helpers/src/locale/constants.ts`** (`ALL_AVAILABLE_LOCALES`). Web and management-web import from `@metaboost/helpers`; helpers-i18n re-exports from helpers. Then add originals and sparse overrides for the new locale in each catalog layer and in helpers-i18n (see **Sync points** above).
