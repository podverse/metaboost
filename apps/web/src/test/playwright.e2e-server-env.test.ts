import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  buildE2eWebApiEnvPrefix,
  buildE2eWebAppEnvPrefix,
  isE2eSkipBuildEnabled,
} from '../../playwright.e2e-server-env';
import { buildE2eWebServers } from '../../playwright.e2e-webservers';

const WEB_BUILD_OUTPUTS = [
  'apps/api/dist/index.js',
  'apps/web/sidecar/dist/server.js',
  'apps/web/.next/BUILD_ID',
];

function createRepoRootWithWebBuildOutputs(omitPath?: string): string {
  const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'metaboost-e2e-build-'));
  for (const outputPath of WEB_BUILD_OUTPUTS) {
    if (outputPath === omitPath) {
      continue;
    }
    const absolutePath = path.join(repoRoot, outputPath);
    fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
    fs.writeFileSync(absolutePath, 'built');
  }
  return repoRoot;
}

function getWebServerCommands(servers: ReturnType<typeof buildE2eWebServers>): string[] {
  if (!Array.isArray(servers)) {
    return servers === undefined ? [] : [servers.command ?? ''];
  }
  return servers.map((server) => server.command ?? '');
}

describe('playwright.e2e-server-env', () => {
  it('uses shared backing DB/Valkey ports and skips dotenv loading for API webServer', () => {
    const prefix = buildE2eWebApiEnvPrefix('admin_only_username', {});

    expect(prefix).toContain('API_SKIP_DOTENV=1');
    expect(prefix).toContain('API_RELEASE=test-release');
    expect(prefix).toContain('DB_PORT=5532');
    expect(prefix).toContain('KEYVALDB_PORT=6479');
    expect(prefix).toContain('KEYVALDB_DB=1');
    expect(prefix).toContain('METABOOST_E2E_RSS_ALLOW_LOOPBACK=1');
  });

  it('respects slot-scoped E2E ports, DB name, and Valkey DB overrides', () => {
    const prefix = buildE2eWebApiEnvPrefix('admin_only_email', {
      E2E_WEB_API_PORT: '14130',
      E2E_WEB_SIDECAR_PORT: '14131',
      E2E_WEB_PORT: '14132',
      E2E_WEB_REGISTRY_PORT: '14133',
      TEST_DB_PORT: '5532',
      TEST_DB_NAME: 'metaboost_app_test_s1',
      TEST_KEYVALDB_PORT: '6479',
      TEST_KEYVALDB_DB: '3',
      MAILER_PORT: '1026',
    });

    expect(prefix).toContain('API_PORT=14130');
    expect(prefix).toContain('API_CORS_ORIGINS=http://localhost:14132');
    expect(prefix).toContain('DB_APP_NAME=metaboost_app_test_s1');
    expect(prefix).toContain('KEYVALDB_DB=3');
    expect(prefix).toContain('STANDARD_ENDPOINT_REGISTRY_URL=http://127.0.0.1:14133');
    expect(prefix).toContain('MAILER_PORT=1026');
  });

  it('sets the E2E API server base URL in the web app env and webServer command', () => {
    const defaultPrefix = buildE2eWebAppEnvPrefix('admin_only_username', {});
    expect(defaultPrefix).toContain('API_SERVER_BASE_URL=http://127.0.0.1:4010');

    const slotEnv = {
      E2E_WEB_API_PORT: '14130',
      API_SERVER_BASE_URL: 'http://localhost:14300',
    };
    const slotPrefix = buildE2eWebAppEnvPrefix('admin_only_username', slotEnv);
    expect(slotPrefix).toContain('API_SERVER_BASE_URL=http://127.0.0.1:14130');
    expect(slotPrefix).not.toContain('14300');

    const defaultCommands = getWebServerCommands(
      buildE2eWebServers('admin_only_username', { skipBuild: false, env: {} })
    );
    expect(defaultCommands[3]).toContain('API_SERVER_BASE_URL=http://127.0.0.1:4010');

    const slotCommands = getWebServerCommands(
      buildE2eWebServers('admin_only_username', { skipBuild: false, env: slotEnv })
    );
    expect(slotCommands[3]).toContain('API_SERVER_BASE_URL=http://127.0.0.1:14130');
    expect(slotCommands[3]).not.toContain('14300');
  });

  it('includes mailer env only for email auth modes', () => {
    const adminOnlyUsernamePrefix = buildE2eWebApiEnvPrefix('admin_only_username', {});
    const adminOnlyEmailPrefix = buildE2eWebApiEnvPrefix('admin_only_email', {});

    expect(adminOnlyUsernamePrefix).toContain('MAILER_USERNAME=');
    expect(adminOnlyUsernamePrefix).toContain('MAILER_PASSWORD=');
    expect(adminOnlyEmailPrefix).toContain('MAILER_HOST=localhost');
    expect(adminOnlyEmailPrefix).toContain('MAILER_PORT=1026');
  });

  it('uses the container backing-service mailer host and port when provided', () => {
    const prefix = buildE2eWebApiEnvPrefix('user_signup_email', {
      MAILER_HOST: 'metaboost_e2e_mailpit',
      MAILER_PORT: '1025',
    });

    expect(prefix).toContain('MAILER_HOST=metaboost_e2e_mailpit');
    expect(prefix).toContain('MAILER_PORT=1025');
  });

  it('reads E2E_SKIP_BUILD only when set to 1', () => {
    expect(isE2eSkipBuildEnabled({ E2E_SKIP_BUILD: '1' })).toBe(true);
    expect(isE2eSkipBuildEnabled({ E2E_SKIP_BUILD: '0' })).toBe(false);
    expect(isE2eSkipBuildEnabled({})).toBe(false);
  });

  it('keeps workspace build prefixes and start env by default', () => {
    const commands = getWebServerCommands(
      buildE2eWebServers('admin_only_username', { skipBuild: false, env: {} })
    );

    expect(commands[1]).toContain(
      'npm run build -w @metaboost/api && npm run start -w @metaboost/api'
    );
    expect(commands[2]).toContain('npm run build -w @metaboost/web-sidecar && ');
    expect(commands[2]).toContain('NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE=admin_only_username');
    expect(commands[2]).toContain('npm run dev:sidecar -w @metaboost/web');
    expect(commands[3]).toContain(
      'npm run build -w @metaboost/web && NODE_OPTIONS="--disable-warning=DEP0060"'
    );
    expect(commands[3]).toContain('RUNTIME_CONFIG_URL=http://localhost:4011');
    expect(commands[3]).toContain('API_SERVER_BASE_URL=http://127.0.0.1:4010');
    expect(commands[3]).toContain('NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE=admin_only_username');
    expect(commands[3]).toContain('npm run start -w @metaboost/web');
  });

  it('omits build prefixes but preserves start commands and env when skip mode is enabled', () => {
    const repoRoot = createRepoRootWithWebBuildOutputs();
    try {
      const commands = getWebServerCommands(
        buildE2eWebServers('user_signup_email', { skipBuild: true, repoRoot, env: {} })
      );

      expect(commands.join('\n')).not.toContain('npm run build -w');
      expect(commands[1]).toContain('npm run start -w @metaboost/api');
      expect(commands[2]).toContain('NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE=user_signup_email');
      expect(commands[2]).toContain('npm run dev:sidecar -w @metaboost/web');
      expect(commands[3]).toContain('RUNTIME_CONFIG_URL=http://localhost:4011');
      expect(commands[3]).toContain('NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE=user_signup_email');
      expect(commands[3]).toContain('NODE_OPTIONS="--disable-warning=DEP0060"');
      expect(commands[3]).toContain('npm run start -w @metaboost/web');
    } finally {
      fs.rmSync(repoRoot, { recursive: true, force: true });
    }
  });

  it('fails fast in skip mode naming the missing output and workspace build command', () => {
    const repoRoot = createRepoRootWithWebBuildOutputs('apps/web/.next/BUILD_ID');
    try {
      expect(() =>
        buildE2eWebServers('admin_only_username', { skipBuild: true, repoRoot, env: {} })
      ).toThrow(
        /E2E_SKIP_BUILD=1 is set[\s\S]*apps\/web\/\.next\/BUILD_ID[\s\S]*@metaboost\/web[\s\S]*npm run build -w @metaboost\/web/
      );
    } finally {
      fs.rmSync(repoRoot, { recursive: true, force: true });
    }
  });
});
