#!/usr/bin/env bash
# Emit SQL to transfer any remaining public-schema sequences to the test read_write role.
# PostgreSQL REASSIGN OWNED can leave SERIAL/IDENTITY sequences owned by the migrator;
# TRUNCATE ... RESTART IDENTITY (used by test globalSetup) requires owning those sequences.
# Idempotent: sequences already owned by the read_write role are skipped.
set -euo pipefail

rw_user="${1:?read_write role name required}"
escaped_rw_user="${rw_user//\'/\'\'}"

cat <<SQL
DO \$do\$
DECLARE
  seq record;
BEGIN
  FOR seq IN
    SELECT n.nspname, c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_roles r ON r.oid = c.relowner
    WHERE n.nspname = 'public'
      AND c.relkind = 'S'
      AND r.rolname <> '${escaped_rw_user}'
  LOOP
    EXECUTE format(
      'ALTER SEQUENCE %I.%I OWNER TO %I',
      seq.nspname,
      seq.relname,
      '${escaped_rw_user}'
    );
  END LOOP;
END
\$do\$;
SQL
