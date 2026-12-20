# 23 — Operator Guide: Step-by-Step Hosted Weblate UI Setup (MetaBoost)

This is a click-by-click operator guide for setting up Hosted Weblate for **MetaBoost** (`podverse/metaboost`). MetaBoost has never had a Weblate project before, so there is no legacy Weblate retirement step.

## How Many Repos and Components?

- **GitHub repositories:** **1 repository only** — `https://github.com/podverse/metaboost` (branch `develop`).
- **Weblate projects:** **1 new project** (`MetaBoost`, slug `metaboost`).
- **Weblate components:** **3 components inside that 1 project**, mapping directly to MetaBoost's 3 i18n locations:

| Order | Weblate Component | Location | Base File (read-only) | File Mask (Weblate edits) |
| --- | --- | --- | --- | --- |
| 1 | `web` | Public Web App | `apps/web/i18n/originals/en-US.json` | `apps/web/i18n/overrides/*.json` |
| 2 | `management-web` | Management Web App | `apps/management-web/i18n/originals/en-US.json` | `apps/management-web/i18n/overrides/*.json` |
| 3 | `helpers-i18n` | Backend API / Emails | `packages/helpers-i18n/i18n/originals/en-US.json` | `packages/helpers-i18n/i18n/overrides/*.json` |

**Why only 1 repo clone:** Component 1 (`web`) connects directly to `https://github.com/podverse/metaboost` via GitHub Pull Request integration. Components 2 and 3 set **Source code repository** to `weblate://metaboost/web` so Weblate clones the monorepo once and opens unified pull requests against `develop`.

**Cross-app reuse (`web` and `management-web`):** Because MetaBoost intentionally keeps `apps/web/i18n` and `apps/management-web/i18n` separate (no `packages/i18n-catalog`) and shares matching `ui.*` / `auth.*` / `common.*` keys between them, keep **Allow translation propagation = On** on `web` and `management-web` (and **Off** on `helpers-i18n`) so translating a shared key in `web` automatically fills the matching key in `management-web` without translators repeating themselves.

---

## Step 1 — Create the Project in Hosted Weblate UI

1. In Hosted Weblate, click **+** -> **Add new translation project**.
2. Fill in:
   - **Project name:** `MetaBoost`
   - **URL slug:** `metaboost`
   - **Project website:** `https://metaboost.cc` (or MetaBoost homepage)
   - **Translation instructions:** explain that yellow **Needs editing** strings are AI drafts currently shown in the app (confirming or editing promotes them to green human-verified overrides that AI will never overwrite), and to preserve `{placeholders}` and XML tags.
3. Click **Save**.

---

## Step 2 — Configure Project-Level Workflow & Quality Filter

Open `https://hosted.weblate.org/projects/metaboost/` -> **Manage** -> **Settings**:

1. **Workflow** tab:
   - **Enable reviews:** **Off**
   - **Translation quality filter (`commit_policy`):** **`Skip translations marked as needing editing`** *(CRITICAL — keeps unreviewed AI drafts out of `overrides/*.json` and git PRs)*
   - **Adding new translation:** **Contact maintainers** *(adding a locale also requires updating `ALL_AVAILABLE_LOCALES` in git)*
   - **Language code style:** **BCP style using hyphen as a separator** (`pt-BR`, `el-GR`)
   - **Enable hooks:** **On**
2. **Basic / Licensing** tab: set **Translation license** to match `podverse/metaboost`'s repository license.
3. Click **Save**.

---

## Step 3 — Connect Component 1 (`web`) to GitHub

1. Click **+** -> **Add new translation component** -> **From version control** (or **GitHub** integration):
   - **Component name:** `Web` · **URL slug:** `web`
   - **Version control system:** **GitHub Pull Request** *(targets `develop`; NEVER pushes `develop` directly)*
   - **Source code repository:** `https://github.com/podverse/metaboost.git`
   - **Repository branch:** `develop`
2. Configure file settings manually:
   - **File format:** `JSON nested structure file` (`json-nested`)
   - **Monolingual base language file:** `apps/web/i18n/originals/en-US.json`
   - **File mask:** `apps/web/i18n/overrides/*.json`
   - **Source language:** `English`
   - **Edit base file:** **Off** · **Manage strings:** **Off** · **Template for new translations:** **Empty**
3. Save, then open **Web** -> **Manage** -> **Settings**:
   - **Merge style:** `Rebase` · **Push on commit:** **On** · **Push on update:** **Off**
   - **Repository browser:** `https://github.com/podverse/metaboost/blob/{{branch}}/{{filename}}#L{{line}}`
   - **Allow translation propagation:** **On** *(shares matching `ui.*`/`auth.*`/`common.*` keys with `management-web`)*
   - **Enable suggestions:** **On**
   - **Translation flags:** `icu-message-format, icu-flags:xml`
4. Open **Manage** -> **Add-ons** -> install **Remove blank strings**.

---

## Step 4 — Add Components 2 and 3 Sharing the Same Repo Clone

1. **Component 2 — Management Web (`management-web`):**
   - **Source code repository:** `weblate://metaboost/web`
   - **File format:** `JSON nested structure file` (`json-nested`)
   - **Monolingual base language file:** `apps/management-web/i18n/originals/en-US.json`
   - **File mask:** `apps/management-web/i18n/overrides/*.json`
   - **Edit base file = Off**, **Manage strings = Off**, **Template = Empty**, **Allow translation propagation = On**, **Translation flags = `icu-message-format, icu-flags:xml`**, add-on **Remove blank strings**.
2. **Component 3 — Backend & Emails (`helpers-i18n`):**
   - **Source code repository:** `weblate://metaboost/web`
   - **File format:** `JSON nested structure file` (`json-nested`)
   - **Monolingual base language file:** `packages/helpers-i18n/i18n/originals/en-US.json`
   - **File mask:** `packages/helpers-i18n/i18n/overrides/*.json`
   - **Edit base file = Off**, **Manage strings = Off**, **Template = Empty**, **Allow translation propagation = Off**, **Translation flags = `icu-message-format`**, add-on **Remove blank strings**.

---

## Step 5 — Seed AI Drafts and Smoke-Test One Weblate PR

1. Confirm GitHub webhook (`https://hosted.weblate.org/hooks/github/`) is active on `podverse/metaboost` for `push` events.
2. Add `WEBLATE_API_TOKEN` to GitHub Actions secrets on `podverse/metaboost` (never paste the token in chat or shell history) and trigger `.github/workflows/weblate-seed.yml` (or run `npm run i18n:weblate:seed -- --dry-run` then `npm run i18n:weblate:seed` from shell env).
3. Verify AI strings appear as yellow **Needs editing** in all 3 components and Weblate does **not** open a PR for them.
4. Confirm or edit one string in Weblate, trigger commit/push, and verify Weblate opens a PR into `develop` touching only `overrides/<locale>.json` that passes `.github/workflows/i18n.yml` (`npm run i18n:validate`).
