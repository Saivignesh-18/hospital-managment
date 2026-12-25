import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authenticate } from '../../middleware/auth.middleware';
import { resolveTenant } from '../../middleware/tenant.middleware';
import { requirePermission } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import { limiters } from '../../middleware/rateLimit.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { paginated } from '../../utils/response';
import { paginationQuerySchema, toSkipTake } from '../../utils/pagination';
import { Prisma } from '@prisma/client';

const router = Router();
router.use(authenticate, resolveTenant);

const auditQuery = paginationQuerySchema.extend({
  action: z.string().max(100).optional(),
  userId: z.string().optional(),
});

// Tenant-scoped audit trail. Restricted to roles with audit:read (admins).
router.get(
  '/',
  limiters.read,
  requirePermission('audit:read'),
  validate({ query: auditQuery }),
  asyncHandler(async (req: Request, res: Response) => {
    const q = req.query as unknown as { page: number; pageSize: number; action?: string; userId?: string };
    const { skip, take } = toSkipTake(q.page, q.pageSize);
    const where: Prisma.AuditLogWhereInput = { tenantId: req.user!.tenantId };
    if (q.action) where.action = { contains: q.action, mode: 'insensitive' };
    if (q.userId) where.userId = q.userId;

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true, email: true } } },
      }),
      prisma.auditLog.count({ where }),
    ]);
    paginated(res, items, { page: q.page, pageSize: q.pageSize, total });
  }),
);

export default router;
