import dotenv from 'dotenv';

dotenv.config();

function required(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: parseInt(process.env.PORT ?? '4000', 10),

  databaseUrl: required('DATABASE_URL', 'postgresql://lifecare:lifecare_secret@localhost:5432/lifecare?schema=public'),

  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
    url: process.env.REDIS_URL ?? 'redis://localhost:6379',
    // Redis is optional. Set REDIS_ENABLED=true to turn on rate limiting,
    // caching and BullMQ background queues/worker.
    enabled: process.env.REDIS_ENABLED === 'true',
  },

  jwt: {
    accessSecret: required('JWT_ACCESS_SECRET', 'dev_access_secret'),
    refreshSecret: required('JWT_REFRESH_SECRET', 'dev_refresh_secret'),
    accessExpires: process.env.JWT_ACCESS_EXPIRES ?? '15m',
    refreshExpires: process.env.JWT_REFRESH_EXPIRES ?? '7d',
  },

  webhookSigningSecret: process.env.WEBHOOK_SIGNING_SECRET ?? 'dev_webhook_secret',

  // Error tracking (optional). Leave empty to disable Sentry.
  sentryDsn: process.env.SENTRY_DSN ?? '',

  appUrl: process.env.APP_URL ?? 'http://localhost:5173',

  // Chatbot LLM (OpenAI-compatible; e.g. xAI Grok). If no API key is set the
  // chatbot falls back to built-in rule-based answers.
  chatbot: {
    apiUrl: process.env.CHATBOT_API_URL ?? 'https://api.x.ai/v1',
    apiKey: process.env.CHATBOT_API_KEY ?? '',
    model: process.env.CHATBOT_MODEL ?? 'grok-2-latest',
  },

  corsOrigin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(','),

  storage: {
    endpoint: process.env.STORAGE_ENDPOINT ?? '',
    region: process.env.STORAGE_REGION ?? 'ap-south-1',
    bucket: process.env.STORAGE_BUCKET ?? 'lifecare-documents',
    accessKey: process.env.STORAGE_ACCESS_KEY ?? '',
    secretKey: process.env.STORAGE_SECRET_KEY ?? '',
  },
};
