import crypto from 'crypto';

/**
 * HMAC-SHA256 signature over the JSON payload. Receivers verify with the same
 * per-webhook secret. Secrets are never returned in API list responses.
 */
export function signPayload(secret: string, payload: unknown): string {
  const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return 'sha256=' + crypto.createHmac('sha256', secret).update(body).digest('hex');
}

export function verifySignature(secret: string, payload: unknown, signature: string): boolean {
  const expected = signPayload(secret, payload);
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function generateSecret(): string {
  return 'whsec_' + crypto.randomBytes(24).toString('hex');
}
