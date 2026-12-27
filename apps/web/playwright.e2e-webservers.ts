import type { PlaywrightTestConfig } from '@playwright/test';

import {
  assertE2eBuildOutputsExist,
  buildE2eWebApiEnv,
  buildE2eWebAppEnvPrefix,
  buildE2eWebSidecarEnvPrefix,
  buildE2eWorkspaceBuildPrefix,
  type E2eBuildOutputRequirement,
  isE2eSkipBuildEnabled,
  resolveRepoRoot,
  type WebE2EAccountSignupMode,
} from './playwright.e2e-server-env';

const E2E_REGISTRY_PORT = 4020;
const E2E_API_PORT = 4010;
const E2E_SIDECAR_PORT = 4011;
const E2E_WEB_PORT = 4012;
const REPO_ROOT_CWD = '../..';

const WEB_E2E_BUILD_OUTPUTS: readonly E2eBuildOutputRequirement[] = [
  { workspace: '@metaboost/api', outputPath: 'apps/api/dist/index.js' },
  { workspace: '@metaboost/web-sidecar', outputPath: 'apps/web/sidecar/dist/server.js' },
  { workspace: '@metaboost/web', outputPath: 'apps/web/.next/BUILD_ID' },
];

export interface BuildE2eWebServersOptions {
  skipBuild?: boolean;
  repoRoot?: string;
}

function toStringEnv(env: NodeJS.ProcessEnv): Record<string, string> {
  return Object.fromEntries(
    Object.entries(env).filter((entry): entry is [string, string] => entry[1] !== undefined)
  );
}

/**
 * Playwright webServer entries: local Standard Endpoint app registry (4020), API, sidecar, web.
 * API waits for the registry static server so AppAssertion can resolve signing keys.
 */
export function buildE2eWebServers(
  mode: WebE2EAccountSignupMode,
  options: BuildE2eWebServersOptions = {}
): PlaywrightTestConfig['webServer'] {
  const skipBuild = options.skipBuild ?? isE2eSkipBuildEnabled();
  if (skipBuild) {
    assertE2eBuildOutputsExist(WEB_E2E_BUILD_OUTPUTS, options.repoRoot ?? resolveRepoRoot());
  }
  const e2eApiEnvObject = buildE2eWebApiEnv(mode);
  const e2eSidecarEnv = buildE2eWebSidecarEnvPrefix(mode);
  const e2eWebAppEnv = buildE2eWebAppEnvPrefix(mode);
  const baseEnv = toStringEnv(process.env);
  const apiBuildPrefix = buildE2eWorkspaceBuildPrefix('@metaboost/api', skipBuild);
  const sidecarBuildPrefix = buildE2eWorkspaceBuildPrefix('@metaboost/web-sidecar', skipBuild);
  const webBuildPrefix = buildE2eWorkspaceBuildPrefix('@metaboost/web', skipBuild);

  return [
    {
      command: `npx --yes serve@14.2.4 apps/web/e2e/fixtures/registry-static -l ${E2E_REGISTRY_PORT}`,
      port: E2E_REGISTRY_PORT,
      cwd: REPO_ROOT_CWD,
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: `npx --yes wait-on@7.2.0 tcp:127.0.0.1:${E2E_REGISTRY_PORT} && ${apiBuildPrefix}npm run start -w @metaboost/api`,
      port: E2E_API_PORT,
      cwd: REPO_ROOT_CWD,
      env: {
        ...baseEnv,
        ...e2eApiEnvObject,
      },
      reuseExistingServer: false,
      timeout: 420_000,
    },
    {
      command: `${sidecarBuildPrefix}${e2eSidecarEnv} npm run dev:sidecar -w @metaboost/web`,
      port: E2E_SIDECAR_PORT,
      cwd: REPO_ROOT_CWD,
      reuseExistingServer: false,
      timeout: 420_000,
    },
    {
      command: `${e2eWebAppEnv} ${webBuildPrefix}NODE_OPTIONS="--disable-warning=DEP0060" ${e2eWebAppEnv} npm run start -w @metaboost/web`,
      port: E2E_WEB_PORT,
      cwd: REPO_ROOT_CWD,
      reuseExistingServer: false,
      timeout: 420_000,
    },
  ];
}
