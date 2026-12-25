import { Request, Response, NextFunction } from 'express';
import { redis, redisEnabled } from '../config/redis';
import { ApiError } from '../utils/ApiError';
import { logger } from '../utils/logger';

interface RateLimitOptions {
  windowSeconds: number;
  max: number;
  keyPrefix: string;
  // identify by user when authenticated, else IP
  by?: 'ip' | 'user';
}

/**
 * Redis-backed fixed-window rate limiter so limits are shared across instances.
 * Fails open if Redis is unavailable (logs a warning) to avoid taking the API
 * down when the cache is degraded.
 */
export function rateLimit(opts: RateLimitOptions) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // No Redis -> rate limiting is disabled, let everything through.
    if (!redisEnabled || !redis) return next();
    try {
      const identifier =
        opts.by === 'user' && req.user ? `u:${req.user.id}` : `ip:${req.ip}`;
      const key = `rl:${opts.keyPrefix}:${identifier}`;

      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, opts.windowSeconds);
      }
      const ttl = await redis.ttl(key);

      res.setHeader('X-RateLimit-Limit', opts.max);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, opts.max - count));
      res.setHeader('X-RateLimit-Reset', ttl);

      if (count > opts.max) {
        res.setHeader('Retry-After', ttl);
        return next(ApiError.tooMany('Rate limit exceeded. Try again later.'));
      }
      next();
    } catch (err) {
      logger.warn('Rate limiter unavailable, allowing request', {
        error: (err as Error).message,
      });
      next();
    }
  };
}

// Preset limiters from the spec.
export const limiters = {
  login: rateLimit({ keyPrefix: 'login', windowSeconds: 15 * 60, max: 5 }),
  register: rateLimit({ keyPrefix: 'register', windowSeconds: 60 * 60, max: 5 }),
  refresh: rateLimit({ keyPrefix: 'refresh', windowSeconds: 15 * 60, max: 30 }),
  forgotPassword: rateLimit({ keyPrefix: 'forgot', windowSeconds: 60 * 60, max: 5 }),
  read: rateLimit({ keyPrefix: 'read', windowSeconds: 60, max: 100, by: 'user' }),
  write: rateLimit({ keyPrefix: 'write', windowSeconds: 60, max: 30, by: 'user' }),
  chatbot: rateLimit({ keyPrefix: 'chatbot', windowSeconds: 60, max: 20, by: 'user' }),
  upload: rateLimit({ keyPrefix: 'upload', windowSeconds: 10 * 60, max: 10, by: 'user' }),
  report: rateLimit({ keyPrefix: 'report', windowSeconds: 10 * 60, max: 5, by: 'user' }),
};
