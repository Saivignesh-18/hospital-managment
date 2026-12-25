import { Queue, JobsOptions } from 'bullmq';
import { createBullConnection, redisEnabled } from '../config/redis';
import { logger } from '../utils/logger';

const defaultJobOptions: JobsOptions = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 2000 },
  removeOnComplete: 1000,
  removeOnFail: 5000,
};

export const QUEUE_NAMES = {
  notification: 'notificationQueue',
  email: 'emailQueue',
  webhook: 'webhookQueue',
  report: 'reportQueue',
} as const;

// Queues only exist when Redis is enabled.
const connection = redisEnabled ? createBullConnection() : null;

export const notificationQueue = connection ? new Queue(QUEUE_NAMES.notification, { connection, defaultJobOptions }) : null;
export const emailQueue = connection ? new Queue(QUEUE_NAMES.email, { connection, defaultJobOptions }) : null;
export const webhookQueue = connection ? new Queue(QUEUE_NAMES.webhook, { connection, defaultJobOptions }) : null;
export const reportQueue = connection ? new Queue(QUEUE_NAMES.report, { connection, defaultJobOptions }) : null;

export interface NotificationJob {
  tenantId: string;
  userId?: string;
  type: string;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export interface EmailJob {
  to: string;
  subject: string;
  body: string;
  tenantId: string;
}

export interface WebhookJob {
  tenantId: string;
  event: string;
  payload: Record<string, unknown>;
}

export interface ReportJob {
  tenantId: string;
  reportType: string;
  requestedBy: string;
}

export async function enqueueNotification(job: NotificationJob) {
  if (!notificationQueue) return;
  await notificationQueue.add('notify', job);
}
export async function enqueueEmail(job: EmailJob) {
  if (!emailQueue) return;
  await emailQueue.add('email', job);
}
export async function enqueueWebhook(job: WebhookJob) {
  if (!webhookQueue) return;
  await webhookQueue.add('deliver', job);
}
export async function enqueueReport(job: ReportJob) {
  if (!reportQueue) return null;
  const added = await reportQueue.add('report', job);
  return added.id;
}

if (redisEnabled) logger.info('BullMQ queues initialised');
