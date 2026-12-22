import type { BearerToken } from './types/request-types.js';

/**
 * Shared request helper. All API request modules use this for consistent
 * behavior (base URL, auth header, JSON, error shape).
 */
export type ApiError = {
  status: number;
  message: string;
  /** Present when status is 429; seconds until the client can retry. */
  retryAfterSeconds?: number;
};

export type ApiResponse<T = unknown> =
  | { ok: true; status: number; data?: T; headers: Headers }
  | { ok: false; status: number; error: ApiError; headers: Headers };

export type RequestOptions = RequestInit & {
  token?: BearerToken;
  /** When set, sent as Accept-Language so the API can localize responses (e.g. emails, password validation). */
  locale?: string;
};

export function cookieHeaderToHeaders(
  cookieHeader: string | undefined
): { headers: { Cookie: string } } | object {
  return cookieHeader !== undefined && cookieHeader !== ''
    ? { headers: { Cookie: cookieHeader } }
    : {};
}

export function managementAuthOptions(
  token?: string | null,
  cookieHeader?: string
): RequestOptions {
  return {
    token: token ?? undefined,
    cache: 'no-store',
    ...cookieHeaderToHeaders(cookieHeader),
  };
}

export function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function mapOkData<T>(
  res: ApiResponse,
  parse: (value: unknown) => T | undefined
): ApiResponse<T> {
  if (!res.ok) {
    return res;
  }
  return {
    ok: true,
    status: res.status,
    data: parse(res.data),
    headers: res.headers,
  };
}

function readErrorMessage(data: unknown, fallback: string): string {
  if (isObjectRecord(data) && typeof data.message === 'string') {
    return data.message;
  }
  return fallback;
}

function readRetryAfterSeconds(data: unknown): number | undefined {
  if (
    isObjectRecord(data) &&
    typeof data.retryAfterSeconds === 'number' &&
    data.retryAfterSeconds > 0
  ) {
    return data.retryAfterSeconds;
  }
  return undefined;
}

export async function request(
  baseUrl: string,
  path: string,
  options: RequestOptions = {}
): Promise<ApiResponse> {
  const { token, locale, ...init } = options;
  const trimmedBase = baseUrl.replace(/\/$/, '');
  const pathPart = path.startsWith('/') ? path : `/${path}`;
  const url = path.startsWith('http') ? path : `${trimmedBase}${pathPart}`;
  const headers = new Headers(init.headers);
  if (token !== undefined && token !== null && token !== '') {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (locale !== undefined && locale !== null && locale !== '') {
    headers.set('Accept-Language', locale);
  }
  if (init.body !== undefined && typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...init,
    headers,
    credentials: init.credentials ?? 'include',
  });
  let data: unknown;
  const contentType = res.headers.get('Content-Type');
  if (contentType?.includes('application/json')) {
    try {
      data = await res.json();
    } catch {
      data = undefined;
    }
  } else {
    data = undefined;
  }

  if (!res.ok) {
    const message = readErrorMessage(data, res.statusText || 'Request failed');
    const error: ApiError = { status: res.status, message };
    if (res.status === 429) {
      // retryAfterSeconds is in the JSON body — the single source of truth for how long
      // until the client can retry. Browser fetch can always read the body regardless of
      // CORS header-exposure rules (unlike the Retry-After header).
      const retryAfterSeconds = readRetryAfterSeconds(data);
      if (retryAfterSeconds !== undefined) {
        error.retryAfterSeconds = retryAfterSeconds;
      }
    }
    return { ok: false, status: res.status, error, headers: res.headers };
  }

  return { ok: true, status: res.status, data, headers: res.headers };
}
