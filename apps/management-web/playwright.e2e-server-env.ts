/**
 * Shared env prefixes for Playwright management-web E2E webServer commands.
 * Mirrors apps/web/playwright.e2e-server-env.ts: sidecar + Next are self-contained so
 * layout SSR does not depend on empty RUNTIME_CONFIG_URL or sidecar/.env, while
 * respecting slot-derived ports and DB/Valkey env vars for parallel worktree isolation.
 * See docs/testing/E2E-PAGE-TESTING.md.
 */

import { existsSync } from 'node:fs';
import path from 'node:path';

export interface E2eManagementPorts {
  apiPort: string;
  sidecarPort: string;
  webPort: string;
  registryPort: string;
  mainApiPort: string;
  mainWebPort: string;
  testDbPort: string;
  testDbName: string;
  testManagementDbName: string;
  testKeyvaldbPort: string;
  testKeyvaldbDb: string;
}

export function resolveE2eManagementPorts(
  env: Readonly<Record<string, string | undefined>> = process.env
): E2eManagementPorts {
  return {
    apiPort: env.E2E_MANAGEMENT_API_PORT ?? '4110',
    sidecarPort: env.E2E_MANAGEMENT_SIDECAR_PORT ?? '4111',
    webPort: env.E2E_MANAGEMENT_WEB_PORT ?? '4112',
    registryPort: env.E2E_MANAGEMENT_REGISTRY_PORT ?? '4120',
    mainApiPort: env.E2E_WEB_API_PORT ?? env.E2E_API_PORT ?? '4010',
    mainWebPort: env.E2E_WEB_PORT ?? '4012',
    testDbPort: env.TEST_DB_PORT ?? env.DB_PORT ?? '5532',
    testDbName: env.TEST_DB_NAME ?? env.DB_APP_NAME ?? 'metaboost_app_test',
    testManagementDbName:
      env.TEST_MANAGEMENT_DB_NAME ?? env.DB_MANAGEMENT_NAME ?? 'metaboost_management_test',
    testKeyvaldbPort: env.TEST_KEYVALDB_PORT ?? env.KEYVALDB_PORT ?? '6479',
    testKeyvaldbDb: env.TEST_KEYVALDB_DB ?? env.KEYVALDB_DB ?? '1',
  };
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

/**
 * Env prefix for `npm run dev:sidecar -w @metaboost/management-web` during E2E.
 * Supplies every key required by apps/management-web/sidecar/src/server.ts.
 */
export function buildE2eManagementWebSidecarEnvPrefix(
  sourceEnv: Readonly<Record<string, string | undefined>> = process.env
): string {
  const ports = resolveE2eManagementPorts(sourceEnv);
  const apiPublicBaseUrl = `http://localhost:${ports.apiPort}`;
  const mainWebBaseUrl = `http://localhost:${ports.mainWebPort}`;
  return [
    'NODE_OPTIONS="--disable-warning=DEP0060"',
    `MANAGEMENT_WEB_SIDECAR_PORT=${ports.sidecarPort}`,
    `NEXT_PUBLIC_MANAGEMENT_API_PUBLIC_BASE_URL=${apiPublicBaseUrl}`,
    'NEXT_PUBLIC_MANAGEMENT_API_VERSION_PATH=/v1',
    'NEXT_PUBLIC_MANAGEMENT_SESSION_REFRESH_INTERVAL_MS=1800000',
    'NEXT_PUBLIC_MANAGEMENT_WEB_BRAND_NAME="E2E Management"',
    'NEXT_PUBLIC_MANAGEMENT_WEB_BRAND_DOMAIN="localhost"',
    `NEXT_PUBLIC_WEB_BASE_URL=${mainWebBaseUrl}`,
    'NEXT_PUBLIC_DEFAULT_LOCALE=en-US',
    'NEXT_PUBLIC_SUPPORTED_LOCALES=en-US,es',
    `MANAGEMENT_API_SERVER_BASE_URL=http://127.0.0.1:${ports.apiPort}`,
    `API_SERVER_BASE_URL=http://127.0.0.1:${ports.mainApiPort}`,
  ].join(' ');
}

/**
 * Env prefix for `npm run build` / `npm run start -w @metaboost/management-web` during E2E.
 */
export function buildE2eManagementWebAppEnvPrefix(
  sourceEnv: Readonly<Record<string, string | undefined>> = process.env
): string {
  const ports = resolveE2eManagementPorts(sourceEnv);
  const apiPublicBaseUrl = `http://localhost:${ports.apiPort}`;
  const mainWebBaseUrl = `http://localhost:${ports.mainWebPort}`;
  return [
    `PORT=${ports.webPort}`,
    `RUNTIME_CONFIG_URL=http://localhost:${ports.sidecarPort}`,
    // Next server-side code prefers these process.env values over runtime config.
    // Override both so Next cannot load dev ports from apps/management-web/.env.local.
    `MANAGEMENT_API_SERVER_BASE_URL=http://127.0.0.1:${ports.apiPort}`,
    `API_SERVER_BASE_URL=http://127.0.0.1:${ports.mainApiPort}`,
    `NEXT_PUBLIC_MANAGEMENT_API_PUBLIC_BASE_URL=${apiPublicBaseUrl}`,
    `NEXT_PUBLIC_WEB_BASE_URL=${mainWebBaseUrl}`,
    'NEXT_PUBLIC_MANAGEMENT_SESSION_REFRESH_INTERVAL_MS=1800000',
  ].join(' ');
}
