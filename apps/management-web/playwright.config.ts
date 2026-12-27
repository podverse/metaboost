import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { defineConfig, devices } from '@playwright/test';

import { TEST_JWT_SECRET_MANAGEMENT_API } from '@metaboost/helpers';

import {
  assertE2eBuildOutputsExist,
  buildE2eManagementWebAppEnvPrefix,
  buildE2eManagementWebSidecarEnvPrefix,
  buildE2eWorkspaceBuildPrefix,
  type E2eBuildOutputRequirement,
  isE2eSkipBuildEnabled,
  resolveE2eManagementPorts,
  resolveRepoRoot,
} from './playwright.e2e-server-env';

/**
 * E2E env for management-api webServer. All vars required by management-api
 * startup validation so the API starts without relying on .env. Same JWT as
 * management-api test setup (TEST_JWT_SECRET_MANAGEMENT_API). Single-quoted so shell treats it as one token.
 */
function shellQuote(value: string): string {
  return `'${String(value).replace(/'/g, "'\"'\"'")}'`;
}

function readLocalEnvFile(relPath: string, repoRoot: string): Record<string, string> {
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

const repoRoot = resolveRepoRoot();
const localDbEnv = readLocalEnvFile('infra/config/local/db.env', repoRoot);
const localValkeyEnv = readLocalEnvFile('infra/config/local/valkey.env', repoRoot);
const ports = resolveE2eManagementPorts(process.env);

const e2eManagementSidecarEnv = buildE2eManagementWebSidecarEnvPrefix(process.env);
const e2eManagementWebAppEnv = buildE2eManagementWebAppEnvPrefix(process.env);
const E2E_REGISTRY_PORT = Number.parseInt(ports.registryPort, 10);
const E2E_MANAGEMENT_API_PORT = Number.parseInt(ports.apiPort, 10);
const E2E_MANAGEMENT_SIDECAR_PORT = Number.parseInt(ports.sidecarPort, 10);
const E2E_MANAGEMENT_WEB_PORT = Number.parseInt(ports.webPort, 10);

const E2E_MANAGEMENT_BUILD_OUTPUTS: readonly E2eBuildOutputRequirement[] = [
  { workspace: '@metaboost/management-api', outputPath: 'apps/management-api/dist/index.js' },
  {
    workspace: '@metaboost/management-web-sidecar',
    outputPath: 'apps/management-web/sidecar/dist/server.js',
  },
  {
    workspace: '@metaboost/management-web',
    outputPath: 'apps/management-web/.next/BUILD_ID',
  },
];

const skipBuild = isE2eSkipBuildEnabled();
if (skipBuild) {
  assertE2eBuildOutputsExist(E2E_MANAGEMENT_BUILD_OUTPUTS, repoRoot);
}
const e2eManagementApiBuildPrefix = buildE2eWorkspaceBuildPrefix(
  '@metaboost/management-api',
  skipBuild
);
const e2eManagementSidecarBuildPrefix = buildE2eWorkspaceBuildPrefix(
  '@metaboost/management-web-sidecar',
  skipBuild
);
const e2eManagementWebBuildPrefix = buildE2eWorkspaceBuildPrefix(
  '@metaboost/management-web',
  skipBuild
);

const dbMgmtRwUser =
  process.env.DB_MANAGEMENT_READ_WRITE_USER ??
  localDbEnv.DB_MANAGEMENT_READ_WRITE_USER ??
  'metaboost_management_read_write';
const dbMgmtRwPass =
  process.env.DB_MANAGEMENT_READ_WRITE_PASSWORD ??
  localDbEnv.DB_MANAGEMENT_READ_WRITE_PASSWORD ??
  'test';
const dbAppReadUser =
  process.env.DB_APP_READ_USER ?? localDbEnv.DB_APP_READ_USER ?? 'metaboost_app_read';
const dbAppReadPass = process.env.DB_APP_READ_PASSWORD ?? localDbEnv.DB_APP_READ_PASSWORD ?? 'test';
const dbAppRwUser =
  process.env.DB_APP_READ_WRITE_USER ??
  localDbEnv.DB_APP_READ_WRITE_USER ??
  'metaboost_app_read_write';
const dbAppRwPass =
  process.env.DB_APP_READ_WRITE_PASSWORD ?? localDbEnv.DB_APP_READ_WRITE_PASSWORD ?? 'test';
const keyvaldbPass = process.env.KEYVALDB_PASSWORD ?? localValkeyEnv.KEYVALDB_PASSWORD ?? 'test';

const e2eManagementApiEnv = [
  'NODE_OPTIONS="--disable-warning=DEP0060"',
  'NODE_ENV=test',
  'MANAGEMENT_API_RELEASE=test-release',
  'ACCOUNT_SIGNUP_MODE=admin_only_username',
  'MANAGEMENT_API_USER_INVITATION_EXPIRATION=86400',
  `MANAGEMENT_API_PORT=${ports.apiPort}`,
  'MANAGEMENT_API_USER_AGENT="metaboost-management-api-test Bot Local/Management-API/1"',
  `AUTH_JWT_SECRET=${shellQuote(TEST_JWT_SECRET_MANAGEMENT_API)}`,
  'MANAGEMENT_API_SESSION_COOKIE_NAME=management_api_session',
  'MANAGEMENT_API_REFRESH_COOKIE_NAME=management_api_refresh',
  'MANAGEMENT_API_JWT_ACCESS_EXPIRATION=900',
  'MANAGEMENT_API_JWT_REFRESH_EXPIRATION=604800',
  `MANAGEMENT_API_CORS_ORIGINS=http://localhost:${ports.webPort}`,
  `DB_HOST=${process.env.DB_HOST ?? 'localhost'}`,
  `DB_PORT=${ports.testDbPort}`,
  `DB_MANAGEMENT_NAME=${ports.testManagementDbName}`,
  `DB_MANAGEMENT_READ_WRITE_USER=${shellQuote(dbMgmtRwUser)}`,
  `DB_MANAGEMENT_READ_WRITE_PASSWORD=${shellQuote(dbMgmtRwPass)}`,
  `DB_APP_NAME=${ports.testDbName}`,
  `DB_APP_READ_USER=${shellQuote(dbAppReadUser)}`,
  `DB_APP_READ_PASSWORD=${shellQuote(dbAppReadPass)}`,
  `DB_APP_READ_WRITE_USER=${shellQuote(dbAppRwUser)}`,
  `DB_APP_READ_WRITE_PASSWORD=${shellQuote(dbAppRwPass)}`,
  `KEYVALDB_HOST=${process.env.KEYVALDB_HOST ?? 'localhost'}`,
  `KEYVALDB_PORT=${ports.testKeyvaldbPort}`,
  `KEYVALDB_DB=${ports.testKeyvaldbDb}`,
  `KEYVALDB_PASSWORD=${shellQuote(keyvaldbPass)}`,
  `STANDARD_ENDPOINT_REGISTRY_URL=http://127.0.0.1:${E2E_REGISTRY_PORT}`,
  'STANDARD_ENDPOINT_REGISTRY_EXTRA_HOSTS=127.0.0.1',
  'API_EXCHANGE_RATES_FETCH_ENABLED=true',
].join(' ');

/**
 * E2E tests for management-web app. Playwright auto-starts management-api,
 * management-web runtime sidecar, and management-web on slot-scoped E2E ports
 * (Slot 0 defaults: 4110, 4111, 4112) in production-like mode (`build` + `start` / `dev:sidecar`).
 * See docs/testing/E2E-PAGE-TESTING.md.
 */
export default defineConfig({
  testDir: './e2e',
  outputDir: '../../.artifacts/e2e-test-results/management-web',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: 'list',
  timeout: 10_000,
  webServer: [
    {
      command: `npx --yes serve@14.2.4 apps/management-web/e2e/fixtures/registry-static -l ${E2E_REGISTRY_PORT}`,
      port: E2E_REGISTRY_PORT,
      cwd: '../..',
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: `npx --yes wait-on@7.2.0 tcp:127.0.0.1:${E2E_REGISTRY_PORT} && ${e2eManagementApiBuildPrefix}${e2eManagementApiEnv} npm run start -w @metaboost/management-api`,
      port: E2E_MANAGEMENT_API_PORT,
      cwd: '../..',
      reuseExistingServer: false,
      timeout: 420_000,
    },
    {
      command: `${e2eManagementSidecarBuildPrefix}${e2eManagementSidecarEnv} npm run dev:sidecar -w @metaboost/management-web`,
      port: E2E_MANAGEMENT_SIDECAR_PORT,
      cwd: '../..',
      reuseExistingServer: false,
      timeout: 420_000,
    },
    {
      command: `${e2eManagementWebAppEnv} ${e2eManagementWebBuildPrefix}NODE_OPTIONS="--disable-warning=DEP0060" ${e2eManagementWebAppEnv} npm run start -w @metaboost/management-web`,
      port: E2E_MANAGEMENT_WEB_PORT,
      cwd: '../..',
      reuseExistingServer: false,
      timeout: 420_000,
    },
  ],
  use: {
    baseURL:
      process.env.PLAYWRIGHT_BASE_URL ??
      process.env.E2E_MANAGEMENT_WEB_BASE_URL ??
      `http://localhost:${ports.webPort}`,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
