export function recordFromUnknown(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }
  const record: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    record[key] = entry;
  }
  return record;
}

export function parseCookieValue(value: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(value);
    return recordFromUnknown(parsed);
  } catch {
    return null;
  }
}
