import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export function requestLogging(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  res.on('finish', () => {
    logger.info('request', {
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs: Date.now() - start,
      requestId: req.requestId,
      userId: req.user?.id,
      tenantId: req.user?.tenantId ?? req.tenantId,
    });
  });
  next();
}
