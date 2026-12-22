# MetaBoost i18n Process Parity (#160)

Issue: [#160 — Connect MetaBoost catalogs to Hosted Weblate overrides with the Podverse NextGen locale set](https://github.com/podverse/metaboost/issues/160)

This set brings MetaBoost's catalog process in line with Podverse after `#903`. It does **not** create a Hosted Weblate project, run configure, or seed Weblate. That later work lives in [../160-weblate-setup/](../160-weblate-setup/).

The earlier `160-weblate-i18n` set mixed process work with live Weblate setup. This set replaces that mix. Run this set first. Leave `160-weblate-setup` in `active/` until the operator asks to connect Hosted Weblate.

See [OPERATOR-WALKTHROUGH.md](OPERATOR-WALKTHROUGH.md), [00-EXECUTION-ORDER.md](00-EXECUTION-ORDER.md), and [COPY-PASTA.md](COPY-PASTA.md).

## Current gap versus Podverse

| Area | Podverse after `#903` | MetaBoost today |
| --- | --- | --- |
| Locales | 19 codes in `REQUIRED_LOCALES` | `en-US` and `es` only |
| Overrides | Sparse; compile does not rewrite them | Compile writes a full tree of `""` placeholders |
| Status | `npm run i18n:status` | Missing |
| Originals workflow | Agents write every required locale; no empty-string sync | `i18n:sync` fills missing keys with `""` |
| Validate | Sparse overrides, extra-key reject, placeholder/ICU parity | Full override key parity and key order; empty non-English originals allowed |
| Catalog layout | `packages/i18n-catalog` layers | Keep `apps/web`, `apps/management-web`, and `packages/helpers-i18n` |
| Weblate | Hosted project, configure, seed | Deferred to `160-weblate-setup` |

Spanish override files currently contain only empty strings: web 566, management-web 610, helpers-i18n 13. After the sparse PR they become `{}\n`.

## Locked Decisions

1. Keep MetaBoost's three i18n locations. Do **not** add `packages/i18n-catalog`.
2. Agents write `originals/` only. Humans write `overrides/` only. Non-empty overrides win at compile time.
3. Sparse `overrides/` marks human-verified keys. `npm run i18n:status` reports the counts.
4. Canonical 19-locale set matches Podverse NextGen: `en-US`, `es`, `fr`, `el-GR`, `da`, `de`, `ia`, `it`, `ja`, `lt`, `nb`, `nl`, `oc`, `pt`, `pt-BR`, `ru`, `sv`, `ta`, `tr`.
5. PR 3 registers all 19 locales and writes English stubs. Each locale PR (`04`–`20`) edits only that locale's files. Spanish originals already exist and stay.
6. Catalog JSON uses 2-space indentation and a trailing newline so a later Weblate component can commit the same shape.
7. This set does **not** add `i18n:weblate:configure`, `i18n:weblate:seed`, or `.github/workflows/weblate-seed.yml`. Those belong to `160-weblate-setup`.
8. This whole set uses [#160](https://github.com/podverse/metaboost/issues/160). Do not open a second issue for a locale PR. Leave `#160` open after this set; Weblate setup is still later.
9. Update `docs/localization/I18N.md`, `.agents/skills/i18n/reference.md`, and `.cursor/rules/i18n-locale-language.mdc` so the supported-locale list and sparse-override process are documented once.

## Pull Request Map

| Order | Plan file | Branch | Scope |
| --- | --- | --- | --- |
| 1 | `01-consolidate-keys.md` | `chore/i18n-consolidate-keys` | Within-app duplicate keys |
| 2 | `02-sparse-overrides-status.md` | `feature/i18n-sparse-overrides-status` | Sparse overrides, status, validate, docs |
| 3 | `03-register-locales.md` | `feature/i18n-register-locales` | Register 19 locales with English stubs |
| 4–20 | `04-locale-da.md` … `20-locale-tr.md` | `feature/i18n-locale-<code>` | One language per PR, parallel |
| 21 | `21-close-plan-set.md` | none | Archive this process set only |

## Later set

[../160-weblate-setup/](../160-weblate-setup/) adds the Weblate scripts, then the operator requests a separate Libre workspace, creates the Hosted Weblate project `metaboost`, configures it, and seeds drafts. Do not start that set until this process set is on `develop`. Do not add MetaBoost to the Podverse Weblate workspace.
