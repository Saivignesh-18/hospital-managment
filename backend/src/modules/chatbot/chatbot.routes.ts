import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authenticate } from '../../middleware/auth.middleware';
import { resolveTenant } from '../../middleware/tenant.middleware';
import { limiters } from '../../middleware/rateLimit.middleware';
import { validate } from '../../middleware/validation.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok } from '../../utils/response';
import { chatbotService } from './chatbot.service';

const router = Router();
router.use(authenticate, resolveTenant);

const chatSchema = z.object({ message: z.string().min(1).max(1000) });

router.post(
  '/',
  limiters.chatbot,
  validate({ body: chatSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const tenant = await prisma.tenant.findUnique({ where: { id: req.user!.tenantId } });
    const result = await chatbotService.reply(req.body.message, tenant?.name ?? 'the hospital');
    ok(res, { reply: result.answer, source: result.source, timestamp: new Date().toISOString() });
  }),
);

export default router;
