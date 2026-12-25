import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

export interface AccessTokenPayload {
  sub: string; // userId
  tenantId: string;
  role: string;
  sessionId: string;
}

export interface RefreshTokenPayload {
  sub: string;
  tenantId: string;
  sessionId: string;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.jwt.accessSecret, {
    expiresIn: env.jwt.accessExpires,
  } as SignOptions);
}

export function signRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, env.jwt.refreshSecret, {
    expiresIn: env.jwt.refreshExpires,
  } as SignOptions);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.jwt.accessSecret) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, env.jwt.refreshSecret) as RefreshTokenPayload;
}

// Short-lived password-reset token.
export function signResetToken(userId: string): string {
  return jwt.sign({ sub: userId, type: 'reset' }, env.jwt.accessSecret, { expiresIn: '30m' });
}

export function verifyResetToken(token: string): { sub: string; type: string } {
  return jwt.verify(token, env.jwt.accessSecret) as { sub: string; type: string };
}
