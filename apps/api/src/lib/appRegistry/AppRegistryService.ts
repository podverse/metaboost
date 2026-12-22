import { fetchWithTimeout } from '@metaboost/helpers';

import { buildAppRegistryRecordUrl } from '../../config/standardEndpointRegistry.js';
import { isRecord } from '../requestFields.js';
import type { RegistryAppRecord, RegistryAppStatus, RegistrySigningKey } from './types.js';

function isRegistryAppStatus(value: unknown): value is RegistryAppStatus {
  return value === 'active' || value === 'suspended' || value === 'revoked';
}

function isRegistrySigningKey(value: unknown): value is RegistrySigningKey {
  if (!isRecord(value)) {
    return false;
  }
  return (
    value.kty === 'OKP' &&
    value.crv === 'Ed25519' &&
    value.alg === 'EdDSA' &&
    typeof value.x === 'string' &&
    (value.status === 'active' || value.status === 'retired' || value.status === 'revoked')
  );
}

function parseRegistryAppRecord(value: unknown, appId: string): RegistryAppRecord | null {
  if (!isRecord(value)) {
    return null;
  }
  if (typeof value.app_id !== 'string' || value.app_id !== appId) {
    return null;
  }
  if (typeof value.display_name !== 'string') {
    return null;
  }
  if (
    !isRecord(value.owner) ||
    typeof value.owner.name !== 'string' ||
    typeof value.owner.email !== 'string'
  ) {
    return null;
  }
  if (!isRegistryAppStatus(value.status) || !Array.isArray(value.signing_keys)) {
    return null;
  }
  const signingKeys: RegistrySigningKey[] = [];
  for (const key of value.signing_keys) {
    if (!isRegistrySigningKey(key)) {
      return null;
    }
    signingKeys.push(key);
  }
  if (typeof value.created_at !== 'string' || typeof value.updated_at !== 'string') {
    return null;
  }
  const owner: RegistryAppRecord['owner'] = {
    name: value.owner.name,
    email: value.owner.email,
  };
  if (typeof value.owner.url === 'string') {
    owner.url = value.owner.url;
  }
  return {
    app_id: value.app_id,
    display_name: value.display_name,
    owner,
    status: value.status,
    signing_keys: signingKeys,
    created_at: value.created_at,
    updated_at: value.updated_at,
  };
}

export type LoadAppRecordFailureReason = 'not_found' | 'unavailable';

export type LoadAppRecordResult =
  { ok: true; record: RegistryAppRecord } | { ok: false; reason: LoadAppRecordFailureReason };

type CacheEntry = {
  record: RegistryAppRecord;
  etag: string | undefined;
  loadedAtMs: number;
};

export type ListRegistryAppIdsResult =
  { ok: true; appIds: string[] } | { ok: false; reason: 'unavailable' };

/**
 * Fetches `<base>/<app_id>.app.json` with per-app ETag and in-memory last-known-good cache.
 * On network error with no cache: fail closed (unavailable).
 */
export class AppRegistryService {
  private readonly cache = new Map<string, CacheEntry>();
  private appIdsCache:
    | {
        appIds: string[];
        loadedAtMs: number;
      }
    | undefined;

  constructor(
    private readonly options: {
      registryBaseUrl: string;
      pollIntervalMs: number;
      fetchTimeoutMs: number;
      fetchFn?: typeof fetch;
    }
  ) {}

  /**
   * Returns cached record if fresh enough; otherwise re-fetches with If-None-Match when possible.
   */
  async loadAppRecord(appId: string): Promise<LoadAppRecordResult> {
    const url = buildAppRegistryRecordUrl(this.options.registryBaseUrl, appId);
    const now = Date.now();
    const existing = this.cache.get(appId);
    const stale =
      existing === undefined || now - existing.loadedAtMs >= this.options.pollIntervalMs;

    if (existing !== undefined && !stale) {
      return { ok: true, record: existing.record };
    }

    try {
      const headers: Record<string, string> = {
        Accept: 'application/json',
      };
      if (existing?.etag !== undefined) {
        headers['If-None-Match'] = existing.etag;
      }

      const res = await fetchWithTimeout(url, {
        fetchFn: this.options.fetchFn,
        headers,
        method: 'GET',
        timeoutMs: this.options.fetchTimeoutMs,
      });

      if (res.status === 304 && existing !== undefined) {
        this.cache.set(appId, {
          ...existing,
          loadedAtMs: now,
        });
        return { ok: true, record: existing.record };
      }

      if (res.status === 404) {
        return { ok: false, reason: 'not_found' };
      }

      if (!res.ok) {
        if (existing !== undefined) {
          this.cache.set(appId, { ...existing, loadedAtMs: now });
          return { ok: true, record: existing.record };
        }
        return { ok: false, reason: 'unavailable' };
      }

      const text = await res.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        if (existing !== undefined) {
          return { ok: true, record: existing.record };
        }
        return { ok: false, reason: 'unavailable' };
      }

      const record = parseRegistryAppRecord(parsed, appId);
      if (record === null) {
        if (existing !== undefined) {
          return { ok: true, record: existing.record };
        }
        return { ok: false, reason: 'unavailable' };
      }

      const etag = res.headers.get('etag') ?? undefined;
      this.cache.set(appId, {
        record,
        etag,
        loadedAtMs: now,
      });
      this.addAppIdToCache(appId, now);
      return { ok: true, record };
    } catch {
      if (existing !== undefined) {
        return { ok: true, record: existing.record };
      }
      return { ok: false, reason: 'unavailable' };
    }
  }

  private addAppIdToCache(appId: string, nowMs: number): void {
    if (this.appIdsCache === undefined) {
      this.appIdsCache = { appIds: [appId], loadedAtMs: nowMs };
      return;
    }
    if (!this.appIdsCache.appIds.includes(appId)) {
      this.appIdsCache.appIds.push(appId);
      this.appIdsCache.appIds.sort((a, b) => a.localeCompare(b));
    }
    this.appIdsCache.loadedAtMs = nowMs;
  }

  private resolveGithubContentsUrl(): string | null {
    let parsed: URL;
    try {
      parsed = new URL(this.options.registryBaseUrl);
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

  async listRegistryAppIds(): Promise<ListRegistryAppIdsResult> {
    const now = Date.now();
    const existing = this.appIdsCache;
    const stale =
      existing === undefined || now - existing.loadedAtMs >= this.options.pollIntervalMs;
    if (!stale && existing !== undefined) {
      return { ok: true, appIds: [...existing.appIds] };
    }

    const githubContentsUrl = this.resolveGithubContentsUrl();
    if (githubContentsUrl === null) {
      if (existing !== undefined) {
        return { ok: true, appIds: [...existing.appIds] };
      }
      const fromLoadedRecords = [...this.cache.keys()].sort((a, b) => a.localeCompare(b));
      if (fromLoadedRecords.length > 0) {
        this.appIdsCache = { appIds: fromLoadedRecords, loadedAtMs: now };
        return { ok: true, appIds: fromLoadedRecords };
      }
      return { ok: false, reason: 'unavailable' };
    }

    try {
      const res = await fetchWithTimeout(githubContentsUrl, {
        fetchFn: this.options.fetchFn,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'metaboost-app-registry-client',
        },
        method: 'GET',
        timeoutMs: this.options.fetchTimeoutMs,
      });
      if (!res.ok) {
        if (existing !== undefined) {
          this.appIdsCache = { ...existing, loadedAtMs: now };
          return { ok: true, appIds: [...existing.appIds] };
        }
        return { ok: false, reason: 'unavailable' };
      }
      const parsed: unknown = await res.json();
      if (!Array.isArray(parsed)) {
        if (existing !== undefined) {
          return { ok: true, appIds: [...existing.appIds] };
        }
        return { ok: false, reason: 'unavailable' };
      }
      const appIds = parsed
        .map((entry) => {
          if (!isRecord(entry)) {
            return null;
          }
          const name = entry.name;
          if (typeof name !== 'string' || !name.endsWith('.app.json')) {
            return null;
          }
          return name.slice(0, -'.app.json'.length);
        })
        .filter((id): id is string => id !== null && id !== '')
        .sort((a, b) => a.localeCompare(b));
      this.appIdsCache = { appIds, loadedAtMs: now };
      return { ok: true, appIds };
    } catch {
      if (existing !== undefined) {
        return { ok: true, appIds: [...existing.appIds] };
      }
      return { ok: false, reason: 'unavailable' };
    }
  }

  async listRegistryAppRecords(): Promise<
    | {
        ok: true;
        records: RegistryAppRecord[];
      }
    | {
        ok: false;
        reason: 'unavailable';
      }
  > {
    const listed = await this.listRegistryAppIds();
    if (!listed.ok) {
      return listed;
    }
    const records = (
      await Promise.all(
        listed.appIds.map(async (appId) => {
          const loaded = await this.loadAppRecord(appId);
          return loaded.ok ? loaded.record : null;
        })
      )
    )
      .filter((record): record is RegistryAppRecord => record !== null)
      .sort((a, b) => a.display_name.localeCompare(b.display_name));
    return { ok: true, records };
  }
}
