/**
 * Management API integration tests do not provision or intentionally exercise Valkey.
 * Ambient KEYVALDB_* values (for example from org-sandbox slot injection or dev env) and
 * MANAGEMENT_API_AUTH_RATE_LIMIT_USE_KEYVALDB would make /health/ready probe Valkey instead
 * of skipping it, and could wire the rate-limit middleware to a Redis store. Clear them
 * before app config loads; tests that need Valkey can set env vars after setup runs.
 */
export function clearAmbientManagementApiValkeyEnv(
  env: Record<string, string | undefined> = process.env
): void {
  for (const key of Object.keys(env)) {
    if (key.startsWith('KEYVALDB_') || key === 'MANAGEMENT_API_AUTH_RATE_LIMIT_USE_KEYVALDB') {
      delete env[key];
    }
  }
}
