import express from 'express';
import helmet from 'helmet';
import { corsMiddleware } from './middleware/cors.middleware';
import { requestId } from './middleware/requestId.middleware';
import { requestLogging } from './middleware/logging.middleware';
import { notFoundHandler, errorHandler } from './middleware/error.middleware';
import v1Routes from './routes/v1';

export function createApp() {
  const app = express();

  // security headers
  app.use(helmet());

  // request lifecycle: cors -> requestId -> logging
  app.use(corsMiddleware);
  app.use(requestId);
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(requestLogging);

  app.get('/health', (_req, res) =>
    res.json({ status: 'ok', service: 'lifecare-backend', time: new Date().toISOString() }),
  );

  app.use('/api/v1', v1Routes);

  // 404 + centralized error handler last
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
