/**
 * Base URL for Metaboost management API during Playwright E2E.
 * Matches apps/management-web/playwright.e2e-server-env.ts (API on port 4110, path /v1).
 * Browser code uses NEXT_PUBLIC_MANAGEMENT_API_PUBLIC_BASE_URL + version path; Playwright
 * request calls to a same-origin /api/management path would rely on a build-time rewrite.
 */
const DEFAULT_E2E_MANAGEMENT_API_PORT = '4110';

export function getE2EManagementApiV1BaseUrl(): string {
  const fromEnv = process.env.PLAYWRIGHT_MANAGEMENT_API_V1_BASE_URL?.trim();
  if (fromEnv !== undefined && fromEnv !== '') {
    return fromEnv.replace(/\/$/, '');
  }
  const port = process.env.E2E_MANAGEMENT_API_PORT ?? DEFAULT_E2E_MANAGEMENT_API_PORT;
  return `http://localhost:${port}/v1`;
}
