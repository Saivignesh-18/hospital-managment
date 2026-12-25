import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authenticate } from '../../middleware/auth.middleware';
import { resolveTenant } from '../../middleware/tenant.middleware';
import { requirePermission } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import { limiters } from '../../middleware/rateLimit.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok, created } from '../../utils/response';
import { ApiError } from '../../utils/ApiError';
import { audit } from '../../utils/audit';

const router = Router();
router.use(authenticate, resolveTenant);

const createSchema = z.object({ name: z.string().min(2).max(100), description: z.string().max(300).optional() });
const idParam = z.object({ id: z.string().min(1) });

router.get(
  '/',
  limiters.read,
  requirePermission('departments:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const departments = await prisma.department.findMany({
      where: { tenantId: req.user!.tenantId },
      orderBy: { name: 'asc' },
      include: { _count: { select: { doctors: true, appointments: true } } },
    });
    ok(res, departments);
  }),
);

router.post(
  '/',
  limiters.write,
  requirePermission('departments:create'),
  validate({ body: createSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await prisma.department.findFirst({ where: { tenantId: req.user!.tenantId, name: req.body.name } });
    if (existing) throw ApiError.conflict('Department already exists');
    const dept = await prisma.department.create({ data: { ...req.body, tenantId: req.user!.tenantId } });
    audit({ tenantId: req.user!.tenantId, userId: req.user!.id, action: 'department.created', resource: 'department', resourceId: dept.id, requestId: req.requestId });
    created(res, dept);
  }),
);

router.put(
  '/:id',
  limiters.write,
  requirePermission('departments:update'),
  validate({ params: idParam, body: createSchema.partial() }),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await prisma.department.updateMany({ where: { id: req.params.id, tenantId: req.user!.tenantId }, data: req.body });
    if (result.count === 0) throw ApiError.notFound('Department not found');
    ok(res, await prisma.department.findFirst({ where: { id: req.params.id, tenantId: req.user!.tenantId } }));
  }),
);

export default router;
