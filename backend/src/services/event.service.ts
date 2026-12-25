import { prisma } from '../config/prisma';
import { emitToTenant, emitToUser } from '../realtime/socket';
import { enqueueNotification, enqueueWebhook } from '../queues';
import { redisEnabled } from '../config/redis';
import { NotificationType } from '@prisma/client';
import { logger } from '../utils/logger';

interface DomainEventInput {
  tenantId: string;
  event: string; // e.g. appointment.created
  payload: Record<string, unknown>;
  notify?: {
    userId?: string;
    type: NotificationType;
    title: string;
    message: string;
  };
}

/**
 * Central place a domain event fans out to:
 *  - Socket.IO (realtime, tenant-scoped room)
 *  - a persisted notification (via the queue when Redis is on, inline otherwise)
 *  - webhook delivery (only when Redis/worker are available)
 */
export async function publishDomainEvent(input: DomainEventInput) {
  const { tenantId, event, payload, notify } = input;

  // 1. realtime
  emitToTenant(tenantId, event, { event, data: payload });

  // 2. notification
  if (notify) {
    if (redisEnabled) {
      // worker will persist + push
      await enqueueNotification({
        tenantId,
        userId: notify.userId,
        type: notify.type,
        title: notify.title,
        message: notify.message,
        metadata: payload,
      });
      if (notify.userId) {
        emitToUser(notify.userId, 'notification:new', { title: notify.title, message: notify.message });
      }
    } else {
      // no worker: persist inline + push directly
      try {
        const notification = await prisma.notification.create({
          data: {
            tenantId,
            userId: notify.userId ?? null,
            type: notify.type,
            title: notify.title,
            message: notify.message,
            metadata: payload as object,
          },
        });
        if (notify.userId) emitToUser(notify.userId, 'notification:new', notification);
        else emitToTenant(tenantId, 'notification:new', notification);
      } catch (err) {
        logger.error('failed to persist notification inline', { error: (err as Error).message, event });
      }
    }
  }

  // 3. webhooks — only when Redis/worker are available to deliver them
  if (redisEnabled) {
    try {
      const hooks = await prisma.webhook.findMany({
        where: { tenantId, status: 'ACTIVE', events: { has: event } },
        select: { id: true },
      });
      if (hooks.length > 0) {
        await enqueueWebhook({ tenantId, event, payload });
      }
    } catch (err) {
      logger.error('failed to enqueue webhook', { error: (err as Error).message, event });
    }
  }
}
