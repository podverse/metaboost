import jwt, { type SignOptions } from 'jsonwebtoken';

import { isValidManagementJwtIdText } from '@metaboost/helpers';
import type { ManagementUser } from '@metaboost/management-orm';

/**
 * JWT payload: `sub` loads the user; `id_text` must match `ManagementUserCredentials.username` (Podverse-alignment: bind session to id + id_text).
 * isSuperAdmin comes from the loaded user, not the token.
 */
export interface ManagementJwtPayload {
  sub: string;
  id_text: string;
  /** Matches `management_user_credentials.auth_generation`. A token without this claim is generation 0. */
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

function claimsPayload(user: ManagementUser): Record<string, unknown> {
  return {
    sub: user.id,
    id_text: user.credentials.username,
    ver: authGenerationFromStored(user.credentials.authGeneration),
  };
}

/** Sign a JWT. Caller must pass expiresIn (seconds or string e.g. "7d"). */
export function signManagementToken(
  user: ManagementUser,
  secret: string,
  expiresIn: number | string
): string {
  const options = { expiresIn } as SignOptions;
  return jwt.sign(claimsPayload(user) as jwt.JwtPayload, secret, options);
}

export function verifyManagementToken(token: string, secret: string): ManagementJwtPayload | null {
  try {
    const decoded = jwt.verify(token, secret) as ManagementJwtPayload;
    if (
      decoded === null ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.id_text !== 'string' ||
      !isValidManagementJwtIdText(decoded.id_text)
    ) {
      return null;
    }
    return {
      sub: decoded.sub,
      id_text: decoded.id_text,
      ver: authGenerationFromStored(Reflect.get(decoded, 'ver')),
    };
  } catch {
    return null;
  }
}

/** Short-lived access token for cookie/Bearer auth. Expiry in seconds (from config.accessTokenExpiration). */
export function signManagementAccessToken(
  user: ManagementUser,
  secret: string,
  expiration: number
): string {
  const options = { expiresIn: expiration } as SignOptions;
  return jwt.sign(claimsPayload(user) as jwt.JwtPayload, secret, options);
}
