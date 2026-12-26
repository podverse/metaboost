/**
 * SSRF-aware RSS feed HTTP fetch: DNS/IP allow policy, manual redirect validation,
 * response size cap, and optional structured logging on block.
 */
import { lookup as dnsLookup } from 'node:dns';
import dns from 'node:dns/promises';
import https from 'node:https';
import type { LookupFunction } from 'node:net';
import net from 'node:net';

import { MinimalRssParserError } from '@metaboost/rss-parser';

import { config } from '../config/index.js';
import { assertRssOutboundFetchEnabled } from './rss-outbound.js';

export const RSS_FETCH_TIMEOUT_MS = 10000;

/** Maximum HTTP redirects while fetching an RSS feed (each hop re-validates destination). */
export const RSS_FETCH_MAX_REDIRECTS = 5;

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

function logRssOutboundBlocked(reason: string, detail: Record<string, string>): void {
  console.warn(`[rss-fetch] blocked: ${reason}`, detail);
}

/**
 * IPv4/IPv6 ranges that must not be used for user-influenced RSS outbound fetches.
 */
const rssBlockedDestinations = new net.BlockList();
rssBlockedDestinations.addSubnet('0.0.0.0', 8, 'ipv4');
rssBlockedDestinations.addSubnet('10.0.0.0', 8, 'ipv4');
rssBlockedDestinations.addSubnet('127.0.0.0', 8, 'ipv4');
rssBlockedDestinations.addSubnet('169.254.0.0', 16, 'ipv4');
rssBlockedDestinations.addSubnet('172.16.0.0', 12, 'ipv4');
rssBlockedDestinations.addSubnet('192.168.0.0', 16, 'ipv4');
rssBlockedDestinations.addSubnet('100.64.0.0', 10, 'ipv4');
rssBlockedDestinations.addSubnet('224.0.0.0', 4, 'ipv4');
rssBlockedDestinations.addSubnet('192.0.0.0', 24, 'ipv4');
rssBlockedDestinations.addSubnet('198.18.0.0', 15, 'ipv4');
rssBlockedDestinations.addSubnet('240.0.0.0', 4, 'ipv4');

rssBlockedDestinations.addSubnet('::', 128, 'ipv6');
rssBlockedDestinations.addSubnet('::1', 128, 'ipv6');
rssBlockedDestinations.addSubnet('fe80::', 10, 'ipv6');
rssBlockedDestinations.addSubnet('fc00::', 7, 'ipv6');
rssBlockedDestinations.addSubnet('ff00::', 8, 'ipv6');

/** Expands an IPv6 literal to eight 16-bit words, or null when it does not parse. */
function ipv6Words(ip: string): number[] | null {
  let text = ip.split('%')[0] ?? '';
  const lastColon = text.lastIndexOf(':');
  const tail = text.slice(lastColon + 1);
  if (tail.includes('.')) {
    if (!net.isIPv4(tail)) return null;
    const octets = tail.split('.').map(Number);
    const [a = 0, b = 0, c = 0, d = 0] = octets;
    text = `${text.slice(0, lastColon + 1)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const halves = text.split('::');
  if (halves.length > 2) return null;
  const parseGroup = (group: string): string[] => (group === '' ? [] : group.split(':'));
  const head = parseGroup(halves[0] ?? '');
  const rest = halves.length === 2 ? parseGroup(halves[1] ?? '') : [];
  const fill = halves.length === 2 ? 8 - head.length - rest.length : 0;
  if (fill < 0 || (halves.length === 1 && head.length !== 8)) return null;
  const groups = [...head, ...Array<string>(fill).fill('0'), ...rest];
  const words: number[] = [];
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/i.test(group)) return null;
    words.push(parseInt(group, 16));
  }
  return words.length === 8 ? words : null;
}

function ipv4FromWords(high: number, low: number): string {
  return [high >> 8, high & 0xff, low >> 8, low & 0xff].join('.');
}

/**
 * IPv4 address carried inside an IPv4-mapped, IPv4-compatible, NAT64 (64:ff9b::/96), or 6to4
 * address. The prefixes stay usable: DNS64 networks return NAT64 addresses for public hosts.
 */
function embeddedIpv4(ip: string): string | null {
  const w = ipv6Words(ip);
  if (w === null) return null;
  const [w0, w1, w2, w3, w4, w5, w6 = 0, w7 = 0] = w;
  if (w0 === 0 && w1 === 0 && w2 === 0 && w3 === 0 && w4 === 0 && (w5 === 0 || w5 === 0xffff)) {
    return ipv4FromWords(w6, w7);
  }
  if (w0 === 0x64 && w1 === 0xff9b && w2 === 0 && w3 === 0 && w4 === 0 && w5 === 0) {
    return ipv4FromWords(w6, w7);
  }
  if (w0 === 0x2002) {
    return ipv4FromWords(w1 ?? 0, w2 ?? 0);
  }
  return null;
}

function isBlockedIp(ip: string): boolean {
  const kind = net.isIP(ip);
  if (kind === 0) {
    return true;
  }
  try {
    if (kind === 4) {
      return rssBlockedDestinations.check(ip, 'ipv4');
    }
    if (rssBlockedDestinations.check(ip, 'ipv6')) {
      return true;
    }
    const inner = embeddedIpv4(ip);
    return inner !== null && rssBlockedDestinations.check(inner, 'ipv4');
  } catch {
    return true;
  }
}

/** URL hostnames keep IPv6 literals in brackets; net.isIP needs the bare address. */
function urlHostWithoutBrackets(url: URL): string {
  const host = url.hostname;
  return host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
}

export function isRssLoopbackAllowed(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.METABOOST_E2E_RSS_ALLOW_LOOPBACK === '1') {
    return true;
  }
  return env.NODE_ENV !== 'production' && env.API_RSS_ALLOW_LOOPBACK === 'true';
}

function blockError(message: string): MinimalRssParserError {
  return new MinimalRssParserError({
    code: 'invalid_input',
    message,
  });
}

async function resolveHostnameIps(hostname: string): Promise<string[]> {
  const ipv4 = await dns.resolve4(hostname).catch((err: NodeJS.ErrnoException) => {
    if (err.code === 'ENOTFOUND' || err.code === 'ENODATA') return [];
    throw err;
  });
  const ipv6 = await dns.resolve6(hostname).catch((err: NodeJS.ErrnoException) => {
    if (err.code === 'ENOTFOUND' || err.code === 'ENODATA') return [];
    throw err;
  });
  return [...ipv4, ...ipv6];
}

/**
 * Throws if the URL must not be fetched (private metadata, loopback, RFC1918, SSRF sinks).
 */
export async function assertSafeRssDestination(url: URL): Promise<void> {
  if (url.username !== '' || url.password !== '') {
    logRssOutboundBlocked('credentials_in_url', { url: url.href });
    throw blockError('RSS feed URL must not include credentials.');
  }

  const scheme = url.protocol.toLowerCase();
  if (scheme !== 'http:' && scheme !== 'https:') {
    throw blockError('RSS feed URL must use http or https.');
  }

  const hostname = urlHostWithoutBrackets(url);
  if (hostname === '') {
    throw blockError('RSS feed URL is missing a hostname.');
  }

  /**
   * Web E2E: Playwright serves RSS fixtures at http://localhost:<web>/e2e/rss/... . Local development:
   * org-dev-env serves feeds on localhost and sets API_RSS_ALLOW_LOOPBACK=true in the host API env.
   * Production must never set either; API_RSS_ALLOW_LOOPBACK is also ignored when NODE_ENV is
   * production.
   */
  if (isRssLoopbackAllowed()) {
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
      return;
    }
  }

  const literalIpKind = net.isIP(hostname);
  if (literalIpKind !== 0) {
    if (isBlockedIp(hostname)) {
      logRssOutboundBlocked('blocked_literal_ip', { hostname });
      throw blockError('RSS feed hostname resolves to a blocked network address.');
    }
    return;
  }

  let ips: string[];
  try {
    ips = await resolveHostnameIps(hostname);
  } catch {
    throw blockError('RSS feed hostname could not be resolved.');
  }

  if (ips.length === 0) {
    throw blockError('RSS feed hostname could not be resolved.');
  }

  for (const ip of ips) {
    if (isBlockedIp(ip)) {
      logRssOutboundBlocked('blocked_resolved_ip', { hostname, ip });
      throw blockError('RSS feed hostname resolves to a blocked network address.');
    }
  }
}

export class PublicEndpointUrlError extends Error {
  constructor() {
    super('Endpoint URL is not allowed');
    this.name = 'PublicEndpointUrlError';
  }
}

/**
 * Rejects a Web Push endpoint that is not HTTPS on a public address.
 * Loopback exceptions used for RSS fixtures do not apply.
 */
export async function assertPublicHttpsUrl(rawUrl: string): Promise<void> {
  if (rawUrl.includes('\\') || rawUrl.includes('\0')) {
    throw new PublicEndpointUrlError();
  }
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new PublicEndpointUrlError();
  }
  if (url.username !== '' || url.password !== '') {
    throw new PublicEndpointUrlError();
  }
  if (url.protocol !== 'https:') {
    throw new PublicEndpointUrlError();
  }
  const hostname = urlHostWithoutBrackets(url);
  if (hostname === '') {
    throw new PublicEndpointUrlError();
  }
  const literalIpKind = net.isIP(hostname);
  if (literalIpKind !== 0) {
    if (isBlockedIp(hostname)) {
      throw new PublicEndpointUrlError();
    }
    return;
  }
  let ips: string[];
  try {
    ips = await resolveHostnameIps(hostname);
  } catch {
    throw new PublicEndpointUrlError();
  }
  if (ips.length === 0) {
    throw new PublicEndpointUrlError();
  }
  for (const ip of ips) {
    if (isBlockedIp(ip)) {
      throw new PublicEndpointUrlError();
    }
  }
}

/**
 * Socket lookup that fails when any resolved address is blocked, so the address connected to is
 * the address that was checked. Literal IP hosts skip lookup; assertPublicHttpsUrl covers them.
 */
const publicOnlyLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err !== null) {
      callback(err, '', 0);
      return;
    }
    const first = addresses[0];
    if (first === undefined || addresses.some((entry) => isBlockedIp(entry.address))) {
      callback(new PublicEndpointUrlError(), '', 0);
      return;
    }
    if (options.all === true) {
      callback(null, addresses);
      return;
    }
    callback(null, first.address, first.family);
  });
};

/** HTTPS agent for Web Push sends. Connections only reach public addresses. */
export const publicOnlyHttpsAgent = new https.Agent({ lookup: publicOnlyLookup });

async function drainResponseBody(res: Response): Promise<void> {
  if (res.body !== null) {
    await res.body.cancel();
  }
}

/**
 * Reads UTF-8 text up to maxBytes (inclusive limit on raw byte length read from the wire).
 */
export async function readLimitedResponseBodyAsText(
  response: Response,
  maxBytes: number
): Promise<string> {
  const body = response.body;
  if (body === null) {
    return '';
  }
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value !== undefined) {
        total += value.byteLength;
        if (total > maxBytes) {
          logRssOutboundBlocked('response_too_large', { maxBytes: String(maxBytes) });
          await reader.cancel();
          throw blockError(`RSS feed response is too large (limit ${maxBytes} bytes).`);
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }
  const merged = Buffer.concat(chunks.map((c) => Buffer.from(c)));
  return merged.toString('utf8');
}

export type FetchRssFeedTextOptions = {
  signal: AbortSignal;
  maxBytes: number;
  userAgent: string;
};

/**
 * Fetches RSS/XML over HTTP(S) with redirect: manual, validating each hop and enforcing a body size cap.
 */
export async function fetchRssFeedText(
  initialUrl: string,
  options: FetchRssFeedTextOptions
): Promise<string> {
  assertRssOutboundFetchEnabled();

  let currentUrl = initialUrl;

  for (let redirects = 0; redirects <= RSS_FETCH_MAX_REDIRECTS; redirects += 1) {
    let parsed: URL;
    try {
      parsed = new URL(currentUrl);
    } catch {
      throw blockError('RSS feed URL is not a valid URL.');
    }

    await assertSafeRssDestination(parsed);

    const res = await fetch(currentUrl, {
      method: 'GET',
      signal: options.signal,
      redirect: 'manual',
      headers: {
        Accept: 'application/rss+xml, application/xml, text/xml, */*',
        'User-Agent': options.userAgent,
      },
    });

    if (REDIRECT_STATUSES.has(res.status)) {
      const location = res.headers.get('location');
      await drainResponseBody(res);
      if (location === null || location.trim() === '') {
        throw blockError(`RSS feed redirect (${res.status}) is missing a Location header.`);
      }
      currentUrl = new URL(location, res.url || currentUrl).href;
      continue;
    }

    if (!res.ok) {
      await drainResponseBody(res);
      throw new MinimalRssParserError({
        code: 'invalid_input',
        message: `Feed URL returned HTTP ${res.status}.`,
      });
    }

    return await readLimitedResponseBodyAsText(res, options.maxBytes);
  }

  logRssOutboundBlocked('too_many_redirects', { maxRedirects: String(RSS_FETCH_MAX_REDIRECTS) });
  throw blockError(`RSS feed fetch exceeded redirect limit (${RSS_FETCH_MAX_REDIRECTS}).`);
}

/**
 * High-level helper used by RSS sync and bucket creation: timeout + config-driven body limit + User-Agent.
 */
export async function fetchRssFeedXmlWithTimeout(
  rssFeedUrl: string,
  timeoutMs = RSS_FETCH_TIMEOUT_MS
): Promise<string> {
  const abortController = new AbortController();
  const timer = setTimeout(() => abortController.abort(), timeoutMs);
  try {
    return await fetchRssFeedText(rssFeedUrl, {
      signal: abortController.signal,
      maxBytes: config.rssFeedMaxBodyBytes,
      userAgent: config.userAgent,
    });
  } catch (error) {
    if (error instanceof MinimalRssParserError) {
      throw error;
    }
    throw new MinimalRssParserError({
      code: 'invalid_input',
      message: 'Failed to fetch RSS feed URL.',
      details: error,
    });
  } finally {
    clearTimeout(timer);
  }
}
