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
