-- Password-change counter stored beside the password hash. Access tokens carry the same value as ver.
ALTER TABLE management_user_credentials ADD COLUMN auth_generation INTEGER NOT NULL DEFAULT 0;
