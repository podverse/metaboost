import type { Response } from 'express';

import type { ManagementUser } from '@metaboost/management-orm';
import { ManagementRefreshTokenService } from '@metaboost/management-orm';

import { config } from '../../config/index.js';
import { setSessionCookies } from './cookies.js';
import { signManagementAccessToken } from './jwt.js';
import { generateToken, hashToken } from './refresh-token.js';

function getCookieOptions() {
  return {
    sessionCookieName: config.sessionCookieName,
    refreshCookieName: config.refreshCookieName,
    cookieSecure: config.cookieSecure,
    cookieSameSite: config.cookieSameSite,
    cookieDomain: config.cookieDomain,
    accessExpiration: config.accessTokenExpiration,
    refreshExpiration: config.refreshTokenExpiration,
  };
}

/** Ends the account's refresh tokens and sets a new access token and refresh cookie. */
export async function replaceManagementSession(res: Response, user: ManagementUser): Promise<void> {
  await ManagementRefreshTokenService.revokeAllForUser(user.id);
  const accessToken = signManagementAccessToken(
    user,
    config.jwtSecret,
    config.accessTokenExpiration
  );
  const refreshRaw = generateToken();
  const refreshHash = hashToken(refreshRaw);
  const refreshExpiresAt = new Date(Date.now() + config.refreshTokenExpiration * 1000);
  await ManagementRefreshTokenService.createToken(
    user.id,
    refreshHash,
    refreshExpiresAt,
    user.credentials.authGeneration
  );
  setSessionCookies(res, accessToken, refreshRaw, getCookieOptions());
}
