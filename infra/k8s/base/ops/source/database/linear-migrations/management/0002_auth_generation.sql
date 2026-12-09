-- Password-change counter stored beside the password hash. Access tokens carry the same value as ver.
ALTER TABLE management_user_credentials ADD COLUMN auth_generation INTEGER NOT NULL DEFAULT 0;

-- Counter value when the refresh token was issued. Refresh rejects a token from an older value.
ALTER TABLE management_refresh_token ADD COLUMN auth_generation INTEGER NOT NULL DEFAULT 0;
