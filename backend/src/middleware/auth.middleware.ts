import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { ApiError } from '../utils/ApiError';
import { prisma } from '../config/prisma';
import { ROLE_PERMISSIONS } from '../config/permissions';

/**
 * Authentication middleware:
 * 1. Extract Bearer token
 * 2. Verify JWT
 * 3. Load user + role + permissions
 * 4. Verify session + user status
 * 5. Attach req.user
 */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.header('Authorization');
    if (!header || !header.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Missing authentication token');
    }
    const token = header.slice(7).trim();

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw ApiError.unauthorized('Invalid or expired token');
    }

    const session = await prisma.session.findUnique({ where: { id: payload.sessionId } });
    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw ApiError.unauthorized('Session expired or revoked');
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { role: true, doctor: { select: { id: true } }, patient: { select: { id: true } } },
    });

    if (!user) throw ApiError.unauthorized('User not found');
    if (user.status !== 'ACTIVE') throw ApiError.forbidden('User account is not active');

    req.user = {
      id: user.id,
      tenantId: user.tenantId,
      role: user.role.name,
      permissions: ROLE_PERMISSIONS[user.role.name] ?? [],
      sessionId: session.id,
      email: user.email,
      name: user.name,
      doctorId: user.doctor?.id ?? null,
      patientId: user.patient?.id ?? null,
    };
    req.tenantId = user.tenantId;
    next();
  } catch (err) {
    next(err);
  }
}
