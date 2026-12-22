import { isObjectRecord, request } from '@metaboost/helpers-requests';

import type {
  ManagementWebRuntimeConfig,
  ManagementWebRuntimeConfigEnvKey,
} from './runtime-config';

const MANAGEMENT_WEB_RUNTIME_CONFIG_KEYS: readonly ManagementWebRuntimeConfigEnvKey[] = [
  'NEXT_PUBLIC_MANAGEMENT_API_PUBLIC_BASE_URL',
  'NEXT_PUBLIC_MANAGEMENT_API_VERSION_PATH',
  'NEXT_PUBLIC_MANAGEMENT_SESSION_REFRESH_INTERVAL_MS',
  'NEXT_PUBLIC_MANAGEMENT_WEB_BRAND_DOMAIN',
  'NEXT_PUBLIC_MANAGEMENT_WEB_BRAND_NAME',
  'NEXT_PUBLIC_WEB_BASE_URL',
  'NEXT_PUBLIC_DEFAULT_LOCALE',
  'NEXT_PUBLIC_SUPPORTED_LOCALES',
  'MANAGEMENT_API_SERVER_BASE_URL',
];

function isManagementWebRuntimeConfigEnvKey(
  value: string
): value is ManagementWebRuntimeConfigEnvKey {
  return MANAGEMENT_WEB_RUNTIME_CONFIG_KEYS.some((key) => key === value);
}

function parseManagementWebRuntimeConfig(value: unknown): ManagementWebRuntimeConfig | undefined {
  if (!isObjectRecord(value) || !isObjectRecord(value.env)) {
    return undefined;
  }
  const env: ManagementWebRuntimeConfig['env'] = {};
  for (const [key, entry] of Object.entries(value.env)) {
    if (isManagementWebRuntimeConfigEnvKey(key) && typeof entry === 'string') {
      env[key] = entry;
    }
  }
  return { env };
}

const getRuntimeConfigUrl = (): string => {
  const url = process.env.RUNTIME_CONFIG_URL;
  if (url === undefined || url === null || url === '') {
    throw new Error('Missing RUNTIME_CONFIG_URL for runtime config sidecar.');
  }
  const normalized = url.replace(/\/$/, '');
  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    throw new Error(`Invalid RUNTIME_CONFIG_URL: "${url}"`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Invalid RUNTIME_CONFIG_URL protocol: "${url}"`);
  }
  return normalized;
};

let cachedRuntimeConfig: Promise<ManagementWebRuntimeConfig> | null = null;

const fetchUncached = async (): Promise<ManagementWebRuntimeConfig> => {
  const baseUrl = getRuntimeConfigUrl();
  const res = await request(baseUrl, '/runtime-config', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(
      `Runtime config sidecar returned ${res.status}. ${res.error?.message ?? ''}`.trim()
    );
  }
  const runtimeConfig = parseManagementWebRuntimeConfig(res.data);
  if (runtimeConfig === undefined) {
    throw new Error('Runtime config sidecar returned an invalid payload.');
  }
  return runtimeConfig;
};

export const fetchManagementWebRuntimeConfigFromSidecar =
  async (): Promise<ManagementWebRuntimeConfig> => {
    if (cachedRuntimeConfig !== null) {
      return cachedRuntimeConfig;
    }
    cachedRuntimeConfig = fetchUncached();
    return cachedRuntimeConfig;
  };
