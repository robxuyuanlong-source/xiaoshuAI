import { createHmac, randomInt } from 'node:crypto';

const LICENSE_CODE_PREFIX = 'LS';
const LICENSE_CODE_CHARSET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function getLicenseCardPepper() {
  return (
    process.env.LICENSE_CARD_PEPPER ||
    process.env.AUTH_SECRET ||
    'learning-system-development-license-card-pepper'
  );
}

function generateCodeGroup(length = 4) {
  let group = '';

  for (let index = 0; index < length; index += 1) {
    group += LICENSE_CODE_CHARSET[randomInt(0, LICENSE_CODE_CHARSET.length)];
  }

  return group;
}

export function normalizeLicenseCode(input: unknown) {
  if (typeof input !== 'string') {
    throw new Error('请输入授权码。');
  }

  const normalized = input.replace(/[\s-]+/g, '').toUpperCase();
  if (
    normalized.length < 12 ||
    normalized.length > 64 ||
    !/^[A-Z0-9]+$/.test(normalized)
  ) {
    throw new Error('授权码格式不正确。');
  }

  return normalized;
}

export function hashLicenseCode(input: unknown) {
  const normalized = normalizeLicenseCode(input);
  const hash = createHmac('sha256', getLicenseCardPepper())
    .update(normalized)
    .digest('hex');

  return {
    hash,
    normalized,
    suffix: normalized.slice(-4),
  };
}

export function generateLicenseCode(now = new Date()) {
  const year = String(now.getFullYear());

  return [
    LICENSE_CODE_PREFIX,
    year,
    generateCodeGroup(),
    generateCodeGroup(),
    generateCodeGroup(),
  ].join('-');
}
