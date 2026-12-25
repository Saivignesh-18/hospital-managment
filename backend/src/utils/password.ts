import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const SALT_ROUNDS = 10;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

// Hash refresh tokens before storing so a DB leak cannot reuse them.
export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}
