**Cursor model:** Cursor Grok 4.7 · **Reasoning:** high

## Rows

R24, R5, R6, R7, R9, R10

## Runs after

none

## Files

- packages/ui/src/components/form/Form/FormLinks/FormLinks.tsx
- packages/ui/src/components/form/Form/FormLinks/FormLinks.stories.tsx
- packages/ui/src/components/form/AuthForms/LoginForm/LoginForm.tsx
- packages/ui/src/components/form/AuthForms/SignupForm/SignupForm.tsx
- packages/ui/src/components/form/AuthForms/ResetPasswordForm/ResetPasswordForm.tsx
- packages/ui/src/components/form/AuthForms/ForgotPasswordForm/ForgotPasswordForm.tsx
- apps/web/src/app/auth/set-password/page.tsx
- apps/web/src/app/auth/verify-email/page.tsx
- apps/web/src/app/auth/confirm-email-change/page.tsx

## Tests

none

Copy and behavior stay the same. Existing Playwright specs already open the screens that render `FormLinks` (`apps/web/e2e/set-password-unauthenticated.spec.ts` and its signup-enabled and admin-only-email twins, `apps/web/e2e/verify-email-unauthenticated.spec.ts`, `apps/web/e2e/confirm-email-change-unauthenticated.spec.ts`). Do not add a spec and do not change assertion text.

## Release scratchpad

none

## Issue

none

## Steps

`FormLinks` is one string, the bullet between links. Follow the one-string rule: a required prop ending in `Label`. There is no `FormLinksLabels` type. Podverse `Breadcrumbs` `navAriaLabel` is the shape. The catalog key stays `ui.formLinks.separator` (`" • "`, spaces on both sides of the bullet) in both apps. Do not edit `en-US.json` or `es.json`. Do not edit `packages/ui/I18N-KEYS.md` or `packages/ui/PACKAGES-UI.md`.

Shared with area A: `set-password/page.tsx`, `verify-email/page.tsx`, and `confirm-email-change/page.tsx` also render `RateLimitModal` and, on the last two, `LoadingSpinner`. Change only the `FormLinks` props and the `useTranslations` call this plan adds. Leave every other prop and import.

### FormLinks

In `FormLinks.tsx`:

- Delete the `use client` directive and the `next-intl` import. The file no longer calls a hook. Importing `Link` is not a reason to keep the directive.
- Replace optional `separator` with required `separatorLabel: string` on `FormLinksProps`. Delete the `separator` prop. No English default and no `t(...)` fallback.
- Render `separatorLabel` where the code currently renders `sep`. Delete `defaultSeparator` and the `separator !== undefined` branch.

```tsx
export type FormLinksProps = {
  LinkComponent?: FormLinkComponent;
  items: FormLinkItem[];
  separatorLabel: string;
  prefix?: React.ReactNode;
};

export function FormLinks({
  LinkComponent = Link,
  items,
  separatorLabel,
  prefix,
}: FormLinksProps) {
  if (items.length === 0) {
    return null;
  }
  return (
    <p className={styles.links}>
      {prefix}
      {items.map((item, i) => (
        <span key={item.href}>
          {i > 0 ? separatorLabel : null}
          <LinkComponent href={item.href}>{item.children}</LinkComponent>
        </span>
      ))}
    </p>
  );
}
```

`FormLinkItem` stays as it is. Link text is already passed in `children`.

### Stories

`FormLinks.stories.tsx` has no `NextIntlClientProvider`. Keep it that way. Rename the `separator` control to `separatorLabel`. Every story passes `separatorLabel`.

- `Default`, `WithPrefix`, and `Empty`: `separatorLabel: ' • '` (the `en-US` value, spaces included).
- `CustomSeparator`: `separatorLabel: ' | '` (this story already passed a custom separator; keep that literal).

### Callers that render FormLinks

Each caller passes `separatorLabel={tFormLinks('separator')}` with `const tFormLinks = useTranslations('ui.formLinks')`. Do not inline the bullet.

The four auth forms still call `useTranslations` for their own copy. This plan only adds the form-links call and the prop. Later plan 43 removes those calls and takes `separatorLabel` on the form props. Until then the forms read the key themselves:

- `LoginForm` — the `FormLinks` inside the `linkItems.length > 0` branch. `LoginForm` still uses `useTranslations('ui.auth.login')` and `identifierType`. Do not change those.
- `SignupForm` — the `FormLinks` that receives `prefix`.
- `ResetPasswordForm` — the `FormLinks` under the submit button.
- `ForgotPasswordForm` — both `FormLinks` (success branch and form branch).

Direct page callers, anchor `FormLinks`:

- `apps/web/src/app/auth/set-password/page.tsx` — the `FormLinks` whose item text is `tReset('backToLogin')`.
- `apps/web/src/app/auth/verify-email/page.tsx` — the `FormLinks` under `tVerify('title')`.
- `apps/web/src/app/auth/confirm-email-change/page.tsx` — the `FormLinks` under `tConfirm('title')`.

Pages that render `LoginForm` or the other auth forms (`login`, `signup`, `forgot-password`, `reset-password`, invite, management login) do not render `FormLinks` themselves. Do not edit them in this plan.
