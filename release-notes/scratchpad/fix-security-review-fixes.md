## Login return paths reject backslash redirects

- Surfaces: web, management-web
- Change: `isSafeRelativeAppPath` accepts a path only when it stays on a fixed origin, has no userinfo, and the raw string has no backslash. A path such as `/\evil.com`, including one produced by decoding `%5C`, no longer redirects off the app. Login, signup, and management return URLs use this helper.
- Who notices: someone following a crafted return URL after login or an admin-role save
- Operator steps: none

## Creating a user with bucket admins requires bucket-admin permission

- Surfaces: management-api
- Change: `POST /users` with a non-empty `initialBucketAdminIds` returns 403 unless the actor is a super admin or has bucketAdmins create. The user is not created. When the permission is present, the new bucket-admin rows still get full CRUD.
- Who notices: management admins who can create users and cannot create bucket admins
- Operator steps: none

## A password change ends other sessions

- Surfaces: api, management-api, k8s
- Change: `user_credentials` and `management_user_credentials` store `auth_generation`. Access tokens carry `ver`. A token with no `ver` matches generation 0, so existing sessions keep working until a password change. Middleware rejects a token whose `ver` does not match the stored generation. Every password write increments the generation and revokes that account's refresh tokens, including an admin password set through the admin update. A self-service password change issues a new access token and refresh cookie so that browser stays signed in. Reset, set-password, and an admin changing someone else's password do not issue a session for the account whose password changed.
- Who notices: someone whose password was changed on another device is signed out. The browser that changed its own password stays signed in.
- Operator steps: the linear migration job applies `0006_auth_generation.sql` and `0002_auth_generation.sql`. No new env flag.

## Web Push endpoints must be public HTTPS

- Surfaces: api
- Change: creating or updating a Web Push subscription rejects a URL that is not HTTPS, includes userinfo, or resolves to a private, link-local, or loopback address, with 400 `Endpoint URL is not allowed`. Sending a notification skips a stored endpoint that fails the same check and does not delete it. The RSS loopback exception does not apply.
- Who notices: a signed-in member who registers a push endpoint
- Operator steps: none

## Refresh tokens issued before a password change are rejected

- Surfaces: api, management-api, k8s
- Change: `refresh_token` and `management_refresh_token` store `auth_generation`, the account's password-change counter when the token was issued. Refresh rejects a token whose counter does not match the account's current one. A refresh that ran at the same moment as a password change can no longer leave a working session behind. Existing refresh tokens default to 0 and keep working for accounts that have not changed their password since the migration.
- Who notices: nobody in normal use
- Operator steps: the same `0006_auth_generation.sql` and `0002_auth_generation.sql` migrations add these columns

## Web Push sends connect only to the address that was checked

- Surfaces: api
- Change: Web Push sends use an HTTPS agent whose DNS lookup fails when any resolved address is blocked. A push host that changes its DNS answer to a private address between the check and the send is not reached.
- Who notices: nobody; push services resolve to public addresses
- Operator steps: none

## Outbound address blocklist covers more reserved ranges

- Surfaces: api
- Change: RSS fetches and Web Push endpoints also reject 192.0.0.0/24, 198.18.0.0/15, 240.0.0.0/4, and `::`. An IPv4-mapped, IPv4-compatible, NAT64 (`64:ff9b::/96`), or 6to4 (`2002::/16`) address is rejected when the IPv4 address inside it is blocked. Those prefixes stay usable for public addresses, so feeds still load on IPv6-only networks that use DNS64. Bracketed IPv6 literal hosts in feed and push URLs are checked as addresses; a public one now loads, where it used to fail as unresolvable.
- Who notices: someone pointing a feed or push URL at a reserved or private address
- Operator steps: none
