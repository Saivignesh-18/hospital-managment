import cors from 'cors';
import { env } from '../config/env';

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    // allow same-origin / server-to-server (no origin) and configured origins
    if (!origin || env.corsOrigin.includes(origin) || env.corsOrigin.includes('*')) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  exposedHeaders: ['X-Request-ID'],
});
