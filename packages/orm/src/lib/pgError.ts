/**
 * Postgres / node-pg errors expose `code` as a string (e.g. `23505` unique violation).
 * Prefer `isPgUniqueViolation` at call sites.
 */
export function getPgErrorCode(err: unknown): string | undefined {
  if (err === null || typeof err !== 'object' || !('code' in err)) {
    return undefined;
  }
  const code: unknown = Reflect.get(err, 'code');
  return typeof code === 'string' ? code : undefined;
}

export function isPgUniqueViolation(err: unknown): boolean {
  return getPgErrorCode(err) === '23505';
}
