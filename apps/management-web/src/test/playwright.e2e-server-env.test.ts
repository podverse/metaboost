import { describe, expect, it } from 'vitest';

import {
  buildE2eManagementWebAppEnvPrefix,
  buildE2eManagementWebSidecarEnvPrefix,
} from '../../playwright.e2e-server-env';

describe('playwright.e2e-server-env', () => {
  it('sets E2E API server base URLs in default management-web app and sidecar env', () => {
    const appPrefix = buildE2eManagementWebAppEnvPrefix({});
    expect(appPrefix).toContain('MANAGEMENT_API_SERVER_BASE_URL=http://127.0.0.1:4110');
    expect(appPrefix).toContain('API_SERVER_BASE_URL=http://127.0.0.1:4010');
    expect(appPrefix).toContain('NEXT_PUBLIC_MANAGEMENT_API_PUBLIC_BASE_URL=http://localhost:4110');

    const sidecarPrefix = buildE2eManagementWebSidecarEnvPrefix({});
    expect(sidecarPrefix).toContain('MANAGEMENT_API_SERVER_BASE_URL=http://127.0.0.1:4110');
    expect(sidecarPrefix).toContain('API_SERVER_BASE_URL=http://127.0.0.1:4010');
  });

  it('overrides dev env API server base URLs with slot-scoped E2E ports', () => {
    const sourceEnv = {
      E2E_MANAGEMENT_API_PORT: '14340',
      E2E_MANAGEMENT_SIDECAR_PORT: '14341',
      E2E_MANAGEMENT_WEB_PORT: '14342',
      E2E_MANAGEMENT_REGISTRY_PORT: '14343',
      E2E_WEB_API_PORT: '14330',
      E2E_WEB_PORT: '14332',
      MANAGEMENT_API_SERVER_BASE_URL: 'http://localhost:14320',
      API_SERVER_BASE_URL: 'http://localhost:14300',
    };

    const appPrefix = buildE2eManagementWebAppEnvPrefix(sourceEnv);
    expect(appPrefix).toContain('MANAGEMENT_API_SERVER_BASE_URL=http://127.0.0.1:14340');
    expect(appPrefix).toContain('API_SERVER_BASE_URL=http://127.0.0.1:14330');
    expect(appPrefix).not.toContain('14320');
    expect(appPrefix).not.toContain('14300');

    const sidecarPrefix = buildE2eManagementWebSidecarEnvPrefix(sourceEnv);
    expect(sidecarPrefix).toContain('MANAGEMENT_API_SERVER_BASE_URL=http://127.0.0.1:14340');
    expect(sidecarPrefix).toContain('API_SERVER_BASE_URL=http://127.0.0.1:14330');
    expect(sidecarPrefix).not.toContain('14320');
    expect(sidecarPrefix).not.toContain('14300');
  });
});
