import { isObjectRecord, request } from '@metaboost/helpers-requests';

import type { WebRuntimeConfig, WebRuntimeConfigEnvKey } from './runtime-config';

const WEB_RUNTIME_CONFIG_KEYS: readonly WebRuntimeConfigEnvKey[] = [
  'NEXT_PUBLIC_WEB_BRAND_NAME',
  'NEXT_PUBLIC_WEB_BRAND_DOMAIN',
  'NEXT_PUBLIC_LEGAL_NAME',
  'NEXT_PUBLIC_API_PUBLIC_BASE_URL',
  'NEXT_PUBLIC_API_VERSION_PATH',
  'NEXT_PUBLIC_ACCOUNT_SIGNUP_MODE',
  'NEXT_PUBLIC_SESSION_REFRESH_INTERVAL_MS',
  'NEXT_PUBLIC_WEB_BASE_URL',
  'NEXT_PUBLIC_DEFAULT_LOCALE',
  'NEXT_PUBLIC_SUPPORTED_LOCALES',
  'NEXT_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY',
  'NEXT_PUBLIC_WEBPUSH_VAPID_PUBLIC_KEY',
  'NEXT_PUBLIC_WEBPUSH_ENABLED',
  'API_SERVER_BASE_URL',
];

function isWebRuntimeConfigEnvKey(value: string): value is WebRuntimeConfigEnvKey {
  return WEB_RUNTIME_CONFIG_KEYS.some((key) => key === value);
}

function parseWebRuntimeConfig(value: unknown): WebRuntimeConfig | undefined {
  if (!isObjectRecord(value) || !isObjectRecord(value.env)) {
    return undefined;
  }
  const env: WebRuntimeConfig['env'] = {};
  for (const [key, entry] of Object.entries(value.env)) {
    if (isWebRuntimeConfigEnvKey(key) && typeof entry === 'string') {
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

let cachedRuntimeConfig: Promise<WebRuntimeConfig> | null = null;

const fetchUncached = async (): Promise<WebRuntimeConfig> => {
  const baseUrl = getRuntimeConfigUrl();
  const res = await request(baseUrl, '/runtime-config', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(
      `Runtime config sidecar returned ${res.status}. ${res.error?.message ?? ''}`.trim()
    );
  }
  const runtimeConfig = parseWebRuntimeConfig(res.data);
  if (runtimeConfig === undefined) {
    throw new Error('Runtime config sidecar returned an invalid payload.');
  }
  return runtimeConfig;
};

export const fetchWebRuntimeConfigFromSidecar = async (): Promise<WebRuntimeConfig> => {
  if (cachedRuntimeConfig !== null) {
    return cachedRuntimeConfig;
  }
  cachedRuntimeConfig = fetchUncached();
  return cachedRuntimeConfig;
};
