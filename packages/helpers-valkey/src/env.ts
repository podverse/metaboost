/**
 * Reads Metaboost Valkey connection settings from the standard `KEYVALDB_*` env vars.
 * Empty `KEYVALDB_PASSWORD` is treated as no password (matches ioredis expectations).
 * Optional `KEYVALDB_DB` selects the logical Valkey DB index (default `0`).
 */
export function parseValkeyConnectionFromEnv(env: NodeJS.ProcessEnv = process.env): {
  host: string;
  port: number;
  password: string | undefined;
  db: number;
} {
  const host = env.KEYVALDB_HOST ?? 'localhost';
  const port = Number.parseInt(env.KEYVALDB_PORT ?? '6379', 10);
  const raw = env.KEYVALDB_PASSWORD ?? '';
  const password = raw === '' ? undefined : raw;
  const rawDb = env.KEYVALDB_DB?.trim() ?? '';
  const parsedDb = rawDb === '' ? 0 : Number.parseInt(rawDb, 10);
  const db = Number.isInteger(parsedDb) && parsedDb >= 0 ? parsedDb : 0;
  return { host, port, password, db };
}
