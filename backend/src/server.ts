import http from 'http';
import { createApp } from './app';
import { initSocket } from './realtime/socket';
import { env } from './config/env';
import { logger } from './utils/logger';
import { prisma } from './config/prisma';
import { initSentry, captureException } from './config/sentry';

async function bootstrap() {
  initSentry();
  const app = createApp();
  const server = http.createServer(app);

  // realtime
  initSocket(server);

  server.listen(env.port, () => {
    logger.info(`Life Care API listening on port ${env.port}`, {
      env: env.nodeEnv,
      url: `http://localhost:${env.port}/api/v1`,
    });
  });

  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}, shutting down`);
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  // capture crashes to Sentry (and log) instead of dying silently
  process.on('unhandledRejection', (reason) => {
    logger.error('unhandledRejection', { reason: String(reason) });
    captureException(reason);
  });
  process.on('uncaughtException', (err) => {
    logger.error('uncaughtException', { error: err.message });
    captureException(err);
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to start server', { error: (err as Error).message });
  process.exit(1);
});
