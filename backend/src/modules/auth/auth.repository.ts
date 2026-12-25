import { prisma } from '../../config/prisma';
import { RoleName, UserStatus } from '@prisma/client';

export const authRepository = {
  findTenantBySlug(slug: string) {
    return prisma.tenant.findUnique({ where: { slug } });
  },

  findRole(name: RoleName) {
    return prisma.role.findUnique({ where: { name } });
  },

  findUserByEmail(tenantId: string, email: string) {
    return prisma.user.findUnique({
      where: { tenantId_email: { tenantId, email } },
      include: { role: true, doctor: { select: { id: true } }, patient: { select: { id: true } } },
    });
  },

  createUser(data: {
    tenantId: string;
    roleId: string;
    name: string;
    email: string;
    phone?: string;
    passwordHash: string;
    licenseId?: string;
    department?: string;
  }) {
    return prisma.user.create({
      data: { ...data, status: UserStatus.ACTIVE },
      include: { role: true },
    });
  },

  createSession(data: {
    tenantId: string;
    userId: string;
    refreshTokenHash: string;
    userAgent?: string;
    ip?: string;
    expiresAt: Date;
  }) {
    return prisma.session.create({ data });
  },

  findSession(id: string) {
    return prisma.session.findUnique({ where: { id } });
  },

  updateSessionToken(id: string, refreshTokenHash: string, expiresAt: Date) {
    return prisma.session.update({ where: { id }, data: { refreshTokenHash, expiresAt } });
  },

  revokeSession(id: string) {
    return prisma.session.update({ where: { id }, data: { revokedAt: new Date() } });
  },
};
