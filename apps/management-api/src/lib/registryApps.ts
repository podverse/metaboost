import { fetchWithTimeout, normalizeBaseUrl } from '@metaboost/helpers';

type RegistryAppStatus = 'active' | 'suspended' | 'revoked';

type RegistryAppRecord = {
  app_id: string;
  display_name: string;
  status: RegistryAppStatus;
};

const DEFAULT_STANDARD_ENDPOINT_REGISTRY_URL =
  'https://raw.githubusercontent.com/v4v-io/metaboost-registry/main/registry/apps';

const REGISTRY_HEADERS = {
  Accept: 'application/json',
  'User-Agent': 'metaboost-management-api',
};

function getRegistryBaseUrl(): string {
  const envValue = process.env.STANDARD_ENDPOINT_REGISTRY_URL;
  if (envValue === undefined || envValue.trim() === '') {
    return DEFAULT_STANDARD_ENDPOINT_REGISTRY_URL;
  }
  return normalizeBaseUrl(envValue);
}

function resolveGithubContentsUrl(registryBaseUrl: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(registryBaseUrl);
  } catch {
    return null;
  }
  if (parsed.hostname !== 'raw.githubusercontent.com') {
    return null;
  }
  const parts = parsed.pathname.split('/').filter(Boolean);
  const [owner, repo, ref, ...rest] = parts;
  if (owner === undefined || repo === undefined || ref === undefined || rest.length === 0) {
    return null;
  }
  const encodedPath = rest.map((segment) => encodeURIComponent(segment)).join('/');
  return `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}?ref=${encodeURIComponent(ref)}`;
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isRegistryAppStatus(value: unknown): value is RegistryAppStatus {
  return value === 'active' || value === 'suspended' || value === 'revoked';
}

async function listRegistryAppIds(): Promise<string[]> {
  const registryBaseUrl = getRegistryBaseUrl();
  const githubContentsUrl = resolveGithubContentsUrl(registryBaseUrl);
  if (githubContentsUrl === null) {
    const base = registryBaseUrl.replace(/\/$/, '');
    const listJsonRes = await fetchWithTimeout(`${base}/list.json`, {
      headers: REGISTRY_HEADERS,
    });
    if (listJsonRes.ok) {
      const listParsed: unknown = await listJsonRes.json();
      if (
        Array.isArray(listParsed) &&
        listParsed.every((entry): entry is string => typeof entry === 'string')
      ) {
        return [...new Set(listParsed)].sort((a, b) => a.localeCompare(b));
      }
    }
    const res = await fetchWithTimeout(registryBaseUrl, {
      headers: {
        Accept: 'text/html,application/json',
        'User-Agent': 'metaboost-management-api',
      },
    });
    if (!res.ok) {
      return [];
    }
    const text = await res.text();
    const matches = [...text.matchAll(/href="([^"]+\.app\.json)"/g)];
    const appIds = matches
      .map((match) => {
        const file = match[1]?.split('/').pop();
        if (file === undefined || !file.endsWith('.app.json')) {
          return null;
        }
        return file.slice(0, -'.app.json'.length);
      })
      .filter((id): id is string => id !== null && id !== '')
      .sort((a, b) => a.localeCompare(b));
    return [...new Set(appIds)];
  }
  const res = await fetchWithTimeout(githubContentsUrl, {
    headers: REGISTRY_HEADERS,
  });
  if (!res.ok) {
    return [];
  }
  const parsed: unknown = await res.json();
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed
    .map((entry) => {
      if (
        !isObjectRecord(entry) ||
        typeof entry.name !== 'string' ||
        !entry.name.endsWith('.app.json')
      ) {
        return null;
      }
      return entry.name.slice(0, -'.app.json'.length);
    })
    .filter((id): id is string => id !== null && id !== '')
    .sort((a, b) => a.localeCompare(b));
}

async function loadRegistryAppRecord(appId: string): Promise<RegistryAppRecord | null> {
  const registryBaseUrl = getRegistryBaseUrl();
  const res = await fetchWithTimeout(`${registryBaseUrl}/${encodeURIComponent(appId)}.app.json`, {
    headers: REGISTRY_HEADERS,
  });
  if (!res.ok) {
    return null;
  }
  const parsed: unknown = await res.json();
  if (!isObjectRecord(parsed)) {
    return null;
  }
  if (
    typeof parsed.app_id !== 'string' ||
    typeof parsed.display_name !== 'string' ||
    !isRegistryAppStatus(parsed.status)
  ) {
    return null;
  }
  return {
    app_id: parsed.app_id,
    display_name: parsed.display_name,
    status: parsed.status,
  };
}

export async function listRegistryApps(): Promise<RegistryAppRecord[]> {
  const ids = await listRegistryAppIds();
  const loaded = await Promise.all(ids.map((id) => loadRegistryAppRecord(id)));
  return loaded
    .filter((record): record is RegistryAppRecord => record !== null)
    .sort((a, b) => a.display_name.localeCompare(b.display_name));
}
