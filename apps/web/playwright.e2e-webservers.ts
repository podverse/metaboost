import type { PlaywrightTestConfig } from '@playwright/test';

import {
  assertE2eBuildOutputsExist,
  buildE2eWebApiEnv,
  buildE2eWebAppEnvPrefix,
  buildE2eWebSidecarEnvPrefix,
  buildE2eWorkspaceBuildPrefix,
  type E2eBuildOutputRequirement,
  isE2eSkipBuildEnabled,
  resolveE2eWebPorts,
  resolveRepoRoot,
  type WebE2EAccountSignupMode,
} from './playwright.e2e-server-env';

const REPO_ROOT_CWD = '../..';

const WEB_E2E_BUILD_OUTPUTS: readonly E2eBuildOutputRequirement[] = [
  { workspace: '@metaboost/api', outputPath: 'apps/api/dist/index.js' },
  { workspace: '@metaboost/web-sidecar', outputPath: 'apps/web/sidecar/dist/server.js' },
  { workspace: '@metaboost/web', outputPath: 'apps/web/.next/BUILD_ID' },
];

export interface BuildE2eWebServersOptions {
  skipBuild?: boolean;
  repoRoot?: string;
  env?: Readonly<Record<string, string | undefined>>;
}

function toStringEnv(env: NodeJS.ProcessEnv): Record<string, string> {
  return Object.fromEntries(
    Object.entries(env).filter((entry): entry is [string, string] => entry[1] !== undefined)
  );
}

/**
 * Playwright webServer entries: local Standard Endpoint app registry, API, sidecar, web.
 * Ports are resolved from slot env vars (Slot 0 defaults: 4020, 4010, 4011, 4012).
 * API waits for the registry static server so AppAssertion can resolve signing keys.
 */
export function buildE2eWebServers(
  mode: WebE2EAccountSignupMode,
  options: BuildE2eWebServersOptions = {}
): PlaywrightTestConfig['webServer'] {
  const sourceEnv = options.env ?? process.env;
  const ports = resolveE2eWebPorts(sourceEnv);
  const registryPort = Number.parseInt(ports.registryPort, 10);
  const apiPort = Number.parseInt(ports.apiPort, 10);
  const sidecarPort = Number.parseInt(ports.sidecarPort, 10);
  const webPort = Number.parseInt(ports.webPort, 10);

  const skipBuild = options.skipBuild ?? isE2eSkipBuildEnabled(sourceEnv);
  if (skipBuild) {
    assertE2eBuildOutputsExist(WEB_E2E_BUILD_OUTPUTS, options.repoRoot ?? resolveRepoRoot());
  }
  const e2eApiEnvObject = buildE2eWebApiEnv(mode, sourceEnv);
  const e2eSidecarEnv = buildE2eWebSidecarEnvPrefix(mode, sourceEnv);
  const e2eWebAppEnv = buildE2eWebAppEnvPrefix(mode, sourceEnv);
  const baseEnv = toStringEnv(process.env);
  const apiBuildPrefix = buildE2eWorkspaceBuildPrefix('@metaboost/api', skipBuild);
  const sidecarBuildPrefix = buildE2eWorkspaceBuildPrefix('@metaboost/web-sidecar', skipBuild);
  const webBuildPrefix = buildE2eWorkspaceBuildPrefix('@metaboost/web', skipBuild);

  return [
    {
      command: `npx --yes serve@14.2.4 apps/web/e2e/fixtures/registry-static -l ${registryPort}`,
      port: registryPort,
      cwd: REPO_ROOT_CWD,
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: `npx --yes wait-on@7.2.0 tcp:127.0.0.1:${registryPort} && ${apiBuildPrefix}npm run start -w @metaboost/api`,
      port: apiPort,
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
      port: sidecarPort,
      cwd: REPO_ROOT_CWD,
      reuseExistingServer: false,
      timeout: 420_000,
    },
    {
      command: `${e2eWebAppEnv} ${webBuildPrefix}NODE_OPTIONS="--disable-warning=DEP0060" ${e2eWebAppEnv} npm run start -w @metaboost/web`,
      port: webPort,
      cwd: REPO_ROOT_CWD,
      reuseExistingServer: false,
      timeout: 420_000,
    },
  ];
}
