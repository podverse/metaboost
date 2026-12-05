**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R35

## Runs after

10, 11, 12, 13, 14, 20, 21, 22, 30, 40, 41, 42, 43, 50, 51, 52

## Files

packages/ui/package.json
package-lock.json
packages/ui/src/lib/errorBoundaryStrings.ts
packages/ui/src/components/bucket/BucketSummary/BucketSummary.tsx
packages/ui/src/components/feedback/AppErrorBoundary/AppErrorBoundary.stories.tsx

## Tests

No unit test, no API integration test, no Playwright spec, and no Maestro flow. Screen copy does not change. Do not add or edit a spec. Do not edit locale JSON.

## Release scratchpad

none

## Issue

none

## Change

`@metaboost/ui` no longer imports `next-intl` after plans 10–52. Drop the package from this workspace so the dependency matches that.

`packages/ui/package.json` lists `next-intl` in `peerDependencies` and `devDependencies` only. It is not under `dependencies`. Remove both entries (`"^4.14.5"`). Leave `next` in `peerDependencies` and `devDependencies`. The package still imports `next/link` and `next/navigation` (`Link.tsx`, `ButtonLink.tsx`, `Tabs.tsx`, `NavigationContext.tsx`, `useRouter` in the table and hook files). Storybook aliases `next/navigation` in `packages/ui/.storybook/main.ts`. Do not remove `react` or `recharts`.

In the root `package-lock.json`, edit only the `packages/ui` workspace node (the object whose `"name"` is `"@metaboost/ui"`). Remove `next-intl` from that node's `devDependencies` and `peerDependencies`. Leave `next` in both. Do not edit the `apps/web`, `apps/management-web`, `apps/web/sidecar`, or `apps/management-web/sidecar` nodes. Those apps still depend on `next-intl`. Do not delete the `node_modules/next-intl` entry. Do not run `npm install`. Do not run `./scripts/development/update-lockfile-linux.sh`. A Mac install would rewrite the Linux lockfile for a change that only drops a workspace declaration other workspaces still need.

Do not edit component files that plans 10–52 already clear of `next-intl`. If `rg "from 'next-intl'" packages/ui` still matches a `.ts` or `.tsx` import, stop. That import belongs to one of those plans. This plan does not re-apply it.

## Comments

`rg next-intl packages/ui/src` still hits three comments. Rewrite each so it states what the code does now. Do not narrate a removal.

- `packages/ui/src/lib/errorBoundaryStrings.ts`, on `extractErrorsStringsFromMessagesDefault`: `Reads the errors string record from a messages module default export.`
- `packages/ui/src/components/bucket/BucketSummary/BucketSummary.tsx`, on `locale`: `Locale passed to Intl for currency formatting.`
- `packages/ui/src/components/feedback/AppErrorBoundary/AppErrorBoundary.stories.tsx`: delete the comment above `StringsFallbackOnly`. The `strings` prop is required on `AppErrorBoundary`. Leave the story export name and its args.

`packages/ui/src/components/bucket/BucketAdminsView/BucketAdminsView.tsx` mentions `useLocale()` and does not contain `next-intl`. Do not edit it.

## Check

`rg next-intl packages/ui/src packages/ui/package.json` prints nothing. `rg next-intl package-lock.json` still matches the app and sidecar workspace nodes and `node_modules/next-intl`. It does not match the `packages/ui` node.

Do not edit `packages/ui/I18N-KEYS.md`, `packages/ui/PACKAGES-UI.md`, `.cursor/skills/i18n/SKILL.md`, or `.cursor/rules/shared-ui-i18n.mdc`. Plan 61 does that. Do not edit `../podverse`.
