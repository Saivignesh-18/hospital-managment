import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authenticate } from '../../middleware/auth.middleware';
import { resolveTenant } from '../../middleware/tenant.middleware';
import { limiters } from '../../middleware/rateLimit.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok } from '../../utils/response';

const router = Router();
router.use(authenticate, resolveTenant);

const idParam = z.object({ id: z.string().min(1) });

// list notifications for the tenant (and user-targeted ones)
router.get(
  '/',
  limiters.read,
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.user!.tenantId;
    const notifications = await prisma.notification.findMany({
      where: { tenantId, OR: [{ userId: null }, { userId: req.user!.id }] },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const unread = await prisma.notification.count({
      where: { tenantId, read: false, OR: [{ userId: null }, { userId: req.user!.id }] },
    });
    ok(res, { notifications, unread });
  }),
);

router.patch(
  '/:id/read',
  limiters.write,
  asyncHandler(async (req: Request, res: Response) => {
    await prisma.notification.updateMany({
      where: { id: req.params.id, tenantId: req.user!.tenantId },
      data: { read: true },
    });
    ok(res, { success: true });
  }),
);

router.post(
  '/read-all',
  limiters.write,
  asyncHandler(async (req: Request, res: Response) => {
    await prisma.notification.updateMany({
      where: { tenantId: req.user!.tenantId, OR: [{ userId: null }, { userId: req.user!.id }] },
      data: { read: true },
    });
    ok(res, { success: true });
  }),
);

export default router;
