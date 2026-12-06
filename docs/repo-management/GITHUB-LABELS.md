# GitHub labels

Names, colors, and descriptions are the org list in
[org-shared](https://github.com/podverse/org-shared/blob/main/docs/LABELS.md). Sync them from a
checkout of that repo:

```bash
gh auth login
../org-shared/labels/sync-labels.sh --repo podverse/metaboost
../org-shared/labels/sync-labels.sh --apply --repo podverse/metaboost
```

The script creates and updates this repo's labels. It prints labels that are not in the org list
and leaves them in place.

## Who applies labels

### Vulnerability scanner

`.github/workflows/vulnerability-scanner.yml` runs scheduled and manual `npm audit --omit=dev`
scans. When it opens an issue for a new advisory, it applies `security` and `dependencies`, and
one priority label from the severity: `critical` → `priority:critical`, `high` → `priority:high`,
`moderate` → `priority:medium`, `low` → `priority:low`. Any other severity gets no priority label.

Allowlist policy for release scripts:
[NPM-AUDIT-ALLOWLIST.md](/docs/development/NPM-AUDIT-ALLOWLIST.md).

### Renovate

The shared Renovate preset applies `dependencies` to every update, `major` on major updates, and
`security` on security fixes. See [Renovate](RENOVATE.md).

### PR labeler

`.github/workflows/pr-labeler.yml` runs on `pull_request_target` (`opened`, `synchronize`) and
applies:

- `apps` for `apps/`
- `packages` for `packages/`
- `docs` for `docs/`
- `infra` for `infra/`
- `ci` for `.github/`
- `scripts` for `scripts/`
- `tools` for `tools/`
- `i18n` when the path contains `/i18n/`

`llm` is applied by hand.

### Issue templates

Front matter on the template applies the label when the issue is opened:

- Bug Report → `bug`
- Feature Request → `enhancement`
- Technical Improvement → `technical-improvement`
- Infrastructure → `infra`
- Documentation → `docs`
- Question → `question`

### By hand

People apply the remaining labels, including `duplicate`, `invalid`, `wontfix`, `blocked`,
`more info needed`, `task`, `accessibility`, `documentation`, `translations`, `docker`,
`published: awaiting verification`, `triage-bot`, `env:alpha`, `env:beta`, and `env:prod`. Any
label can also be applied by hand.
