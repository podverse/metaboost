## Fix RSS redirect resolution and smoke-gate API tests

- Surfaces: api
- Change: `fetchRssFeedText` resolves redirect `Location` against the current request URL when `Response.url` is empty, and the auth locale smoke test now uses a genuinely unsupported locale (`zz`) so it exercises default-locale fallback.
- Who notices: No user-visible API change; smoke-gate API tests pass reliably and synthetic RSS redirect responses resolve correctly.
- Operator steps: none
