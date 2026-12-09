/**
 * Validates same-origin navigation targets passed through query strings.
 * Accepts a path that stays on a fixed origin, with no userinfo and no backslash.
 */

const SAFE_RETURN_BASE = 'https://return.invalid';

/**
 * Returns true when `path` is an app-internal path (`/foo`) that stays on the fixed return origin.
 */
export function isSafeRelativeAppPath(path: string): boolean {
  const trimmed = path.trim();
  if (trimmed === '' || !trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return false;
  }
  if (trimmed.includes('\\') || trimmed.includes('\0')) {
    return false;
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed, SAFE_RETURN_BASE);
  } catch {
    return false;
  }
  if (parsed.origin !== SAFE_RETURN_BASE) {
    return false;
  }
  if (parsed.username !== '' || parsed.password !== '') {
    return false;
  }
  return true;
}

/**
 * Returns `candidate.trim()` when `isSafeRelativeAppPath(candidate)` is true; otherwise `fallback`.
 */
export function safeReturnPathOrFallback(candidate: string, fallback: string): string {
  return isSafeRelativeAppPath(candidate) ? candidate.trim() : fallback;
}

/**
 * Resolves an optional URL query value for post-action navigation:
 * missing/blank → fallback; unsafe → fallback; otherwise trimmed safe path.
 */
export function resolveReturnUrlFromQuery(raw: string | undefined, fallback: string): string {
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  return safeReturnPathOrFallback(raw, fallback);
}

/**
 * Normalizes a path for comparison with route constants (strip query/hash, trim trailing slashes except root).
 */
export function normalizedPathnameForReturnComparison(url: string): string {
  const trimmed = url.trim();
  const pathOnly = trimmed.split('?')[0]?.split('#')[0] ?? trimmed;
  const withoutTrailingSlash = pathOnly.replace(/\/+$/, '');
  return withoutTrailingSlash === '' ? '/' : withoutTrailingSlash;
}

/**
 * Login/signup redirect guard: internal path only, excluding normalized auth routes (avoid redirect loops).
 */
export function isSafeLoginReturnUrl(
  url: string,
  excludedNormalizedPaths: readonly string[]
): boolean {
  if (!isSafeRelativeAppPath(url)) return false;
  const norm = normalizedPathnameForReturnComparison(url);
  return !excludedNormalizedPaths.some((ex) => normalizedPathnameForReturnComparison(ex) === norm);
}
