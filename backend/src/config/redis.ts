import IORedis from 'ioredis';
import { env } from './env';
import { logger } from '../utils/logger';

export const redisEnabled = env.redis.enabled;

// Shared connection for caching / rate limiting. null when Redis is disabled.
export const redis = redisEnabled
  ? new IORedis(env.redis.url, { maxRetriesPerRequest: null, lazyConnect: false })
  : null;

// BullMQ needs its own connection with maxRetriesPerRequest = null.
export function createBullConnection() {
  return new IORedis(env.redis.url, { maxRetriesPerRequest: null });
}

if (redis) {
  redis.on('error', (err) => logger.error('Redis error', { error: err.message }));
  redis.on('connect', () => logger.info('Redis connected'));
} else {
  logger.warn('Redis is disabled (set REDIS_ENABLED=true to enable): rate limiting, caching and background queues are OFF');
}
