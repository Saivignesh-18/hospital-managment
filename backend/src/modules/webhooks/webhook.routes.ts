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
import { generateSecret } from '../../utils/webhookSignature';

const router = Router();
router.use(authenticate, resolveTenant);

const SUPPORTED_EVENTS = [
  'appointment.created',
  'appointment.confirmed',
  'appointment.cancelled',
  'payment.completed',
  'patient.created',
  'invoice.created',
];

const createSchema = z.object({
  url: z.string().url(),
  events: z.array(z.enum(SUPPORTED_EVENTS as [string, ...string[]])).min(1),
});
const idParam = z.object({ id: z.string().min(1) });

// never expose the raw secret except once, right after creation
const publicSelect = { id: true, url: true, events: true, status: true, createdAt: true };

router.get(
  '/',
  limiters.read,
  requirePermission('webhooks:manage'),
  asyncHandler(async (req: Request, res: Response) => {
    const hooks = await prisma.webhook.findMany({
      where: { tenantId: req.user!.tenantId },
      select: { ...publicSelect, _count: { select: { deliveries: true } } },
      orderBy: { createdAt: 'desc' },
    });
    ok(res, { webhooks: hooks, supportedEvents: SUPPORTED_EVENTS });
  }),
);

router.post(
  '/',
  limiters.write,
  requirePermission('webhooks:manage'),
  validate({ body: createSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const secret = generateSecret();
    const hook = await prisma.webhook.create({
      data: { tenantId: req.user!.tenantId, url: req.body.url, events: req.body.events, secret },
      select: publicSelect,
    });
    // return secret ONCE so the integrator can store it
    created(res, { ...hook, secret });
  }),
);

router.get(
  '/:id/deliveries',
  limiters.read,
  requirePermission('webhooks:manage'),
  validate({ params: idParam }),
  asyncHandler(async (req: Request, res: Response) => {
    const hook = await prisma.webhook.findFirst({ where: { id: req.params.id, tenantId: req.user!.tenantId } });
    if (!hook) throw ApiError.notFound('Webhook not found');
    const deliveries = await prisma.webhookDelivery.findMany({
      where: { webhookId: hook.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    ok(res, deliveries);
  }),
);

router.delete(
  '/:id',
  limiters.write,
  requirePermission('webhooks:manage'),
  validate({ params: idParam }),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await prisma.webhook.deleteMany({ where: { id: req.params.id, tenantId: req.user!.tenantId } });
    if (result.count === 0) throw ApiError.notFound('Webhook not found');
    ok(res, { success: true });
  }),
);

export default router;
