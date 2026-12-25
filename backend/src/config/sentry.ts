import * as Sentry from '@sentry/node';
import { env } from './env';
import { logger } from '../utils/logger';

let enabled = false;

// Initialise Sentry only when a DSN is configured (optional in dev).
export function initSentry() {
  if (!env.sentryDsn) {
    logger.info('Sentry disabled (no SENTRY_DSN)');
    return;
  }
  Sentry.init({
    dsn: env.sentryDsn,
    environment: env.nodeEnv,
    tracesSampleRate: env.isProd ? 0.1 : 1.0,
  });
  enabled = true;
  logger.info('Sentry initialised');
}

// Capture an exception if Sentry is on; always safe to call.
export function captureException(err: unknown, context?: Record<string, unknown>) {
  if (!enabled) return;
  Sentry.withScope((scope) => {
    if (context) scope.setExtras(context);
    Sentry.captureException(err);
  });
}
