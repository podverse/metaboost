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

export function readNestedBodyRecord(
  body: unknown,
  parent: string,
  key: string
): Record<string, unknown> | undefined {
  const nested = readBodyRecord(body)[parent];
  if (!isRecord(nested)) {
    return undefined;
  }
  const value = nested[key];
  return isRecord(value) ? value : undefined;
}
