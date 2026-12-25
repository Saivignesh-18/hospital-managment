import { Redis } from '@upstash/redis';

/**
 * Upstash Redis REST client (serverless-friendly, works anywhere incl. edge).
 * Reads UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN from the environment.
 *
 * Note: the app's rate limiting / caching / BullMQ queues use the TCP client in
 * `config/redis.ts` (ioredis via REDIS_URL). This REST client is available for
 * lightweight key/value usage and for @upstash/ratelimit (edge/serverless).
 */
export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL ?? '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN ?? '',
});
