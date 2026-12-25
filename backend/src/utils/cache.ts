import { redis } from '../config/redis';
import { logger } from './logger';

/** Read-through cache helper. Keys are always tenant-namespaced by the caller. */
export async function cached<T>(key: string, ttlSeconds: number, loader: () => Promise<T>): Promise<T> {
  // No Redis -> skip cache, load directly.
  if (!redis) return loader();

  try {
    const hit = await redis.get(key);
    if (hit) return JSON.parse(hit) as T;
  } catch (err) {
    logger.warn('cache read failed', { key, error: (err as Error).message });
  }

  const data = await loader();

  try {
    await redis.set(key, JSON.stringify(data), 'EX', ttlSeconds);
  } catch (err) {
    logger.warn('cache write failed', { key, error: (err as Error).message });
  }
  return data;
}

// Invalidate every key that matches a tenant-scoped pattern.
export async function invalidate(pattern: string) {
  if (!redis) return;
  try {
    const keys = await redis.keys(pattern);
    if (keys.length) await redis.del(keys);
  } catch (err) {
    logger.warn('cache invalidate failed', { pattern, error: (err as Error).message });
  }
}
