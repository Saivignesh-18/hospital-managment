import { Worker } from 'bullmq';
import { createBullConnection, redisEnabled } from '../config/redis';
import { QUEUE_NAMES, NotificationJob, EmailJob, WebhookJob, ReportJob } from '../queues';
import { prisma } from '../config/prisma';
import { logger } from '../utils/logger';

if (!redisEnabled) {
  logger.warn('Worker requires Redis (set REDIS_ENABLED=true). Nothing to do — exiting.');
  process.exit(0);
}
import { signPayload } from '../utils/webhookSignature';
import { emitToTenant, emitToUser } from '../realtime/socket';
import { NotificationType } from '@prisma/client';

const connection = createBullConnection();
const concurrency = 5;

// --------------------------------------------------------------------------
// notificationQueue: persist a notification + push it in realtime
// --------------------------------------------------------------------------
new Worker<NotificationJob>(
  QUEUE_NAMES.notification,
  async (job) => {
    const { tenantId, userId, type, title, message, metadata } = job.data;
    const notification = await prisma.notification.create({
      data: {
        tenantId,
        userId: userId ?? null,
        type: (type as NotificationType) ?? NotificationType.SYSTEM,
        title,
        message,
        metadata: (metadata ?? undefined) as object | undefined,
      },
    });
    if (userId) emitToUser(userId, 'notification:new', notification);
    else emitToTenant(tenantId, 'notification:new', notification);
    logger.info('notification processed', { tenantId, title });
  },
  { connection, concurrency },
);

// --------------------------------------------------------------------------
// emailQueue: simulated email send (swap for SES/SMTP in production)
// --------------------------------------------------------------------------
new Worker<EmailJob>(
  QUEUE_NAMES.email,
  async (job) => {
    const { to, subject, tenantId } = job.data;
    logger.info('email sent (simulated)', { to, subject, tenantId });
  },
  { connection, concurrency },
);

// --------------------------------------------------------------------------
// webhookQueue: deliver signed payloads to registered endpoints with retries
// --------------------------------------------------------------------------
new Worker<WebhookJob>(
  QUEUE_NAMES.webhook,
  async (job) => {
    const { tenantId, event, payload } = job.data;
    const hooks = await prisma.webhook.findMany({
      where: { tenantId, status: 'ACTIVE', events: { has: event } },
    });

    for (const hook of hooks) {
      const delivery = await prisma.webhookDelivery.create({
        data: { webhookId: hook.id, event, payload: payload as object, status: 'PENDING' },
      });

      const body = JSON.stringify({ event, data: payload, timestamp: new Date().toISOString() });
      const signature = signPayload(hook.secret, body);

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);
        const resp = await fetch(hook.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-LifeCare-Event': event,
            'X-LifeCare-Signature': signature,
          },
          body,
          signal: controller.signal,
        });
        clearTimeout(timeout);

        await prisma.webhookDelivery.update({
          where: { id: delivery.id },
          data: {
            status: resp.ok ? 'SUCCESS' : 'FAILED',
            responseCode: resp.status,
            attempts: { increment: 1 },
            error: resp.ok ? null : `HTTP ${resp.status}`,
          },
        });
        if (!resp.ok) throw new Error(`Webhook responded ${resp.status}`);
        logger.info('webhook delivered', { url: hook.url, event, status: resp.status });
      } catch (err) {
        await prisma.webhookDelivery.update({
          where: { id: delivery.id },
          data: { status: 'FAILED', attempts: { increment: 1 }, error: (err as Error).message },
        });
        logger.warn('webhook delivery failed', { url: hook.url, event, error: (err as Error).message });
        throw err; // let BullMQ retry with backoff
      }
    }
  },
  { connection, concurrency },
);

// --------------------------------------------------------------------------
// reportQueue: generate a summary report (simulated long job)
// --------------------------------------------------------------------------
new Worker<ReportJob>(
  QUEUE_NAMES.report,
  async (job) => {
    const { tenantId, reportType, requestedBy } = job.data;
    const [patients, appointments, revenue] = await Promise.all([
      prisma.patient.count({ where: { tenantId } }),
      prisma.appointment.count({ where: { tenantId } }),
      prisma.payment.aggregate({ where: { tenantId, status: 'COMPLETED' }, _sum: { amount: true } }),
    ]);
    const report = { reportType, patients, appointments, revenue: Number(revenue._sum.amount ?? 0), generatedAt: new Date().toISOString() };
    emitToUser(requestedBy, 'report:ready', report);
    logger.info('report generated', { tenantId, reportType });
    return report;
  },
  { connection, concurrency: 2 },
);

logger.info('Life Care worker started — listening on all queues');

process.on('SIGTERM', () => {
  logger.info('worker shutting down');
  process.exit(0);
});
