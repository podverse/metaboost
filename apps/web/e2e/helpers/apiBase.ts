/**
 * Base URLs for Metaboost HTTP API and web app during Playwright E2E.
 * Matches apps/web/playwright.e2e-server-env.ts (Slot 0 defaults: API 4010, web 4012).
 * Browser code uses NEXT_PUBLIC_API_PUBLIC_BASE_URL + version path; Playwright
 * request.post('/api/...') would hit Next.js and 404 — use getE2EApiV1BaseUrl() instead.
 */
const DEFAULT_E2E_API_PORT = '4010';
const DEFAULT_E2E_WEB_PORT = '4012';

export function getE2EApiV1BaseUrl(): string {
  const fromEnv = process.env.PLAYWRIGHT_API_V1_BASE_URL?.trim();
  if (fromEnv !== undefined && fromEnv !== '') {
    return fromEnv.replace(/\/$/, '');
  }
  const port = process.env.E2E_WEB_API_PORT ?? process.env.E2E_API_PORT ?? DEFAULT_E2E_API_PORT;
  return `http://localhost:${port}/v1`;
}

export function getE2EWebBaseUrl(): string {
  const fromEnv = (process.env.E2E_WEB_BASE_URL ?? process.env.PLAYWRIGHT_BASE_URL)?.trim();
  if (fromEnv !== undefined && fromEnv !== '') {
    return fromEnv.replace(/\/$/, '');
  }
  const port = process.env.E2E_WEB_PORT ?? DEFAULT_E2E_WEB_PORT;
  return `http://localhost:${port}`;
}
