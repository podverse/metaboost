import type { Request, Response } from 'express';

import { AUTH_MESSAGE_INVALID_CREDENTIALS, validatePassword } from '@metaboost/helpers';
import { getPasswordValidationMessages, resolveLocale } from '@metaboost/helpers-i18n';
import { ManagementRefreshTokenService, ManagementUserService } from '@metaboost/management-orm';

import { config } from '../config/index.js';
import { clearSessionCookies, setSessionCookies } from '../lib/auth/cookies.js';
import { comparePassword, hashPassword } from '../lib/auth/hash.js';
import { signManagementAccessToken } from '../lib/auth/jwt.js';
import { generateToken, hashToken } from '../lib/auth/refresh-token.js';
import { replaceManagementSession } from '../lib/auth/replaceSession.js';
import { managementUserToJson } from '../lib/managementUserToJson.js';
import { readOptionalString, readRequestBody } from '../lib/requestFields.js';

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

/**
 * Auth responses use managementUserToJson only. Never return req.managementUser or
 * user.credentials; passwordHash and raw tokens must not appear in any response.
 */
export async function login(req: Request, res: Response): Promise<void> {
  const loginBody = readRequestBody(req);
  const username = readOptionalString(loginBody, 'username');
  const password = readOptionalString(loginBody, 'password');
  if (username === undefined || password === undefined) {
    res.status(400).json({ message: 'Username and password required' });
    return;
  }

  const user = await ManagementUserService.findByUsername(username);
  if (user === null) {
    res.status(401).json({ message: AUTH_MESSAGE_INVALID_CREDENTIALS });
    return;
  }

  const ok = await comparePassword(password, user.credentials.passwordHash);
  if (!ok) {
    res.status(401).json({ message: AUTH_MESSAGE_INVALID_CREDENTIALS });
    return;
  }

  const jwtSecret = config.jwtSecret;
  const accessToken = signManagementAccessToken(user, jwtSecret, config.accessTokenExpiration);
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
  res.status(200).json({ user: managementUserToJson(user) });
}

export function logout(req: Request, res: Response): void {
  const refreshRaw = req.cookies?.[config.refreshCookieName];
  if (typeof refreshRaw === 'string' && refreshRaw !== '') {
    const refreshHash = hashToken(refreshRaw);
    void ManagementRefreshTokenService.revokeByTokenHash(refreshHash);
  }
  clearSessionCookies(res, getCookieOptions());
  res.status(204).send();
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const refreshRaw = req.cookies?.[config.refreshCookieName];
  if (typeof refreshRaw !== 'string' || refreshRaw === '') {
    clearSessionCookies(res, getCookieOptions());
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  const refreshHash = hashToken(refreshRaw);
  const user = await ManagementRefreshTokenService.consumeToken(refreshHash);
  if (user === null) {
    clearSessionCookies(res, getCookieOptions());
    res.status(401).json({ message: 'Invalid or expired session' });
    return;
  }
  const jwtSecret = config.jwtSecret;
  const accessToken = signManagementAccessToken(user, jwtSecret, config.accessTokenExpiration);
  const newRefreshRaw = generateToken();
  const newRefreshHash = hashToken(newRefreshRaw);
  const refreshExpiresAt = new Date(Date.now() + config.refreshTokenExpiration * 1000);
  await ManagementRefreshTokenService.createToken(
    user.id,
    newRefreshHash,
    refreshExpiresAt,
    user.credentials.authGeneration
  );

  setSessionCookies(res, accessToken, newRefreshRaw, getCookieOptions());
  res.status(200).json({ user: managementUserToJson(user) });
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  const user = req.managementUser;
  if (user === undefined) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  const changeBody = readRequestBody(req);
  const currentPassword = readOptionalString(changeBody, 'currentPassword');
  const newPassword = readOptionalString(changeBody, 'newPassword');
  if (currentPassword === undefined || newPassword === undefined) {
    res.status(400).json({ message: 'Current password and new password required' });
    return;
  }
  const locale = resolveLocale(req.get('Accept-Language'));
  const passwordCheck = validatePassword(newPassword, getPasswordValidationMessages(locale));
  if (!passwordCheck.valid) {
    res.status(400).json({ message: passwordCheck.message });
    return;
  }
  const ok = await comparePassword(currentPassword, user.credentials.passwordHash);
  if (!ok) {
    res.status(401).json({ message: 'Current password is incorrect' });
    return;
  }
  const hashed = await hashPassword(newPassword);
  const authGeneration = await ManagementUserService.updatePassword(user.id, hashed);
  user.credentials.authGeneration = authGeneration;
  await replaceManagementSession(res, user);
  res.status(204).send();
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  const user = req.managementUser;
  if (user === undefined) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  const displayName = readOptionalString(readRequestBody(req), 'displayName');
  if (displayName === undefined || typeof displayName !== 'string') {
    res.status(400).json({ message: 'Display name required' });
    return;
  }
  const trimmed = displayName.trim();
  if (trimmed === '') {
    res.status(400).json({ message: 'Display name cannot be empty' });
    return;
  }
  await ManagementUserService.updateDisplayName(user.id, trimmed);
  const updated = await ManagementUserService.findById(user.id);
  if (updated !== null) {
    res.status(200).json({ user: managementUserToJson(updated) });
  } else {
    res.status(500).json({ message: 'Failed to load updated profile' });
  }
}

export function me(req: Request, res: Response): void {
  const user = req.managementUser;
  if (user === undefined) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  res.status(200).json({ user: managementUserToJson(user) });
}
