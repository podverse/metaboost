---
name: commands-from-metaboost-root
description: Read when writing a terminal or npm command for the MetaBoost repo. Root-only scripts and workspace scripts live here.
---

# Command catalog

Commands run from the repo root. The always-on rule is the bans. This file is the catalog.

Root-only scripts, never with `-w`: `test:unit`, `lint`, `test:e2e:api`, `test:e2e:web`, `test`,
`test:reports`.

Workspace scripts use `npm run <script> -w @metaboost/<workspace> -- [args]`.

E2E uses `make` targets from the repo root. `SPEC`, `WEB_SPEC`, and `MGMT_SPEC` may be one path
or a comma-separated list. Do not suggest `npx playwright test` or `npm run test:e2e` for a
normal E2E run. Run supported narrow API integration and web E2E make targets yourself inside
`org-sandbox` using the image-installed Playwright Chromium (no host Playwright browser and no
Docker socket); do not defer them to the operator by default.

Operator commands go in a fenced `bash` block. The fence stays `bash`. The contents must parse
in fish. Include only genuinely operator-only or unsupported checks in the final block and report
the exact missing capability when the sandbox or test stack lacks support.

```bash
make e2e_test_management_web_report_spec SPEC=e2e/dashboard-super-admin-full-crud.spec.ts
```

## Nix

Tools come from the Nix flake; no global Node. From repo root:
`eval "$(direnv export zsh)" && node --version`. If missing, prefix with
`./scripts/nix/with-env`; allow Nix cache writes. Operator commands stay plain.
