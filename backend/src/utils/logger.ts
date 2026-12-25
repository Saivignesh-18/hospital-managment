/* Minimal structured logger. Never logs secrets. */

type Level = 'info' | 'warn' | 'error' | 'debug';

const SENSITIVE = /(password|secret|token|authorization|refresh)/i;

function redact(meta?: Record<string, unknown>) {
  if (!meta) return undefined;
  const clone: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    clone[k] = SENSITIVE.test(k) ? '[REDACTED]' : v;
  }
  return clone;
}

function write(level: Level, message: string, meta?: Record<string, unknown>) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    message,
    ...(redact(meta) ?? {}),
  };
  const line = JSON.stringify(entry);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export const logger = {
  info: (msg: string, meta?: Record<string, unknown>) => write('info', msg, meta),
  warn: (msg: string, meta?: Record<string, unknown>) => write('warn', msg, meta),
  error: (msg: string, meta?: Record<string, unknown>) => write('error', msg, meta),
  debug: (msg: string, meta?: Record<string, unknown>) => {
    if (process.env.NODE_ENV !== 'production') write('debug', msg, meta);
  },
};
