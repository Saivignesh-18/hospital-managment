import http from 'http';
import { createApp } from './app';
import { initSocket } from './realtime/socket';
import { env } from './config/env';
import { logger } from './utils/logger';
import { prisma } from './config/prisma';

async function bootstrap() {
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
}

bootstrap().catch((err) => {
  logger.error('Failed to start server', { error: (err as Error).message });
  process.exit(1);
});
