import { prisma } from '../config/prisma';
import { logger } from './logger';

interface AuditInput {
  tenantId?: string | null;
  userId?: string | null;
  action: string;
  resource?: string;
  resourceId?: string;
  requestId?: string;
  ip?: string;
  metadata?: Record<string, unknown>;
}

// Fire-and-forget audit logging. Never blocks the main request path.
export function audit(input: AuditInput) {
  prisma.auditLog
    .create({
      data: {
        tenantId: input.tenantId ?? null,
        userId: input.userId ?? null,
        action: input.action,
        resource: input.resource,
        resourceId: input.resourceId,
        requestId: input.requestId,
        ip: input.ip,
        metadata: (input.metadata ?? undefined) as object | undefined,
      },
    })
    .catch((err) => logger.error('audit log failed', { error: err.message, action: input.action }));
}
