import { authRepository } from './auth.repository';
import { ApiError } from '../../utils/ApiError';
import { hashPassword, verifyPassword, sha256 } from '../../utils/password';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/jwt';
import { ROLE_PERMISSIONS } from '../../config/permissions';
import { RegisterInput, LoginInput } from './auth.schema';
import { RoleName } from '@prisma/client';
import { audit } from '../../utils/audit';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { enqueueEmail } from '../../queues';

interface RequestMeta {
  userAgent?: string;
  ip?: string;
  requestId?: string;
}

function refreshExpiryDate(): Date {
  // mirror JWT_REFRESH_EXPIRES (default 7d) for the DB session row
  const days = 7;
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function buildAuthResponse(user: {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  role: { name: RoleName };
}) {
  return {
    user: {
      id: user.id,
      tenantId: user.tenantId,
      name: user.name,
      email: user.email,
      role: user.role.name,
      permissions: ROLE_PERMISSIONS[user.role.name] ?? [],
    },
  };
}

export const authService = {
  async register(input: RegisterInput, meta: RequestMeta) {
    const tenant = await authRepository.findTenantBySlug(input.tenantSlug);
    if (!tenant || !tenant.isActive) throw ApiError.badRequest('Invalid hospital/tenant');

    const existing = await authRepository.findUserByEmail(tenant.id, input.email);
    if (existing) throw ApiError.conflict('An account with this email already exists');

    const roleName = input.role ?? RoleName.PATIENT;
    const role = await authRepository.findRole(roleName);
    if (!role) throw ApiError.badRequest('Invalid role');

    const passwordHash = await hashPassword(input.password);
    const user = await authRepository.createUser({
      tenantId: tenant.id,
      roleId: role.id,
      name: input.name,
      email: input.email,
      phone: input.phone,
      passwordHash,
    });

    audit({
      tenantId: tenant.id,
      userId: user.id,
      action: 'user.registered',
      resource: 'user',
      resourceId: user.id,
      requestId: meta.requestId,
      ip: meta.ip,
    });

    return this.issueTokens(user, meta);
  },

  async login(input: LoginInput, meta: RequestMeta) {
    const tenant = await authRepository.findTenantBySlug(input.tenantSlug);
    if (!tenant || !tenant.isActive) throw ApiError.unauthorized('Invalid credentials');

    const user = await authRepository.findUserByEmail(tenant.id, input.email);
    if (!user) {
      audit({ tenantId: tenant.id, action: 'auth.login_failed', requestId: meta.requestId, ip: meta.ip, metadata: { email: input.email } });
      throw ApiError.unauthorized('Invalid credentials');
    }

    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      audit({ tenantId: tenant.id, userId: user.id, action: 'auth.login_failed', requestId: meta.requestId, ip: meta.ip });
      throw ApiError.unauthorized('Invalid credentials');
    }

    if (user.status !== 'ACTIVE') throw ApiError.forbidden('Account is not active');

    audit({ tenantId: tenant.id, userId: user.id, action: 'auth.login', requestId: meta.requestId, ip: meta.ip });
    return this.issueTokens(user, meta);
  },

  async issueTokens(
    user: { id: string; tenantId: string; name: string; email: string; role: { name: RoleName } },
    meta: RequestMeta,
  ) {
    // create session first so tokens can carry sessionId
    const tempRefresh = 'pending';
    const session = await authRepository.createSession({
      tenantId: user.tenantId,
      userId: user.id,
      refreshTokenHash: sha256(tempRefresh),
      userAgent: meta.userAgent,
      ip: meta.ip,
      expiresAt: refreshExpiryDate(),
    });

    const accessToken = signAccessToken({
      sub: user.id,
      tenantId: user.tenantId,
      role: user.role.name,
      sessionId: session.id,
    });
    const refreshToken = signRefreshToken({
      sub: user.id,
      tenantId: user.tenantId,
      sessionId: session.id,
    });

    await authRepository.updateSessionToken(session.id, sha256(refreshToken), refreshExpiryDate());

    return {
      ...buildAuthResponse(user),
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: env.jwt.accessExpires,
    };
  },

  async refresh(refreshToken: string, meta: RequestMeta) {
    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw ApiError.unauthorized('Invalid refresh token');
    }

    const session = await authRepository.findSession(payload.sessionId);
    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw ApiError.unauthorized('Session expired or revoked');
    }
    if (session.refreshTokenHash !== sha256(refreshToken)) {
      // token reuse / mismatch -> revoke session defensively
      await authRepository.revokeSession(session.id);
      throw ApiError.unauthorized('Refresh token mismatch');
    }

    const fullUser = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { role: true },
    });
    if (!fullUser || fullUser.status !== 'ACTIVE') throw ApiError.unauthorized('User not available');

    // rotate refresh token
    const newAccess = signAccessToken({
      sub: fullUser.id,
      tenantId: fullUser.tenantId,
      role: fullUser.role.name,
      sessionId: session.id,
    });
    const newRefresh = signRefreshToken({
      sub: fullUser.id,
      tenantId: fullUser.tenantId,
      sessionId: session.id,
    });
    await authRepository.updateSessionToken(session.id, sha256(newRefresh), refreshExpiryDate());

    return {
      ...buildAuthResponse(fullUser),
      accessToken: newAccess,
      refreshToken: newRefresh,
      tokenType: 'Bearer',
      expiresIn: env.jwt.accessExpires,
    };
  },

  async forgotPassword(input: { tenantSlug: string; email: string }, meta: RequestMeta) {
    const tenant = await authRepository.findTenantBySlug(input.tenantSlug);
    if (tenant) {
      const user = await authRepository.findUserByEmail(tenant.id, input.email);
      if (user) {
        // No real mail service is configured, so we queue a simulated reset
        // email (the worker logs it). A production build would create a signed
        // reset token and email a reset link.
        await enqueueEmail({
          to: user.email,
          subject: 'Reset your Life Care password',
          body: 'We received a request to reset your password. Follow the link in the app to set a new one. If you did not request this, you can ignore this email.',
          tenantId: tenant.id,
        });
        audit({
          tenantId: tenant.id,
          userId: user.id,
          action: 'auth.forgot_password_requested',
          requestId: meta.requestId,
          ip: meta.ip,
        });
      }
    }
    // Always return a generic success so we never reveal which emails exist.
    return { success: true };
  },

  async logout(sessionId: string, meta: RequestMeta) {
    const session = await authRepository.findSession(sessionId);
    if (session && !session.revokedAt) {
      await authRepository.revokeSession(sessionId);
      audit({ tenantId: session.tenantId, userId: session.userId, action: 'auth.logout', requestId: meta.requestId, ip: meta.ip });
    }
    return { success: true };
  },
};
