export type FetchWithTimeoutOptions = {
  body?: string;
  fetchFn?: typeof fetch;
  headers?: Record<string, string>;
  method?: string;
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 15_000;

/**
 * Fetches a URL and aborts when the timeout elapses.
 * Server outbound calls to a third party go through this helper.
 */
export async function fetchWithTimeout(
  url: string,
  options?: FetchWithTimeoutOptions
): Promise<Response> {
  const timeoutMs =
    options?.timeoutMs !== undefined && options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const fetchImpl = options?.fetchFn ?? fetch;
    return await fetchImpl(url, {
      body: options?.body,
      headers: options?.headers,
      method: options?.method,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}
