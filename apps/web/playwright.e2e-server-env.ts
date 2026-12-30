import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { TEST_JWT_SECRET_API } from '@metaboost/helpers';

/**
 * Shared env prefixes for Playwright web E2E webServer commands.
 * Keeps API, sidecar, and Next.js processes self-contained (no reliance on ambient
 * AUTH_JWT_SECRET, API_CORS_ORIGINS, or sidecar/.env for API_SERVER_BASE_URL) while
 * respecting slot-derived ports and DB/Valkey env vars for parallel worktree isolation.
 * See docs/testing/E2E-PAGE-TESTING.md.
 */

export type WebE2EAccountSignupMode =
  | 'admin_only_username'
  | 'admin_only_email'
  | 'user_signup_email';
export type WebServerEnv = Record<string, string>;

export interface E2eWebPorts {
  apiPort: string;
  sidecarPort: string;
  webPort: string;
  registryPort: string;
  testDbPort: string;
  testDbName: string;
  testKeyvaldbPort: string;
  testKeyvaldbDb: string;
  mailerPort: string;
}

export function resolveE2eWebPorts(
  env: Readonly<Record<string, string | undefined>> = process.env
): E2eWebPorts {
  return {
    apiPort: env.E2E_WEB_API_PORT ?? env.E2E_API_PORT ?? '4010',
    sidecarPort: env.E2E_WEB_SIDECAR_PORT ?? '4011',
    webPort: env.E2E_WEB_PORT ?? '4012',
    registryPort: env.E2E_WEB_REGISTRY_PORT ?? '4020',
    testDbPort: env.TEST_DB_PORT ?? env.DB_PORT ?? '5532',
    testDbName: env.TEST_DB_NAME ?? env.DB_APP_NAME ?? 'metaboost_app_test',
    testKeyvaldbPort: env.TEST_KEYVALDB_PORT ?? env.KEYVALDB_PORT ?? '6479',
    testKeyvaldbDb: env.TEST_KEYVALDB_DB ?? env.KEYVALDB_DB ?? '1',
    mailerPort: env.MAILER_PORT ?? '1026',
  };
}

function readLocalEnvFile(
  relPath: string,
  repoRoot: string = resolveRepoRoot()
): Record<string, string> {
  const filePath = path.join(repoRoot, relPath);
  if (!existsSync(filePath)) return {};
  const out: Record<string, string> = {};
  for (const rawLine of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

export interface E2eBuildOutputRequirement {
  workspace: string;
  outputPath: string;
}

export function isE2eSkipBuildEnabled(
  env: Readonly<Record<string, string | undefined>> = process.env
): boolean {
  return env.E2E_SKIP_BUILD === '1';
}

/** Build prefix for a workspace command; empty when reusing existing build outputs. */
export function buildE2eWorkspaceBuildPrefix(workspace: string, skipBuild: boolean): string {
  return skipBuild ? '' : `npm run build -w ${workspace} && `;
}

/** Resolve the monorepo root from any directory inside it. */
export function resolveRepoRoot(startDir: string = process.cwd()): string {
  let current = path.resolve(startDir);
  for (;;) {
    if (
      existsSync(path.join(current, 'package.json')) &&
      existsSync(path.join(current, 'package-lock.json')) &&
      existsSync(path.join(current, 'apps'))
    ) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      return path.resolve(startDir);
    }
    current = parent;
  }
}

/** Fail fast when E2E_SKIP_BUILD reused a stack whose expected build outputs are missing. */
export function assertE2eBuildOutputsExist(
  requirements: readonly E2eBuildOutputRequirement[],
  repoRoot: string,
  exists: (absolutePath: string) => boolean = existsSync
): void {
  const missing = requirements.filter(
    (requirement) => !exists(path.resolve(repoRoot, requirement.outputPath))
  );
  if (missing.length === 0) {
    return;
  }
  const lines = missing.map(
    (requirement) =>
      `- ${requirement.outputPath} (workspace ${requirement.workspace}; run: npm run build -w ${requirement.workspace})`
  );
  throw new Error(
    [
      'E2E_SKIP_BUILD=1 is set, but required build outputs are missing:',
      ...lines,
      'Run the listed build commands (or npm run build:apps) first, or unset E2E_SKIP_BUILD to let Playwright build.',
    ].join('\n')
  );
}

/** Stable VAPID pair for Playwright (generated via web-push; browser push subscription must match API keys). */
const E2E_WEBPUSH_VAPID_PUBLIC_KEY =
  'BOURXzjqrm8R8STaQuxjOrubvdV-S1Gr7vvoh4cGxJsWD9_IScOe5E3GVifH4XwxOuKgDIBO990CyIaqS4VlbM4';
const E2E_WEBPUSH_VAPID_PRIVATE_KEY = 'Lu_hzIjfWtpEY0zXUI1fODMUd98VRyqmDOZEpSCZJyE';
const E2E_WEBPUSH_VAPID_SUBJECT = 'mailto:e2e-webpush@example.com';

function accountSignupModeUsesEmailFlows(mode: WebE2EAccountSignupMode): boolean {
  return mode === 'admin_only_email' || mode === 'user_signup_email';
}

/**
 * API env object for Playwright webServer `env` (more reliable than shell prefixes).
 */
export function buildE2eWebApiEnv(
  mode: WebE2EAccountSignupMode,
  sourceEnv: Readonly<Record<string, string | undefined>> = process.env
): WebServerEnv {
  const ports = resolveE2eWebPorts(sourceEnv);
  const localDbEnv = readLocalEnvFile('infra/config/local/db.env');
  const localValkeyEnv = readLocalEnvFile('infra/config/local/valkey.env');

  const env: WebServerEnv = {
    NODE_OPTIONS: '--disable-warning=DEP0060',
    NODE_ENV: 'test',
    API_SKIP_DOTENV: '1',
    /** Required by api startup validation; matches apps/api/src/test/setup.ts */
    API_RELEASE: 'test-release',
    ACCOUNT_SIGNUP_MODE: mode,
    API_PORT: ports.apiPort,
    API_USER_AGENT: 'metaboost-web-e2e Bot Local/API/1',
    AUTH_JWT_SECRET: TEST_JWT_SECRET_API,
    API_SESSION_COOKIE_NAME: 'api_session',
    API_REFRESH_COOKIE_NAME: 'api_refresh',
    API_JWT_ACCESS_EXPIRATION: '900',
    API_JWT_REFRESH_EXPIRATION: '604800',
    API_CORS_ORIGINS: `http://localhost:${ports.webPort}`,
    WEB_BRAND_NAME: 'E2E Web',
    DB_HOST: sourceEnv.DB_HOST ?? 'localhost',
    DB_PORT: ports.testDbPort,
    DB_APP_NAME: ports.testDbName,
    DB_APP_READ_USER:
      sourceEnv.DB_APP_READ_USER ?? localDbEnv.DB_APP_READ_USER ?? 'metaboost_app_read',
    DB_APP_READ_PASSWORD:
      sourceEnv.DB_APP_READ_PASSWORD ?? localDbEnv.DB_APP_READ_PASSWORD ?? 'test',
    DB_APP_READ_WRITE_USER:
      sourceEnv.DB_APP_READ_WRITE_USER ??
      localDbEnv.DB_APP_READ_WRITE_USER ??
      'metaboost_app_read_write',
    DB_APP_READ_WRITE_PASSWORD:
      sourceEnv.DB_APP_READ_WRITE_PASSWORD ?? localDbEnv.DB_APP_READ_WRITE_PASSWORD ?? 'test',
    KEYVALDB_HOST: sourceEnv.KEYVALDB_HOST ?? 'localhost',
    KEYVALDB_PORT: ports.testKeyvaldbPort,
    KEYVALDB_DB: ports.testKeyvaldbDb,
    KEYVALDB_PASSWORD: sourceEnv.KEYVALDB_PASSWORD ?? localValkeyEnv.KEYVALDB_PASSWORD ?? 'test',
    // Local static server (Playwright webServer) serves registry fixtures for AppAssertion keys.
    STANDARD_ENDPOINT_REGISTRY_URL: `http://127.0.0.1:${ports.registryPort}`,
    STANDARD_ENDPOINT_REGISTRY_EXTRA_HOSTS: '127.0.0.1',
    API_EXCHANGE_RATES_FETCH_ENABLED: 'true',
    API_RSS_FEED_FETCH_ENABLED: 'true',
    /** Local RSS feed URLs in Playwright (http://localhost:<web>/e2e/rss/...). */
    METABOOST_E2E_RSS_ALLOW_LOOPBACK: '1',
    API_MESSAGES_TERMS_OF_SERVICE_URL: `http://localhost:${ports.webPort}/terms`,
    API_PUBLIC_BASE_URL: `http://localhost:${ports.apiPort}`,
    API_EXCHANGE_RATES_FIAT_BASE_CURRENCY: 'USD',
    API_EXCHANGE_RATES_FIAT_PROVIDER_URL: 'https://api.frankfurter.app/latest?from=USD',
    API_EXCHANGE_RATES_BTC_PROVIDER_URL:
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd',
    API_EXCHANGE_RATES_CACHE_TTL_MS: '600000',
    WEBPUSH_VAPID_PUBLIC_KEY: E2E_WEBPUSH_VAPID_PUBLIC_KEY,
    WEBPUSH_VAPID_PRIVATE_KEY: E2E_WEBPUSH_VAPID_PRIVATE_KEY,
    WEBPUSH_VAPID_SUBJECT: E2E_WEBPUSH_VAPID_SUBJECT,
  };

  if (accountSignupModeUsesEmailFlows(mode)) {
    env.MAILER_HOST = sourceEnv.MAILER_HOST ?? 'localhost';
    env.MAILER_PORT = ports.mailerPort;
    env.MAILER_FROM = 'test@test.com';
    env.WEB_BASE_URL = `http://localhost:${ports.webPort}`;
  } else {
    env.MAILER_USERNAME = '';
    env.MAILER_PASSWORD = '';
  }

  return env;
}

/**
 * Env prefix retained for compatibility with existing tests/callers.
 */
export function buildE2eWebApiEnvPrefix(
  mode: WebE2EAccountSignupMode,
  sourceEnv: Readonly<Record<string, string | undefined>> = process.env
): string {
  const env = buildE2eWebApiEnv(mode, sourceEnv);
  return Object.entries(env)
    .map(([key, value]) => `${key}=${value.includes(' ') ? `"${value}"` : value}`)
    .join(' ');
}

/**
 * Env prefix for `npm run dev:sidecar -w @metaboost/web` during web E2E.
 * Supplies every key required by apps/web/sidecar/src/server.ts so sidecar/.env
 * values cannot point SSR at the wrong API port.
 */
export function buildE2eWebSidecarEnvPrefix(
  mode: WebE2EAccountSignupMode,
  sourceEnv: Readonly<Record<string, string | undefined>> = process.env
): string {
  const ports = resolveE2eWebPorts(sourceEnv);
  const publicAuth = mode;
  return [
    'NODE_OPTIONS="--disable-warning=DEP0060"',
    `WEB_SIDECAR_PORT=${ports.sidecarPort}`,
    `NEXT_PUBLIC_API_PUBLIC_BASE_URL=http://localhost:${ports.apiPort}`,
    `NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE=${publicAuth}`,
    'NEXT_PUBLIC_WEB_BRAND_NAME="E2E Web"',
    'NEXT_PUBLIC_LEGAL_NAME="E2E Web Legal"',
    'NEXT_PUBLIC_API_VERSION_PATH=/v1',
    'NEXT_PUBLIC_SESSION_REFRESH_INTERVAL_MS=600000',
    `NEXT_PUBLIC_WEB_BASE_URL=http://localhost:${ports.webPort}`,
    'NEXT_PUBLIC_WEB_BRAND_DOMAIN=localhost',
    'NEXT_PUBLIC_DEFAULT_LOCALE=en-US',
    'NEXT_PUBLIC_SUPPORTED_LOCALES=en-US,es',
    `API_SERVER_BASE_URL=http://127.0.0.1:${ports.apiPort}`,
    `NEXT_PUBLIC_WEBPUSH_VAPID_PUBLIC_KEY=${E2E_WEBPUSH_VAPID_PUBLIC_KEY}`,
  ].join(' ');
}

/**
 * Env prefix for `npm run build` / `npm run start -w @metaboost/web` during web E2E.
 */
export function buildE2eWebAppEnvPrefix(
  mode: WebE2EAccountSignupMode,
  sourceEnv: Readonly<Record<string, string | undefined>> = process.env
): string {
  const ports = resolveE2eWebPorts(sourceEnv);
  const publicAuth = mode;
  return [
    `PORT=${ports.webPort}`,
    `RUNTIME_CONFIG_URL=http://localhost:${ports.sidecarPort}`,
    `NEXT_PUBLIC_API_PUBLIC_BASE_URL=http://localhost:${ports.apiPort}`,
    // Next server-side code prefers process.env.API_SERVER_BASE_URL over runtime config.
    // Override it so Next cannot load the dev .env.local API port from apps/web/.env.local.
    `API_SERVER_BASE_URL=http://127.0.0.1:${ports.apiPort}`,
    `NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE=${publicAuth}`,
    'NEXT_PUBLIC_LEGAL_NAME="E2E Web Legal"',
    'NEXT_PUBLIC_WEB_BRAND_DOMAIN=localhost',
    'NEXT_PUBLIC_SESSION_REFRESH_INTERVAL_MS=600000',
    `NEXT_PUBLIC_WEBPUSH_VAPID_PUBLIC_KEY=${E2E_WEBPUSH_VAPID_PUBLIC_KEY}`,
  ].join(' ');
}
