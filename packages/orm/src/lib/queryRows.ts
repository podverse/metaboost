export function queryResultRows(result: unknown): unknown[] {
  return Array.isArray(result) ? result : [];
}

export function readQueryField(row: unknown, key: string): unknown {
  if (typeof row !== 'object' || row === null) {
    return undefined;
  }
  return Reflect.get(row, key);
}

export function readQueryString(row: unknown, key: string): string | undefined {
  const value = readQueryField(row, key);
  return typeof value === 'string' ? value : undefined;
}

export function readQueryNumber(row: unknown, key: string): number | undefined {
  const value = readQueryField(row, key);
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const numeric = Number(value);
    if (Number.isFinite(numeric)) {
      return numeric;
    }
  }
  return undefined;
}

export function readQueryDate(row: unknown, key: string): Date | undefined {
  const value = readQueryField(row, key);
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return undefined;
}

export function readQueryDateOrNull(row: unknown, key: string): Date | null | undefined {
  const value = readQueryField(row, key);
  if (value === null) {
    return null;
  }
  return readQueryDate(row, key);
}

export function readQueryStringOrNull(row: unknown, key: string): string | null | undefined {
  const value = readQueryField(row, key);
  if (value === null) {
    return null;
  }
  return typeof value === 'string' ? value : undefined;
}

export function readQueryNumberOrNull(row: unknown, key: string): number | null | undefined {
  const value = readQueryField(row, key);
  if (value === null) {
    return null;
  }
  return readQueryNumber(row, key);
}
