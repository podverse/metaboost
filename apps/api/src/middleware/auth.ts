import type { UserWithRelations } from '@metaboost/orm';

/**
 * Handlers mounted after requireAuth should always have req.user set; this guard
 * keeps TypeScript narrow and preserves a consistent 401 JSON shape if wiring changes.
 */
export function requireUser(
  req: { user?: UserWithRelations },
  res: {
    status: (code: number) => { json: (body: { message: string }) => unknown };
  }
): UserWithRelations | null {
  if (req.user === undefined) {
    res.status(401).json({ message: 'Authentication required' });
    return null;
  }
  return req.user;
}
