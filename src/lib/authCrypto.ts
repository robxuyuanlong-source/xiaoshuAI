import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const MIN_PASSWORD_LENGTH = 8;

export function normalizeUsername(value: unknown) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(normalized)) {
    return null;
  }

  return normalized;
}

export function normalizeDisplayName(value: unknown) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return null;
  }

  return normalized.slice(0, 32);
}

export function validatePassword(value: unknown) {
  if (typeof value !== 'string') {
    return null;
  }

  const password = value.trim();
  if (password.length < MIN_PASSWORD_LENGTH) {
    return null;
  }

  return password;
}

export function createPasswordRecord(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');

  return {
    passwordHash: hash,
    passwordSalt: salt,
  };
}

export function verifyPassword(
  password: string,
  passwordSalt: string,
  passwordHash: string,
) {
  const candidateHash = scryptSync(password, passwordSalt, 64);
  const storedHash = Buffer.from(passwordHash, 'hex');

  if (candidateHash.length !== storedHash.length) {
    return false;
  }

  return timingSafeEqual(candidateHash, storedHash);
}
