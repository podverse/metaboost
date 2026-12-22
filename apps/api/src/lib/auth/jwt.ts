import jwt, { type SignOptions } from 'jsonwebtoken';

import { isValidNanoIdV2IdText } from '@metaboost/helpers';
import type { UserWithRelations } from '@metaboost/orm';

export interface JwtPayload {
  sub: string;
  /** Public stable id; must match `User.idText` (nano_id_v2; 9–15 chars). */
  id_text: string;
  email?: string | null;
  username?: string | null;
  /** Matches `user_credentials.auth_generation`. A token without this claim is generation 0. */
  ver: number;
}

export function authGenerationFromStored(value: unknown): number {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
    return value;
  }
  if (typeof value === 'string' && /^[0-9]+$/.test(value)) {
    const parsed = Number(value);
    if (Number.isSafeInteger(parsed)) {
      return parsed;
    }
  }
  return 0;
}

function baseClaims(user: UserWithRelations): Record<string, unknown> {
  return {
    sub: user.id,
    id_text: user.idText,
    email: user.credentials.email ?? null,
    username: user.credentials.username ?? null,
    ver: authGenerationFromStored(user.credentials.authGeneration),
  };
}

function readOptionalClaimString(decoded: object, key: string): string | null | undefined {
  const value = Reflect.get(decoded, key);
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return null;
  }
  return typeof value === 'string' ? value : undefined;
}

/** Sign a JWT. Caller must pass expiration from config (e.g. config.accessTokenExpiration). */
export function signToken(user: UserWithRelations, secret: string, expiration: number): string {
  const options: SignOptions = { expiresIn: expiration };
  return jwt.sign(baseClaims(user), secret, options);
}

/** Short-lived access token for cookie/Bearer auth. Expiry in seconds (from config.accessTokenExpiration). */
export function signAccessToken(
  user: UserWithRelations,
  secret: string,
  expiration: number
): string {
  const options: SignOptions = { expiresIn: expiration };
  return jwt.sign(baseClaims(user), secret, options);
}

export function verifyToken(token: string, secret: string): JwtPayload | null {
  try {
    const decoded: unknown = jwt.verify(token, secret);
    if (decoded === null || typeof decoded !== 'object') {
      return null;
    }
    const sub = Reflect.get(decoded, 'sub');
    const idText = Reflect.get(decoded, 'id_text');
    if (typeof sub !== 'string' || typeof idText !== 'string' || !isValidNanoIdV2IdText(idText)) {
      return null;
    }
    return {
      sub,
      id_text: idText,
      email: readOptionalClaimString(decoded, 'email'),
      username: readOptionalClaimString(decoded, 'username'),
      ver: authGenerationFromStored(Reflect.get(decoded, 'ver')),
    };
  } catch {
    return null;
  }
}
