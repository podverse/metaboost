import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchWithTimeout } from './fetchWithTimeout.js';

describe('fetchWithTimeout', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('returns the fetch response when the request finishes in time', async () => {
    const response = new Response('ok', { status: 200 });
    const fetchMock = vi.fn().mockResolvedValue(response);
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchWithTimeout('https://example.com/rates')).resolves.toBe(response);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('uses the provided fetch function', async () => {
    const response = new Response('ok', { status: 200 });
    const fetchFn = vi.fn().mockResolvedValue(response);

    await expect(fetchWithTimeout('https://example.com/rates', { fetchFn })).resolves.toBe(
      response
    );
    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it('aborts the request when the timeout elapses', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const pending = fetchWithTimeout('https://example.com/rates', { timeoutMs: 25 });
    const assertion = expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    await vi.advanceTimersByTimeAsync(25);
    await assertion;
  });
});
