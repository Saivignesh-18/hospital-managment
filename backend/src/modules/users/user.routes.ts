import { Router, Request, Response } from 'express';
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

// Staff = tenant users. Read-only listing (passwordHash never selected).
router.get(
  '/',
  limiters.read,
  requirePermission('users:read'),
  validate({ query: paginationQuerySchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const q = req.query as unknown as { page: number; pageSize: number; search?: string };
    const { skip, take } = toSkipTake(q.page, q.pageSize);
    const where: Prisma.UserWhereInput = { tenantId: req.user!.tenantId };
    if (q.search) {
      where.OR = [
        { name: { contains: q.search, mode: 'insensitive' } },
        { email: { contains: q.search, mode: 'insensitive' } },
      ];
    }
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'asc' },
        select: { id: true, name: true, email: true, phone: true, status: true, createdAt: true, role: { select: { name: true, label: true } } },
      }),
      prisma.user.count({ where }),
    ]);
    paginated(res, items, { page: q.page, pageSize: q.pageSize, total });
  }),
);

export default router;
