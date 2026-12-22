import { isRecord } from '../../lib/requestFields.js';

export function readBodyRecord(body: unknown): Record<string, unknown> {
  return isRecord(body) ? body : {};
}

export function readBodyString(body: unknown, key: string): string {
  const value = readBodyRecord(body)[key];
  return typeof value === 'string' ? value : '';
}

export function readNestedBodyString(body: unknown, parent: string, key: string): string {
  const nested = readBodyRecord(body)[parent];
  if (!isRecord(nested)) {
    return '';
  }
  const value = nested[key];
  return typeof value === 'string' ? value : '';
}

export function readBodyRecordArray(body: unknown, key: string): Record<string, unknown>[] {
  const value = readBodyRecord(body)[key];
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(isRecord);
}

export function readMessageBodies(body: unknown): Array<string | null> {
  return readBodyRecordArray(body, 'messages').map((message) => {
    const value = message.body;
    if (value === null) {
      return null;
    }
    return typeof value === 'string' ? value : null;
  });
}

export function readQueryRows(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(isRecord);
}

export type SourceBucketRef = {
  idText: string;
  name: string;
  type: string;
};

export function readSourceBucketContext(message: Record<string, unknown>): {
  bucket: SourceBucketRef;
  parentBucket: SourceBucketRef | null;
} | null {
  const context = message.sourceBucketContext;
  if (!isRecord(context)) {
    return null;
  }
  const bucket = readSourceBucketRef(context.bucket);
  if (bucket === null) {
    return null;
  }
  if (context.parentBucket === null || context.parentBucket === undefined) {
    return { bucket, parentBucket: null };
  }
  const parentBucket = readSourceBucketRef(context.parentBucket);
  return { bucket, parentBucket };
}

function readSourceBucketRef(value: unknown): SourceBucketRef | null {
  if (!isRecord(value)) {
    return null;
  }
  const idText = value.idText;
  const name = value.name;
  const type = value.type;
  if (typeof idText !== 'string' || typeof name !== 'string' || typeof type !== 'string') {
    return null;
  }
  return { idText, name, type };
}

export function readSetCookieCall(call: unknown): { name: string; cookies: string[] } {
  if (!Array.isArray(call)) {
    return { name: '', cookies: [] };
  }
  const name = typeof call[0] === 'string' ? call[0] : '';
  const cookiesUnknown: unknown = call[1];
  const cookies: string[] = [];
  if (Array.isArray(cookiesUnknown)) {
    for (const cookie of cookiesUnknown) {
      if (typeof cookie === 'string') {
        cookies.push(cookie);
      }
    }
  }
  return { name, cookies };
}
