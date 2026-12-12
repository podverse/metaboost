
# UI copy casing

English labels, headers, titles, buttons, and similar chrome use **title case**. Running prose
stays **sentence case**. Spanish follows Spanish capitalization. Do not copy English title case
into `es.json`.

## Title case

Capitalize the first word, the last word, and the other words. In the middle of the phrase,
lowercase articles, coordinating conjunctions, and prepositions:

`a`, `an`, `the`, `and`, `but`, `or`, `nor`, `as`, `at`, `by`, `for`, `from`, `in`, `into`,
`of`, `off`, `on`, `onto`, `over`, `to`, `with`, `via`, `per`

```text
GOOD  Log In · Sign Up · Forgot Password · Reset Password · Bucket Summary · Agree to Terms of Service
BAD   Log in · Sign up · Forgot password · Agree to terms of service · On The Settings Page
```

This applies to buttons, screen and section titles, navigation and tab labels, menu rows, table
headers, form labels, modal titles, chips, short status labels, empty-state headings, page
titles, and accessibility names that name a control.

Search and filter placeholders that name the field follow the same rule (`Search by Name...`).

## Sentence case

Full sentences, help text, descriptions, confirmation questions, error paragraphs, and
instructional placeholders stay sentence case. Capitalize the first character and proper nouns
only.

```text
GOOD  Log in to use this feature. · Type your email · At least 8 characters
BAD   Log In to Use This Feature. · Type Your Email
```

API email subjects and bodies in `packages/helpers-i18n/i18n/originals/` follow the same split.
A subject that is a sentence stays sentence case (`Verify your email`). A short label inside
the email uses title case.

## What stays capitalized

Proper nouns keep their own capitalization wherever they appear:

- **Brands and products:** MetaBoost, Next.js, Apple, Google.
- **Acronyms and initialisms:** URL, ID, API, HTML, RSS.
- **Membership tier names:** Premium, Trial (`Buy Premium`, `Your Trial status has …`).
- **Keyboard key names:** Space, Arrow Left, Enter, Escape.
- **A control named inside a sentence** uses the same title case as the control:
  `press the "Sign Up" button`.

## Where this applies

- `apps/web/i18n/originals/en-US.json` and `apps/management-web/i18n/originals/en-US.json` — the
  authoring source for each app. Get chrome right here.
- `packages/helpers-i18n/i18n/originals/en-US.json` — password-validation text and API email
  subject and body.
- `i18n/originals/es.json` in those same trees — Spanish capitalization. Do not mirror English
  title case. See **i18n-locale-language**.
- Hardcoded copy that has not moved into originals yet. See **i18n-user-facing-strings**.
- E2E text assertions (`getByRole({ name })`, `getByText`) must match the shipped copy exactly.
  Playwright's default name matching is case-insensitive, so a stale assertion can pass while
  lying about the product — update it anyway.

Route identifiers in code are not copy. Leave them; the visible label comes from i18n.

## This is the standard

Write new English chrome in title case. Do not stop to ask, and do not file a button, title, or
label as sentence case. A one-off sentence-case label is something the operator has to ask for.
Apply this when you add or edit a string. Do not rewrite untouched copy to satisfy it.
